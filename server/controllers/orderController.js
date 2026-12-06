const Order = require('../models/Order');
const User = require('../models/User');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const { isDevStore } = require('../config/database');
const devStore = require('../devStore');
const { createNotification } = require('./notificationController');
const sendEmail = require('../utils/sendEmail');
const { orderConfirmationTemplate, trackingUpdateTemplate, adminOrderNotificationTemplate } = require('../utils/emailTemplates');
const { bookFadarParcelForOrder, syncMongoFulfillmentState } = require('./fadarController');
const crypto = require('crypto');

async function restockMongoItems(orderItems = []) {
   for (const item of orderItems) {
      if (!item.product) continue;
      const product = await Product.findById(item.product).catch(() => null);
      if (!product) continue;
      const qty = Number(item.qty || 1);
      if (product.variants && product.variants.length > 0 && item.size) {
         const idx = product.variants.findIndex((v) => v.size === item.size);
         if (idx !== -1) {
            product.variants[idx].stock = Number(product.variants[idx].stock || 0) + qty;
         }
         product.stock = product.variants.reduce((s, v) => s + Number(v.stock || 0), 0);
      } else {
         product.stock = Number(product.stock || 0) + qty;
      }
      await product.save();
   }
}

// @desc    Create new order
// @route   POST /api/orders
// @access  Private
exports.createOrder = async (req, res) => {
   const start = Date.now();
   console.log(`[ORDER PROTOCOL START] User: ${req.user ? req.user.id : 'Guest'}`);

   try {
      if (isDevStore()) {
         if (!req.body.orderItems || req.body.orderItems.length === 0) {
            return res.status(400).json({ success: false, message: 'No order items' });
         }
         const createdDevOrder = devStore.createOrder(req.body, req.user);
         return res.status(201).json({
            success: true,
            data: createdDevOrder,
            payhereParams: null,
            kokoParams: null
         });
      }
      const {
         orderItems,
         shippingAddress,
         paymentMethod,
         itemsPrice,
         shippingPrice,
         totalPrice,
         email
      } = req.body;

      if (orderItems && orderItems.length === 0) {
         return res.status(400).json({ success: false, message: 'No order items' });
      }

      // 1. Efficient Email & Name selection (No redundant DB trips)
      const orderEmail = (req.user ? req.user.email : (email || '')).trim().toLowerCase();

      const firstName = shippingAddress?.firstName || '';
      const lastName = shippingAddress?.lastName || '';
      const recipientName = req.user ? req.user.name : `${firstName} ${lastName}`.trim();

      const order = new Order({
         orderItems,
         user: req.user ? req.user.id : null,
         shippingAddress,
         paymentMethod,
         itemsPrice,
         shippingPrice,
         totalPrice,
         email: orderEmail
      });

      console.time('DB_OPERATIONS');
      // 2. Parallelize DB Save and Cart Clear for maximum throughput
      const saveTasks = [order.save()];
      if (req.user) {
         saveTasks.push(Cart.findOneAndUpdate({ user: req.user.id }, { items: [] }));
      }

      const [createdOrder] = await Promise.all(saveTasks);
      console.timeEnd('DB_OPERATIONS');



      // 4. Prepare PayHere or Koko parameters if needed (Calculated locally, near-instant)
      let payhereParams = null;
      let kokoParams = null;

      if (paymentMethod === 'PayHere') {
         const merchantId = (process.env.PAYHERE_MERCHANT_ID || '').trim();
         const merchantSecret = (process.env.PAYHERE_SECRET || '').trim();
         const amount = createdOrder.totalPrice.toFixed(2);
         const currency = 'LKR';

         const hashedSecret = crypto.createHash('md5').update(merchantSecret).digest('hex').toUpperCase();
         const hashSource = merchantId + createdOrder._id + amount + currency + hashedSecret;
         const hash = crypto.createHash('md5').update(hashSource).digest('hex').toUpperCase();

         const isSandbox = process.env.PAYHERE_MODE === 'sandbox' || (process.env.NODE_ENV !== 'production' && process.env.PAYHERE_MODE !== 'live');

         payhereParams = {
            sandbox: isSandbox,
            merchant_id: merchantId,
            return_url: `${process.env.CLIENT_URL}/payment-success`,
            cancel_url: `${process.env.CLIENT_URL}/cart`,
            notify_url: `${process.env.SERVER_URL || 'https://luzzio-production.up.railway.app'}/api/payments/payhere/notify`,
            order_id: createdOrder._id,
            items: `Order ${createdOrder._id}`,
            amount: amount,
            currency: currency,
            hash: hash,
            first_name: shippingAddress.firstName,
            last_name: shippingAddress.lastName,
            email: createdOrder.email,
            phone: shippingAddress.phone || '0771234567',
            address: shippingAddress.address,
            city: shippingAddress.city,
            country: 'Sri Lanka',
         };
      } else if (paymentMethod === 'Koko') {
         try {
            const mId = process.env.KOKO_MERCHANT_ID;
            const apiKey = process.env.KOKO_API_KEY;
            const privateKey = process.env.KOKO_PRIVATE_KEY?.replace(/\\n/g, '\n');

            if (!mId || !apiKey || !privateKey) {
               throw new Error('Koko Credentials Missing');
            }

            const amount = createdOrder.totalPrice.toFixed(2);
            const currency = 'LKR';
            const pluginName = 'customapi';
            const pluginVersion = '1.0.1';
            const isProduction = process.env.NODE_ENV === 'production';
            const clientUrl = (isProduction ? 'https://luzziopremium.com' : (process.env.CLIENT_URL || 'http://localhost:5173')).replace(/\/$/, '');
            const serverUrl = (isProduction ? 'https://luzzio-production.up.railway.app' : (process.env.SERVER_URL || 'http://localhost:5001')).replace(/\/$/, '');

            const returnUrl = `${clientUrl}/payment-success?orderId=${createdOrder._id}&method=koko`;
            const cancelUrl = `${clientUrl}/cart`;
            const responseUrl = `${serverUrl}/api/payments/koko/notify`;
            const orderId = createdOrder._id.toString();
            const reference = `REF-${orderId.slice(-6).toUpperCase()}`;
            const firstName = shippingAddress.firstName || '';
            const lastName = shippingAddress.lastName || '';
            const email = createdOrder.email || '';
            const productName = createdOrder.orderItems.map(item => item.name).join(', ').substring(0, 100);

            // dataString order is critical!
            const dataString = mId + amount + currency + pluginName + pluginVersion +
               returnUrl + cancelUrl + orderId + reference +
               firstName + lastName + email + productName +
               apiKey + responseUrl;

            const sign = crypto.createSign('SHA256');
            sign.update(dataString);
            const signature = sign.sign(privateKey, 'base64');

            // Phone Sanitization: Ensure it starts with 0 and has 10 digits
            let kokoPhone = (shippingAddress.phone || '').replace(/\D/g, '');
            if (kokoPhone.length === 9) kokoPhone = '0' + kokoPhone;
            if (!kokoPhone) kokoPhone = shippingAddress.phone || '';

            kokoParams = {
               _mId: mId,
               api_key: apiKey,
               _returnUrl: returnUrl,
               _cancelUrl: cancelUrl,
               _responseUrl: responseUrl,
               _amount: amount,
               _currency: currency,
               _reference: reference,
               _orderId: orderId,
               _pluginName: pluginName,
               _pluginVersion: pluginVersion,
               _description: productName,
               _firstName: firstName,
               _lastName: lastName,
               _email: email,
               _mobileNumber: kokoPhone,
               dataString: dataString,
               signature: signature,
               kokoUrl: process.env.KOKO_MODE === 'qa' ? 'https://qaapi.paykoko.com/api/merchants/orderCreate' : 'https://prodapi.paykoko.com/api/merchants/orderCreate'
            };
         } catch (kokoErr) {
            console.error('[KOKO PARAM GEN FAILURE]', kokoErr.message);
         }
      }

      // 4. IMMEDIATE RESPONSE DISPATCH (Background everything else)
      res.status(201).json({
         success: true,
         data: createdOrder,
         payhereParams,
         kokoParams
      });

      console.log(`[ORDER PROTOCOL DISPATCHED] Order ${createdOrder._id} created with draft status. Awaiting payment.`);

      // 5. If COD, process stock deduction and notifications immediately
      if (paymentMethod === 'COD' || paymentMethod === 'Cash on Delivery') {
         try {
            // Deduct stock
            for (const item of createdOrder.orderItems) {
               const product = await Product.findById(item.product);
               if (product && product.variants && product.variants.length > 0) {
                  const variantIndex = product.variants.findIndex(v => v.size === item.size);
                  if (variantIndex !== -1) {
                     product.variants[variantIndex].stock = Math.max(0, product.variants[variantIndex].stock - (item.qty || 1));
                     await product.save();
                  }
               }
            }
            
            createdOrder.status = 'pending';
            await createdOrder.save();

            const { paymentSuccessTemplate } = require('../utils/emailTemplates');
            const adminEmail = process.env.ADMIN_EMAIL || 'luzzioclothing.com@gmail.com';

            setImmediate(() => {
               sendEmail({
                  email: createdOrder.email,
                  subject: `Order Confirmation #${createdOrder._id.toString().slice(-6).toUpperCase()}`,
                  html: paymentSuccessTemplate(createdOrder, false)
               }).catch(e => console.error('[COD EMAIL FAILURE] Client Notify Deferred:', e.message));

               sendEmail({
                  email: adminEmail,
                  subject: `New Order Received #${createdOrder._id.toString().slice(-6).toUpperCase()}`,
                  html: paymentSuccessTemplate(createdOrder, true)
               }).catch(e => console.error('[COD EMAIL FAILURE] Admin Alert Deferred:', e.message));
            });
            console.log(`[COD PROTOCOL] Order ${createdOrder._id} processed successfully as Cash on Delivery.`);
         } catch (codErr) {
            console.error(`[COD PROTOCOL FAILURE] Order ${createdOrder._id}:`, codErr.message);
         }
      }

   } catch (err) {
      console.error(`[ORDER PROTOCOL FAILURE] Time elapsed: ${Date.now() - start}ms - Error: ${err.message}`);
      res.status(400).json({ success: false, message: err.message });
   }
};

// @desc    Update order tracking number (Order Level)
// @route   PUT /api/orders/:id/tracking
// @access  Private/Admin
exports.updateOrderTracking = async (req, res) => {
   try {
      const { trackingNumber } = req.body;
      if (isDevStore()) {
         const updated = devStore.updateOrderTracking(req.params.id, trackingNumber);
         if (!updated) return res.status(404).json({ success: false, message: 'Order not found' });
         return res.status(200).json({ success: true, data: updated });
      }
      const order = await Order.findById(req.params.id);

      if (!order) {
         return res.status(404).json({ success: false, message: 'Order not found' });
      }

      order.trackingNumber = trackingNumber;
      order.timeline = order.timeline || [];
      order.timeline.unshift({
         message: `Tracking sequence updated to ${trackingNumber}`,
         author: 'Admin',
         type: 'fulfillment'
      });
      await order.save();

      // Notify User
      if (order.user) {
         try {
            await createNotification(
               order.user,
               'order_status',
               'SHIPMENT DISPATCHED',
               `Tracking number (${trackingNumber}) has been assigned to your order.`,
               order._id,
               'Order'
            );
         } catch (notifErr) {
            console.error('Notification failed:', notifErr.message);
         }
      }

      // Dispatch Email Update Protocol
      setImmediate(async () => {
         try {
            const user = order.user ? await User.findById(order.user) : null;
            const recipientEmail = order.email || (user ? user.email : null);
            const recipientName = user ? user.name : `${order.shippingAddress.firstName || ''} ${order.shippingAddress.lastName || ''}`.trim();

            if (recipientEmail) {
               await sendEmail({
                  email: recipientEmail,
                  subject: `LUZZIO LOGISTICS: SHIPMENT DISPATCHED #${order._id.toString().slice(-6).toUpperCase()}`,
                  html: trackingUpdateTemplate(order, trackingNumber, { name: recipientName || 'Valued Client' })
               });
            }
         } catch (emailErr) {
            console.error('Logistics Email Protocol Deferred:', emailErr.message);
         }
      });

      res.status(200).json({
         success: true,
         data: order
      });
   } catch (err) {
      res.status(500).json({ success: false, message: err.message });
   }
};

// @desc    Update order shipping address
// @route   PUT /api/orders/:id/address
// @access  Private/Admin
exports.updateOrderAddress = async (req, res) => {
   try {
      const { address, city, phone, phone2, firstName, lastName } = req.body;
      if (isDevStore()) {
         const updated = devStore.updateOrderAddress(req.params.id, req.body);
         if (!updated) return res.status(404).json({ success: false, message: 'Order not found' });
         return res.status(200).json({ success: true, data: updated, message: 'Shipping address updated.' });
      }
      const order = await Order.findById(req.params.id);

      if (!order) {
         return res.status(404).json({ success: false, message: 'Order not found' });
      }

      order.shippingAddress = {
         ...order.shippingAddress,
         address: (address || order.shippingAddress.address).trim(),
         city: (city || order.shippingAddress.city).trim(),
         phone: (phone || order.shippingAddress.phone).trim(),
         phone2: (phone2 || order.shippingAddress.phone2 || '').trim(),
         firstName: (firstName || order.shippingAddress.firstName).trim(),
         lastName: (lastName || order.shippingAddress.lastName).trim()
      };
      order.timeline = order.timeline || [];
      order.timeline.unshift({
         message: `Shipping address updated (${order.shippingAddress.city})`,
         author: 'Admin',
         type: 'address'
      });

      const updatedOrder = await order.save();

      res.status(200).json({
         success: true,
         data: updatedOrder,
         message: 'Address protocol updated successfully.'
      });
   } catch (err) {
      res.status(500).json({ success: false, message: err.message });
   }
};

// @desc    Get orders by email (Guest access)
// @route   GET /api/orders/guest/:email
// @access  Public
exports.getGuestOrders = async (req, res) => {
   try {
      const email = (req.params.email || '').trim().toLowerCase();
      if (isDevStore()) {
         return res.status(200).json({
            success: true,
            data: devStore.getGuestOrders(email)
         });
      }
      const orders = await Order.find({ email: email, user: null }).sort('-createdAt');
      res.status(200).json({
         success: true,
         data: orders
      });
   } catch (err) {
      res.status(500).json({ success: false, message: err.message });
   }
};

// @desc    Get my orders
// @route   GET /api/orders/myorders
// @access  Private
exports.getMyOrders = async (req, res) => {
   try {
      const page = Number(req.query.page) || 1;
      const limit = Number(req.query.limit) || 10;
      const skip = (page - 1) * limit;

      if (isDevStore()) {
         const all = devStore.getOrdersByUser(req.user.id, req.user.email);
         return res.status(200).json({
            success: true,
            count: all.length,
            pages: Math.ceil(all.length / limit),
            page,
            data: all.slice(skip, skip + limit)
         });
      }

      const total = await Order.countDocuments({ user: req.user.id });
      const orders = await Order.find({ user: req.user.id })
         .sort('-createdAt')
         .limit(limit)
         .skip(skip);

      const pages = Math.ceil(total / limit);

      res.status(200).json({
         success: true,
         count: total,
         pages: pages,
         page: page,
         data: orders
      });
   } catch (err) {
      res.status(500).json({ success: false, message: err.message });
   }
};

exports.linkGuestOrders = async (email, userId) => {
   try {
      if (!email) return 0;
      const normalizedEmail = email.trim().toLowerCase();
      const escapedEmail = normalizedEmail.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

      const result = await Order.updateMany(
         {
            email: { $regex: new RegExp(`^\\s*${escapedEmail}\\s*$`, 'i') },
            user: null
         },
         { user: userId }
      );

      if (result.modifiedCount > 0) {
         console.log(`[SYNC SUCCESS] Linked ${result.modifiedCount} orders for ${normalizedEmail}`);
      }
      return result.modifiedCount;
   } catch (err) {
      console.error('Error linking guest orders:', err);
      return 0;
   }
};

// @desc    Manually sync guest orders to current user
// @route   PUT /api/orders/sync
// @access  Private
exports.syncMyOrders = async (req, res) => {
   try {
      const { email } = req.body;
      let count = await exports.linkGuestOrders(req.user.email, req.user.id);

      // If a specific guest email was provided and it's different, sync that too
      if (email && email.toLowerCase() !== req.user.email.toLowerCase()) {
         count += await exports.linkGuestOrders(email, req.user.id);
      }

      res.status(200).json({
         success: true,
         message: `Synchronization complete. ${count} orders linked.`,
         count
      });
   } catch (err) {
      res.status(500).json({ success: false, message: err.message });
   }
};

// @desc    Get all orders
// @route   GET /api/orders
// @access  Private/Admin
exports.getOrders = async (req, res) => {
   try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 20;
      const skip = (page - 1) * limit;

      const { status, excludeStatus } = req.query;

      if (isDevStore()) {
         let orders = devStore.getOrders({});
         if (status) orders = orders.filter((o) => o.status === status);
         else if (excludeStatus) orders = orders.filter((o) => o.status !== excludeStatus);
         const total = orders.length;
         const sliced = orders.slice(skip, skip + limit);
         return res.status(200).json({
            success: true,
            count: total,
            pages: Math.ceil(total / limit),
            page,
            data: sliced
         });
      }

      const query = {};

      if (status) {
         query.status = status;
      } else if (excludeStatus) {
         query.status = { $ne: excludeStatus };
      }

      const count = await Order.countDocuments(query);
      const orders = await Order.find(query)
         .populate('user', 'id name')
         .sort('-createdAt')
         .skip(skip)
         .limit(limit);

      res.status(200).json({
         success: true,
         count,
         pages: Math.ceil(count / limit),
         page,
         data: orders
      });
   } catch (err) {
      res.status(500).json({ success: false, message: err.message });
   }
};

// @desc    Update order status
// @route   PUT /api/orders/:id/status
// @access  Private/Admin
exports.updateOrderStatus = async (req, res) => {
   try {
      if (isDevStore()) {
         const updated = devStore.updateOrderStatus(req.params.id, req.body.status);
         if (!updated) return res.status(404).json({ success: false, message: 'Order not found' });
         return res.status(200).json({ success: true, data: updated });
      }

      const order = await Order.findById(req.params.id);

      if (order) {
         order.status = req.body.status || order.status;

         if (req.body.status === 'delivered') {
            order.isDelivered = true;
            order.fulfillmentStatus = 'fulfilled';
            order.deliveredAt = Date.now();
         }

         if (req.body.status === 'completed') {
            order.isDelivered = true;
            order.fulfillmentStatus = 'fulfilled';
            if (!order.deliveredAt) order.deliveredAt = Date.now();
         }

         if (req.body.status === 'paid') {
            order.isPaid = true;
            order.financialStatus = 'paid';
            order.paidAt = Date.now();
         }

         order.timeline = order.timeline || [];
         order.timeline.unshift({
            message: `Order status changed to ${order.status}`,
            author: 'Admin',
            type: 'status'
         });

         const updatedOrder = await order.save();

         // Create notification for user
         const { createNotification } = require('./notificationController');
         const statusMessages = {
            'processing': 'Your order is being processed',
            'shipped': 'Your order has been shipped',
            'delivered': 'Your order has been delivered',
            'completed': 'Your order is complete',
            'cancelled': 'Your order has been cancelled'
         };

         if (order.user) {
            await createNotification(
               order.user,
               'order_status',
               'Order Status Update',
               statusMessages[req.body.status] || `Your order status has been updated to ${req.body.status}`,
               order._id,
               'Order'
            );
         }

         res.status(200).json({
            success: true,
            data: updatedOrder
         });
      } else {
         res.status(404).json({ success: false, message: 'Order not found' });
      }
   } catch (err) {
      res.status(500).json({ success: false, message: err.message });
   }
};

// @desc    Update status for multiple orders
// @route   PUT /api/orders/batch-status
// @access  Private/Admin
exports.batchUpdateOrderStatus = async (req, res) => {
   try {
      const { ids, status, weights } = req.body;

      if (!ids || !Array.isArray(ids) || ids.length === 0) {
         return res.status(400).json({ success: false, message: 'No order IDs provided' });
      }

      if (isDevStore()) {
         const result = devStore.batchUpdateOrderStatus(ids, status);
         return res.status(200).json({
            success: true,
            message: `Successfully updated ${result.modifiedCount} orders`,
            results: ids.map((id) => ({ id, status: 'success' }))
         });
      }

      const orders = await Order.find({ _id: { $in: ids } });
      const results = [];

      for (const order of orders) {
         const oldStatus = order.status;
         order.status = status;

         if (status === 'delivered') {
            order.isDelivered = true;
            order.deliveredAt = Date.now();
         }

         if (status === 'completed') {
            order.isDelivered = true;
            if (!order.deliveredAt) order.deliveredAt = Date.now();
         }

         if (status === 'paid') {
            order.isPaid = true;
            order.paidAt = Date.now();
         }

         // Fadar Integration Logic (delegated to shared Fadar controller helper)
         let fadarSuccess = false;
         let fadarMessage = '';

         if (oldStatus !== 'processing' && status === 'processing' && !order.fadar_order_id) {
            try {
               const weight = (weights && weights[order._id]) || 1;
               const booked = await bookFadarParcelForOrder(order._id, { weight });
               fadarSuccess = true;
               fadarMessage = booked.waybill;
            } catch (fadarErr) {
               fadarMessage = fadarErr.message;
            }
         } else {
            await order.save();
         }

         // Create notification for user
         if (order.user) {
            const statusMessages = {
               'processing': 'Your order is being processed',
               'shipped': 'Your order has been shipped',
               'delivered': 'Your order has been delivered',
               'completed': 'Your order is complete',
               'cancelled': 'Your order has been cancelled'
            };

            await createNotification(
               order.user,
               'order_status',
               'Order Status Update',
               statusMessages[status] || `Your order status has been updated to ${status}`,
               order._id,
               'Order'
            ).catch(err => console.error(`Notification failed for order ${order._id}:`, err.message));
         }

         results.push({
            id: order._id,
            status: 'success',
            fadar: fadarSuccess ? fadarMessage : (fadarMessage || 'not_triggered')
         });
      }

      res.status(200).json({
         success: true,
         message: `Successfully updated ${results.length} orders`,
         results
      });

   } catch (err) {
      res.status(500).json({ success: false, message: err.message });
   }
};

// ==========================================
// SHOPIFY ADMIN ORDER OPERATIONS
// ==========================================

// @desc    Create a manual or draft order in Admin
// @route   POST /api/orders/admin/create
// @access  Private/Admin
exports.createAdminOrder = async (req, res) => {
   try {
      if (isDevStore()) {
         const created = devStore.createAdminOrder(req.body);
         return res.status(201).json({ success: true, data: created });
      }

      const {
         email,
         orderItems = [],
         shippingAddress = {},
         paymentMethod = 'COD',
         itemsPrice = 0,
         shippingPrice = 0,
         discountCode = '',
         discountAmount = 0,
         totalPrice = 0,
         isPaid = false,
         isDraft = false,
         staffNote = '',
         parcelWeight = 1,
         tags = [],
         channel = isDraft ? 'Draft Order' : 'Admin POS'
      } = req.body;

      if (!orderItems.length) {
         return res.status(400).json({ success: false, message: 'Please add at least one item' });
      }

      const sanitizedItems = orderItems.map((it) => ({
         name: it.name,
         qty: Number(it.qty || 1),
         image: it.image || '',
         price: Number(it.price || 0),
         product: it.product && !String(it.product).startsWith('custom-') ? it.product : undefined,
         size: it.size || 'One Size',
         color: it.color || 'Default'
      }));

      const order = await Order.create({
         email: (email || 'walkin@latestsmart.lk').trim().toLowerCase(),
         orderItems: sanitizedItems,
         shippingAddress: {
            firstName: shippingAddress.firstName || 'Walk-in',
            lastName: shippingAddress.lastName || 'Client',
            address: shippingAddress.address || 'Showroom Counter',
            city: shippingAddress.city || 'Anuradhapura',
            phone: shippingAddress.phone || '0764800541'
         },
         paymentMethod,
         itemsPrice,
         shippingPrice,
         discountCode,
         discountAmount,
         totalPrice,
         parcelWeight: Number(parcelWeight || 1),
         tags: Array.isArray(tags) ? tags : [],
         isPaid: Boolean(isPaid),
         paidAt: isPaid ? new Date() : undefined,
         status: isDraft ? 'draft' : (isPaid ? 'paid' : 'pending'),
         financialStatus: isPaid ? 'paid' : 'pending',
         fulfillmentStatus: 'unfulfilled',
         staffNote,
         channel,
         timeline: [{
            message: `${isDraft ? 'Draft order' : 'Order'} created by staff (${channel})`,
            author: req.user?.name || 'Admin',
            type: 'created'
         }]
      });

      res.status(201).json({ success: true, data: order });
   } catch (err) {
      res.status(400).json({ success: false, message: err.message });
   }
};

// @desc    Mark an order or draft order as Paid
// @route   PUT /api/orders/:id/mark-paid
// @access  Private/Admin
exports.markOrderPaid = async (req, res) => {
   try {
      const { paymentMethod } = req.body || {};
      if (isDevStore()) {
         const updated = devStore.markOrderPaid(req.params.id, paymentMethod);
         if (!updated) return res.status(404).json({ success: false, message: 'Order not found' });
         return res.status(200).json({ success: true, data: updated });
      }

      const order = await Order.findById(req.params.id);
      if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

      if (paymentMethod) order.paymentMethod = paymentMethod;
      order.isPaid = true;
      order.financialStatus = 'paid';
      order.paidAt = new Date();
      if (order.status === 'draft' || order.status === 'pending') {
         order.status = 'paid';
      }
      order.timeline = order.timeline || [];
      order.timeline.unshift({
         message: `Payment of LKR ${Number(order.totalPrice).toLocaleString()} captured manually (${order.paymentMethod})`,
         author: req.user?.name || 'Admin',
         type: 'payment'
      });

      const updated = await order.save();
      res.status(200).json({ success: true, data: updated });
   } catch (err) {
      res.status(400).json({ success: false, message: err.message });
   }
};

// @desc    Fulfill an order (full/partial items + optional Fadar Express booking)
// @route   PUT /api/orders/:id/fulfill
// @access  Private/Admin
exports.fulfillOrder = async (req, res) => {
   try {
      const {
         trackingNumber = '',
         trackingUrl = '',
         carrier = 'Fadar Express',
         parcelWeight = 1,
         items = null,
         notifyCustomer = true,
         bookFadar = false,
         codAmount,
         exchange = false,
         recipientPhone2,
         forceSandbox = false
      } = req.body || {};

      if (bookFadar && carrier === 'Fadar Express') {
         const booked = await bookFadarParcelForOrder(req.params.id, {
            weight: parcelWeight,
            codAmount,
            exchange,
            recipientPhone2,
            items,
            notifyCustomer,
            forceSandbox
         });
         return res.status(200).json({ success: true, data: booked.order, waybill: booked.waybill, fadarMode: booked.fadarMode });
      }

      if (isDevStore()) {
         const updated = devStore.fulfillOrder(req.params.id, {
            trackingNumber,
            trackingUrl,
            carrier,
            parcelWeight,
            items,
            notifyCustomer
         });
         if (!updated) return res.status(404).json({ success: false, message: 'Order not found' });
         return res.status(200).json({ success: true, data: updated });
      }

      const order = await Order.findById(req.params.id);
      if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

      const fulIdx = (order.fulfillments || []).length + 1;
      const fulItems = Array.isArray(items) && items.length > 0
         ? items.filter((l) => Number(l.qty || 0) > 0)
         : (order.orderItems || []).map((i) => ({
            name: i.name,
            qty: i.qty,
            size: i.size,
            color: i.color,
            image: i.image,
            price: i.price,
            product: i.product ? String(i.product) : ''
         }));

      const finalTracking = trackingNumber || order.trackingNumber || '';
      order.fulfillments = order.fulfillments || [];
      order.fulfillments.push({
         fulfillmentNumber: `${order.orderNumber || `#LS-${order._id.toString().slice(-4).toUpperCase()}`}-F${fulIdx}`,
         carrier,
         trackingNumber: finalTracking,
         trackingUrl,
         parcelWeight: Number(parcelWeight || 1),
         status: 'fulfilled',
         notifyCustomer: Boolean(notifyCustomer),
         items: fulItems
      });

      order.carrier = carrier;
      if (finalTracking) order.trackingNumber = finalTracking;
      order.parcelWeight = Number(parcelWeight || order.parcelWeight || 1);
      syncMongoFulfillmentState(order);

      if (['draft', 'pending', 'paid', 'processing', 'packaged'].includes(order.status)) {
         order.status = carrier === 'Showroom Pickup' ? 'packaged' : 'out for delivery';
      }
      order.timeline = order.timeline || [];
      order.timeline.unshift({
         message: `Fulfilled ${fulItems.reduce((s, i) => s + Number(i.qty || 0), 0)} item(s) via ${carrier}${finalTracking ? ` (${finalTracking})` : ''}`,
         author: req.user?.name || 'Admin',
         type: 'fulfillment'
      });

      const updated = await order.save();
      res.status(200).json({ success: true, data: updated });
   } catch (err) {
      res.status(err.statusCode || 400).json({ success: false, message: err.message });
   }
};

// @desc    Cancel a specific fulfillment card
// @route   PUT /api/orders/:id/fulfillments/:fulfillmentId/cancel
// @access  Private/Admin
exports.cancelFulfillment = async (req, res) => {
   try {
      if (isDevStore()) {
         const updated = devStore.cancelFulfillment(req.params.id, req.params.fulfillmentId);
         if (!updated) return res.status(404).json({ success: false, message: 'Fulfillment not found' });
         return res.status(200).json({ success: true, data: updated });
      }
      const order = await Order.findById(req.params.id);
      if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
      const ful = order.fulfillments?.id(req.params.fulfillmentId);
      if (!ful) return res.status(404).json({ success: false, message: 'Fulfillment not found' });
      ful.status = 'cancelled';
      syncMongoFulfillmentState(order);
      if (order.fulfillmentStatus === 'unfulfilled' && order.status === 'out for delivery') {
         order.status = order.isPaid ? 'paid' : 'processing';
      }
      order.timeline.unshift({
         message: `Fulfillment ${ful.fulfillmentNumber || ''} cancelled`,
         author: req.user?.name || 'Admin',
         type: 'fulfillment'
      });
      const updated = await order.save();
      res.status(200).json({ success: true, data: updated });
   } catch (err) {
      res.status(400).json({ success: false, message: err.message });
   }
};

// @desc    Update tracking details on an existing fulfillment card
// @route   PUT /api/orders/:id/fulfillments/:fulfillmentId/tracking
// @access  Private/Admin
exports.updateFulfillmentTracking = async (req, res) => {
   try {
      const { trackingNumber = '', trackingUrl = '', carrier = '' } = req.body || {};
      if (isDevStore()) {
         const updated = devStore.updateFulfillmentTracking(req.params.id, req.params.fulfillmentId, { trackingNumber, trackingUrl, carrier });
         if (!updated) return res.status(404).json({ success: false, message: 'Fulfillment not found' });
         return res.status(200).json({ success: true, data: updated });
      }
      const order = await Order.findById(req.params.id);
      if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
      const ful = order.fulfillments?.id(req.params.fulfillmentId);
      if (!ful) return res.status(404).json({ success: false, message: 'Fulfillment not found' });
      if (trackingNumber) {
         ful.trackingNumber = trackingNumber;
         order.trackingNumber = trackingNumber;
      }
      if (trackingUrl !== undefined) ful.trackingUrl = trackingUrl;
      if (carrier) {
         ful.carrier = carrier;
         order.carrier = carrier;
      }
      order.timeline.unshift({
         message: `Updated tracking on ${ful.fulfillmentNumber} to ${ful.trackingNumber}`,
         author: req.user?.name || 'Admin',
         type: 'fulfillment'
      });
      const updated = await order.save();
      res.status(200).json({ success: true, data: updated });
   } catch (err) {
      res.status(400).json({ success: false, message: err.message });
   }
};

// @desc    Refund full or partial order amount with optional item restock
// @route   POST /api/orders/:id/refund
// @access  Private/Admin
exports.refundOrder = async (req, res) => {
   try {
      const { amount, reason = 'Customer request', restock = true } = req.body || {};
      if (isDevStore()) {
         const updated = devStore.refundOrder(req.params.id, { amount, reason, restock });
         if (!updated) return res.status(404).json({ success: false, message: 'Order not found' });
         return res.status(200).json({ success: true, data: updated });
      }

      const order = await Order.findById(req.params.id);
      if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

      const priorRefund = Number(order.refundedAmount || 0);
      const addedRefund = Number(amount || (order.totalPrice - priorRefund));
      const totalRefunded = Math.min(order.totalPrice, priorRefund + addedRefund);
      order.refundedAmount = totalRefunded;
      order.financialStatus = totalRefunded >= order.totalPrice ? 'refunded' : 'partially_refunded';
      order.isPaid = totalRefunded < order.totalPrice;
      if (restock) {
         await restockMongoItems(order.orderItems);
         if (totalRefunded >= order.totalPrice) order.fulfillmentStatus = 'restocked';
      }
      if (totalRefunded >= order.totalPrice) {
         order.status = 'returned';
      }
      order.timeline = order.timeline || [];
      order.timeline.unshift({
         message: `Refunded LKR ${addedRefund.toLocaleString()} — ${reason}${restock ? ' (Items restocked)' : ''}`,
         author: req.user?.name || 'Admin',
         type: 'refund'
      });

      const updated = await order.save();
      res.status(200).json({ success: true, data: updated });
   } catch (err) {
      res.status(400).json({ success: false, message: err.message });
   }
};

// @desc    Add a comment/note to order timeline
// @route   POST /api/orders/:id/note
// @access  Private/Admin
exports.addOrderNote = async (req, res) => {
   try {
      const { message, visibility = 'internal', attachmentUrl = '' } = req.body;
      if (!message?.trim()) {
         return res.status(400).json({ success: false, message: 'Note cannot be empty' });
      }

      if (isDevStore()) {
         const updated = devStore.addOrderNote(req.params.id, message.trim(), false, { visibility, attachmentUrl, author: req.user?.name || 'Admin' });
         if (!updated) return res.status(404).json({ success: false, message: 'Order not found' });
         return res.status(200).json({ success: true, data: updated });
      }

      const order = await Order.findById(req.params.id);
      if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

      order.timeline = order.timeline || [];
      order.timeline.unshift({
         message: message.trim(),
         author: req.user?.name || 'Admin',
         type: visibility === 'customer' ? 'customer_note' : 'note',
         visibility,
         attachmentUrl
      });

      const updated = await order.save();
      res.status(200).json({ success: true, data: updated });
   } catch (err) {
      res.status(400).json({ success: false, message: err.message });
   }
};

// @desc    Edit timeline note
// @route   PUT /api/orders/:id/note/:noteId
// @access  Private/Admin
exports.editOrderTimelineNote = async (req, res) => {
   try {
      const message = String(req.body?.message || '').trim();
      if (!message) return res.status(400).json({ success: false, message: 'Note message is required' });
      if (isDevStore()) {
         const updated = devStore.editOrderTimelineNote(req.params.id, req.params.noteId, message);
         if (!updated) return res.status(404).json({ success: false, message: 'Order or note not found' });
         return res.status(200).json({ success: true, data: updated });
      }
      const order = await Order.findById(req.params.id);
      if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
      const note = order.timeline?.id(req.params.noteId);
      if (!note) return res.status(404).json({ success: false, message: 'Note not found' });
      note.message = message;
      note.editedAt = new Date();
      const updated = await order.save();
      res.status(200).json({ success: true, data: updated });
   } catch (err) {
      res.status(400).json({ success: false, message: err.message });
   }
};

// @desc    Delete timeline note
// @route   DELETE /api/orders/:id/note/:noteId
// @access  Private/Admin
exports.deleteOrderTimelineNote = async (req, res) => {
   try {
      if (isDevStore()) {
         const updated = devStore.deleteOrderTimelineNote(req.params.id, req.params.noteId);
         if (!updated) return res.status(404).json({ success: false, message: 'Order or note not found' });
         return res.status(200).json({ success: true, data: updated });
      }
      const order = await Order.findById(req.params.id);
      if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
      order.timeline = (order.timeline || []).filter((n) => String(n._id) !== String(req.params.noteId));
      const updated = await order.save();
      res.status(200).json({ success: true, data: updated });
   } catch (err) {
      res.status(400).json({ success: false, message: err.message });
   }
};

// @desc    Assign employee / packer to an order
// @route   PUT /api/orders/:id/assign
// @access  Private/Admin
exports.assignOrderStaff = async (req, res) => {
   try {
      const { assignedStaff = '', packerName = '' } = req.body || {};
      if (isDevStore()) {
         const updated = devStore.assignOrderStaff(req.params.id, { assignedStaff, packerName });
         if (!updated) return res.status(404).json({ success: false, message: 'Order not found' });
         return res.status(200).json({ success: true, data: updated });
      }
      const order = await Order.findById(req.params.id);
      if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
      if (assignedStaff !== undefined) order.assignedStaff = assignedStaff;
      if (packerName !== undefined) order.packerName = packerName;
      order.timeline.unshift({
         message: `Assigned ${assignedStaff || packerName || 'staff'} to order`,
         author: req.user?.name || 'Admin',
         type: 'status'
      });
      const updated = await order.save();
      res.status(200).json({ success: true, data: updated });
   } catch (err) {
      res.status(400).json({ success: false, message: err.message });
   }
};

// @desc    Edit line items on draft or unfulfilled order and recalculate totals
// @route   PUT /api/orders/:id/items
// @access  Private/Admin
exports.editOrderItems = async (req, res) => {
   try {
      const { orderItems = [], shippingPrice, discountAmount } = req.body || {};
      if (!Array.isArray(orderItems) || orderItems.length === 0) {
         return res.status(400).json({ success: false, message: 'Order must contain at least one item' });
      }
      if (isDevStore()) {
         const updated = devStore.editOrderItems(req.params.id, { orderItems, shippingPrice, discountAmount });
         if (!updated) return res.status(404).json({ success: false, message: 'Order not found' });
         return res.status(200).json({ success: true, data: updated });
      }
      const order = await Order.findById(req.params.id);
      if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
      order.orderItems = orderItems.map((it) => ({
         name: it.name,
         qty: Math.max(1, Number(it.qty || 1)),
         price: Number(it.price || 0),
         image: it.image || '',
         size: it.size || 'One Size',
         color: it.color || 'Default',
         product: it.product && !String(it.product).startsWith('custom-') ? it.product : undefined
      }));
      order.itemsPrice = order.orderItems.reduce((s, it) => s + Number(it.price) * Number(it.qty), 0);
      if (shippingPrice !== undefined) order.shippingPrice = Number(shippingPrice || 0);
      if (discountAmount !== undefined) order.discountAmount = Number(discountAmount || 0);
      order.totalPrice = Math.max(0, order.itemsPrice + Number(order.shippingPrice || 0) - Number(order.discountAmount || 0));
      order.timeline.unshift({
         message: `Order line items edited (New total LKR ${order.totalPrice.toLocaleString()})`,
         author: req.user?.name || 'Admin',
         type: 'status'
      });
      const updated = await order.save();
      res.status(200).json({ success: true, data: updated });
   } catch (err) {
      res.status(400).json({ success: false, message: err.message });
   }
};

// @desc    Update permanent order staff note
// @route   PUT /api/orders/:id/note
// @access  Private/Admin
exports.updateOrderStaffNote = async (req, res) => {
   try {
      const staffNote = String(req.body?.staffNote ?? '').trim();
      if (isDevStore()) {
         const updated = devStore.updateOrderStaffNote(req.params.id, staffNote);
         if (!updated) return res.status(404).json({ success: false, message: 'Order not found' });
         return res.status(200).json({ success: true, data: updated });
      }
      const order = await Order.findById(req.params.id);
      if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
      order.staffNote = staffNote;
      order.timeline = order.timeline || [];
      order.timeline.unshift({
         message: staffNote ? `Staff note updated` : 'Staff note cleared',
         author: req.user?.name || 'Admin',
         type: 'note'
      });
      const updated = await order.save();
      res.status(200).json({ success: true, data: updated });
   } catch (err) {
      res.status(400).json({ success: false, message: err.message });
   }
};

// @desc    Archive or unarchive order
// @route   PUT /api/orders/:id/archive
// @access  Private/Admin
exports.archiveOrder = async (req, res) => {
   try {
      const archived = req.body?.archived !== false;
      if (isDevStore()) {
         const updated = devStore.archiveOrder(req.params.id, archived);
         if (!updated) return res.status(404).json({ success: false, message: 'Order not found' });
         return res.status(200).json({ success: true, data: updated });
      }
      const order = await Order.findById(req.params.id);
      if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
      order.isArchived = archived;
      order.timeline.unshift({
         message: archived ? 'Order archived' : 'Order unarchived',
         author: req.user?.name || 'Admin',
         type: 'status'
      });
      const updated = await order.save();
      res.status(200).json({ success: true, data: updated });
   } catch (err) {
      res.status(400).json({ success: false, message: err.message });
   }
};

// @desc    Update order tags
// @route   PUT /api/orders/:id/tags
// @access  Private/Admin
exports.updateOrderTags = async (req, res) => {
   try {
      const tags = Array.isArray(req.body?.tags) ? req.body.tags.map((t) => String(t).trim()).filter(Boolean) : [];
      if (isDevStore()) {
         const updated = devStore.updateOrderTags(req.params.id, tags);
         if (!updated) return res.status(404).json({ success: false, message: 'Order not found' });
         return res.status(200).json({ success: true, data: updated });
      }
      const order = await Order.findById(req.params.id);
      if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
      order.tags = tags;
      const updated = await order.save();
      res.status(200).json({ success: true, data: updated });
   } catch (err) {
      res.status(400).json({ success: false, message: err.message });
   }
};

// @desc    Duplicate an order as a Draft order
// @route   POST /api/orders/:id/duplicate
// @access  Private/Admin
exports.duplicateOrder = async (req, res) => {
   try {
      if (isDevStore()) {
         const created = devStore.duplicateOrder(req.params.id);
         if (!created) return res.status(404).json({ success: false, message: 'Order not found' });
         return res.status(201).json({ success: true, data: created });
      }
      const src = await Order.findById(req.params.id);
      if (!src) return res.status(404).json({ success: false, message: 'Order not found' });
      const created = await Order.create({
         email: src.email,
         orderItems: src.orderItems.map((i) => ({ name: i.name, qty: i.qty, image: i.image, price: i.price, product: i.product, size: i.size, color: i.color })),
         shippingAddress: src.shippingAddress,
         paymentMethod: src.paymentMethod,
         itemsPrice: src.itemsPrice,
         shippingPrice: src.shippingPrice,
         discountCode: src.discountCode,
         discountAmount: src.discountAmount,
         totalPrice: src.totalPrice,
         isPaid: false,
         status: 'draft',
         financialStatus: 'pending',
         fulfillmentStatus: 'unfulfilled',
         channel: 'Draft Order',
         tags: src.tags || [],
         staffNote: `Duplicated from ${src.orderNumber}`,
         timeline: [{
            message: `Draft duplicated from ${src.orderNumber}`,
            author: req.user?.name || 'Admin',
            type: 'created'
         }]
      });
      res.status(201).json({ success: true, data: created });
   } catch (err) {
      res.status(400).json({ success: false, message: err.message });
   }
};

// @desc    Send invoice notification for a draft or unpaid order
// @route   POST /api/orders/:id/send-invoice
// @access  Private/Admin
exports.sendOrderInvoice = async (req, res) => {
   try {
      if (isDevStore()) {
         const updated = devStore.sendOrderInvoice(req.params.id);
         if (!updated) return res.status(404).json({ success: false, message: 'Order not found' });
         return res.status(200).json({ success: true, message: `Invoice dispatched to ${updated.email}`, data: updated });
      }
      const order = await Order.findById(req.params.id);
      if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
      order.invoiceSentAt = new Date();
      order.timeline = order.timeline || [];
      order.timeline.unshift({
         message: `Invoice (${order.orderNumber}) sent to ${order.email}`,
         author: req.user?.name || 'Admin',
         type: 'invoice'
      });
      const updated = await order.save();
      res.status(200).json({ success: true, message: `Invoice sent to ${updated.email}`, data: updated });
   } catch (err) {
      res.status(400).json({ success: false, message: err.message });
   }
};

// @desc    Cancel / Void order cleanly with optional restock
// @route   PUT /api/orders/:id/void
// @access  Private/Admin
exports.voidOrder = async (req, res) => {
   try {
      const { restock = true, reason = 'Order cancelled by merchant' } = req.body || {};
      if (isDevStore()) {
         const updated = devStore.voidOrder(req.params.id, { restock });
         if (!updated) return res.status(404).json({ success: false, message: 'Order not found' });
         return res.status(200).json({ success: true, data: updated });
      }
      const order = await Order.findById(req.params.id);
      if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
      order.status = 'cancelled';
      order.financialStatus = 'voided';
      order.isPaid = false;
      if (restock) {
         await restockMongoItems(order.orderItems);
         order.fulfillmentStatus = 'restocked';
      }
      order.timeline = order.timeline || [];
      order.timeline.unshift({
         message: `${reason}${restock ? ' (Items restocked)' : ''}`,
         author: req.user?.name || 'Admin',
         type: 'status'
      });
      const updated = await order.save();
      res.status(200).json({ success: true, data: updated });
   } catch (err) {
      res.status(400).json({ success: false, message: err.message });
   }
};
