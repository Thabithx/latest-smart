const Order = require('../models/Order');
const User = require('../models/User');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const { isDevStore } = require('../config/database');
const devStore = require('../devStore');
const { createNotification } = require('./notificationController');
const sendEmail = require('../utils/sendEmail');
const { orderConfirmationTemplate, trackingUpdateTemplate, adminOrderNotificationTemplate } = require('../utils/emailTemplates');
const { bookFadarParcelForOrder, syncMongoFulfillmentState, resolveFulfillmentItems, assertShippable, plainAddress } = require('./fadarController');

const ORDER_STATUSES = ['draft', 'pending', 'paid', 'processing', 'packaged', 'out for delivery', 'delivered', 'completed', 'cancelled', 'returned'];
const { buildPayHereParams, buildKokoParams, isKokoEnabled } = require('../utils/paymentPayloads');
const crypto = require('crypto');
const { priceOnlineOrder } = require('../utils/orderPricing');
const { saleBlock } = require('../utils/saleState');
const { deductStockOnce, restockOnce } = require('../utils/orderStock');

const CLOSED_STATUSES = ['cancelled', 'returned'];

/**
 * Keeps shelf stock in step when staff move an order in or out of cancelled/returned:
 * closing it puts the items back, reopening a paid order takes them again.
 */
async function syncStockWithStatus(order, previousStatus) {
   const nowClosed = CLOSED_STATUSES.includes(order.status);
   const wasClosed = CLOSED_STATUSES.includes(previousStatus);
   if (order.status === 'cancelled' && !wasClosed) {
      if (await restockOnce(order)) order.fulfillmentStatus = 'restocked';
   } else if (wasClosed && !nowClosed && order.isPaid && !order.stockDeducted) {
      await deductStockOnce(order);
      if (order.fulfillmentStatus === 'restocked') order.fulfillmentStatus = 'unfulfilled';
   }
}

/** A cancelled order that was paid still needs its money sent back in PayHere. */
function cancelRefundReminder(order) {
   const outstanding = Number(order.totalPrice || 0) - Number(order.refundedAmount || 0);
   return order.status === 'cancelled' && order.isPaid && outstanding > 0
      ? ` · Paid LKR ${outstanding.toLocaleString()} not refunded yet: use Refund and send the money back in PayHere`
      : '';
}

// @desc    Create new order
// @route   POST /api/orders
// @access  Private
exports.createOrder = async (req, res) => {
   const start = Date.now();
   console.log(`[ORDER PROTOCOL START] User: ${req.user ? req.user.id : 'Guest'}`);

   try {
      const requestedMethod = req.body.paymentMethod || 'PayHere';
      const allowedMethods = isKokoEnabled() ? ['PayHere', 'Koko'] : ['PayHere'];
      if (!allowedMethods.includes(requestedMethod)) {
         return res.status(400).json({
            success: false,
            message: 'This payment method is not available. Please pay with PayHere.'
         });
      }

      if (isDevStore()) {
         if (!req.body.orderItems || req.body.orderItems.length === 0) {
            return res.status(400).json({ success: false, message: 'No order items' });
         }
         const blocked = req.body.orderItems
            .map((i) => saleBlock(devStore.getProducts({ status: 'all' }).find((p) => String(p._id) === String(i.product))))
            .find(Boolean);
         if (blocked) {
            return res.status(409).json({ success: false, message: `${blocked} Please remove it from your bag to continue.` });
         }
         const createdDevOrder = devStore.createOrder({ ...req.body, paymentMethod: requestedMethod }, req.user);
         const payhereParams = requestedMethod === 'PayHere' ? buildPayHereParams(createdDevOrder) : null;
         const kokoParams = requestedMethod === 'Koko' ? buildKokoParams(createdDevOrder) : null;
         return res.status(201).json({
            success: true,
            data: createdDevOrder,
            payhereParams,
            kokoParams
         });
      }
      const { orderItems, shippingAddress = {}, totalPrice: clientTotal, email } = req.body;
      const paymentMethod = requestedMethod;

      const priced = await priceOnlineOrder({
         orderItems,
         discountCode: req.body.discountCode,
         city: shippingAddress.city
      });

      if (clientTotal !== undefined && Math.abs(Number(clientTotal) - priced.totalPrice) > 1) {
         console.warn(`[ORDER PRICE MISMATCH] client ${clientTotal} vs server ${priced.totalPrice}`);
         return res.status(409).json({
            success: false,
            message: `Prices in your cart have changed (new total LKR ${priced.totalPrice.toLocaleString()}). Please refresh the page and try again.`,
            totalPrice: priced.totalPrice
         });
      }

      // The address typed at checkout wins, so a shopper can get updates where they prefer
      const orderEmail = String(email || req.user?.email || '').trim().toLowerCase();
      if (!orderEmail) {
         return res.status(400).json({ success: false, message: 'Email is required' });
      }
      const order = new Order({
         ...priced,
         user: req.user ? req.user.id : null,
         shippingAddress,
         paymentMethod,
         email: orderEmail
      });

      // The bag is emptied on the payment-success page, so a cancelled payment keeps the customer's items
      const createdOrder = await order.save();

      const payhereParams = paymentMethod === 'PayHere' ? buildPayHereParams(createdOrder) : null;
      const kokoParams = paymentMethod === 'Koko' ? buildKokoParams(createdOrder) : null;

      res.status(201).json({
         success: true,
         data: createdOrder,
         payhereParams,
         kokoParams
      });

      console.log(`[ORDER PROTOCOL DISPATCHED] Order ${createdOrder._id} (${paymentMethod}) awaiting gateway confirmation.`);
   } catch (err) {
      console.error(`[ORDER PROTOCOL FAILURE] Time elapsed: ${Date.now() - start}ms - Error: ${err.message}`);
      res.status(err.statusCode || 400).json({ success: false, message: err.message });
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
                  subject: `Your Latest Smart order ${order.orderNumber} is on the way`,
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

      const current = plainAddress(order.shippingAddress);
      const pick = (next, prev) => String(next !== undefined && next !== null && String(next).trim() !== '' ? next : (prev || '')).trim();
      order.shippingAddress = {
         ...current,
         address: pick(address, current.address),
         city: pick(city, current.city),
         phone: pick(phone, current.phone),
         phone2: phone2 !== undefined ? String(phone2 || '').trim() : (current.phone2 || ''),
         firstName: pick(firstName, current.firstName),
         lastName: pick(lastName, current.lastName)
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
      // An email alone is not proof of ownership: guests also need an order id saved by this browser
      // at checkout, or the order number from their confirmation.
      const ids = String(req.query.ids || '')
         .split(',')
         .map((x) => x.trim())
         .filter((x) => /^[a-f0-9]{24}$/i.test(x))
         .slice(0, 50);
      const ref = String(req.query.ref || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^LS/, '');
      if (!email || (ids.length === 0 && ref.length < 4)) {
         return res.status(400).json({ success: false, message: 'Enter the email and order number from your confirmation.' });
      }
      const matchesRef = (o) => {
         if (ref.length < 4) return false;
         const num = String(o.orderNumber || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^LS/, '');
         return num === ref || String(o._id).toUpperCase().endsWith(ref);
      };
      if (isDevStore()) {
         const all = devStore.getGuestOrders(email) || [];
         return res.status(200).json({
            success: true,
            data: all.filter((o) => ids.includes(String(o._id)) || matchesRef(o))
         });
      }
      const orders = await Order.find({ email, user: null, $or: [{ status: { $ne: 'draft' } }, { isPaid: true }] }).sort('-createdAt');
      const visible = orders.filter((o) => ids.includes(String(o._id)) || matchesRef(o));
      if (ref && visible.length === 0 && ids.length === 0) {
         return res.status(404).json({ success: false, message: 'No order found with that email and order number.' });
      }
      res.status(200).json({
         success: true,
         data: visible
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
      // Checkouts that were never paid stay out of the customer's history
      const orders = await Order.find({ user: req.user.id, $or: [{ status: { $ne: 'draft' } }, { isPaid: true }] })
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

exports.linkGuestOrders = async (email, userId, { onlyIds = null } = {}) => {
   try {
      if (!email) return 0;
      if (Array.isArray(onlyIds) && onlyIds.length === 0) return 0;
      const normalizedEmail = email.trim().toLowerCase();
      const escapedEmail = normalizedEmail.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

      const result = await Order.updateMany(
         {
            email: { $regex: new RegExp(`^\\s*${escapedEmail}\\s*$`, 'i') },
            user: null,
            ...(Array.isArray(onlyIds) ? { _id: { $in: onlyIds } } : {})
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
      const { email, orderIds } = req.body;
      let count = await exports.linkGuestOrders(req.user.email, req.user.id);

      // A different checkout email is only linked for orders this browser placed (ids saved at checkout)
      const ids = Array.isArray(orderIds) ? orderIds.filter((x) => /^[a-f0-9]{24}$/i.test(String(x))).slice(0, 50) : [];
      if (email && ids.length && email.toLowerCase() !== req.user.email.toLowerCase()) {
         count += await exports.linkGuestOrders(email, req.user.id, { onlyIds: ids });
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
      if (!ORDER_STATUSES.includes(req.body?.status)) {
         return res.status(400).json({ success: false, message: 'Invalid order status' });
      }
      if (isDevStore()) {
         const updated = devStore.updateOrderStatus(req.params.id, req.body.status);
         if (!updated) return res.status(404).json({ success: false, message: 'Order not found' });
         return res.status(200).json({ success: true, data: updated });
      }

      const order = await Order.findById(req.params.id);

      if (order) {
         if (order.status === req.body.status) {
            return res.status(200).json({ success: true, data: order });
         }
         const previousStatus = order.status;
         order.status = req.body.status || order.status;
         await syncStockWithStatus(order, previousStatus);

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
            if (!order.isPaid) await deductStockOnce(order);
            order.isPaid = true;
            order.financialStatus = 'paid';
            if (!order.paidAt) order.paidAt = Date.now();
         }

         order.timeline = order.timeline || [];
         order.timeline.unshift({
            message: `Order status changed to ${order.status}${cancelRefundReminder(order)}`,
            author: req.user?.name || 'Admin',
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
      if (!ORDER_STATUSES.includes(status)) {
         return res.status(400).json({ success: false, message: 'Invalid order status' });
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

         if (status === 'delivered' || status === 'completed') {
            order.isDelivered = true;
            if (!order.deliveredAt) order.deliveredAt = Date.now();
            if (order.fulfillmentStatus === 'unfulfilled' || order.fulfillmentStatus === 'partial') order.fulfillmentStatus = 'fulfilled';
         }

         if (status === 'paid') {
            if (!order.isPaid) await deductStockOnce(order);
            order.isPaid = true;
            order.financialStatus = 'paid';
            if (!order.paidAt) order.paidAt = Date.now();
         }

         if (oldStatus !== status) await syncStockWithStatus(order, oldStatus);

         order.timeline = order.timeline || [];
         order.timeline.unshift({
            message: `Order status changed to ${status} (bulk update)${cancelRefundReminder(order)}`,
            author: req.user?.name || 'Admin',
            type: 'status'
         });
         await order.save();

         // Moving into processing books the Fadar parcel (status is saved first so a failed booking isn't lost)
         let fadarSuccess = false;
         let fadarMessage = '';
         if (oldStatus !== 'processing' && status === 'processing' && !order.fadar_order_id) {
            try {
               const weight = (weights && weights[order._id]) || order.parcelWeight || 1;
               const booked = await bookFadarParcelForOrder(order._id, { weight, actorName: req.user?.name });
               fadarSuccess = true;
               fadarMessage = booked.waybill;
            } catch (fadarErr) {
               fadarMessage = fadarErr.message;
            }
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

      const order = new Order({
         email: (email || 'walkin@latestsmartclothing.com').trim().toLowerCase(),
         orderItems: sanitizedItems,
         shippingAddress: {
            firstName: shippingAddress.firstName || 'Walk-in',
            lastName: shippingAddress.lastName || 'Client',
            address: shippingAddress.address || 'Showroom Counter',
            city: shippingAddress.city || 'Anuradhapura',
            phone: shippingAddress.phone || '0720902629'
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
      if (!isDraft) await deductStockOnce(order);
      await order.save();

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

      if (order.isPaid) return res.status(400).json({ success: false, message: 'Order is already paid' });
      if (['cancelled', 'returned'].includes(order.status)) {
         return res.status(400).json({ success: false, message: `Order is ${order.status}` });
      }
      if (paymentMethod) order.paymentMethod = paymentMethod;
      await deductStockOnce(order);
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

      assertShippable(order);
      const fulIdx = (order.fulfillments || []).length + 1;
      const fulItems = resolveFulfillmentItems(order, items);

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

      if (notifyCustomer && finalTracking && carrier !== 'Showroom Pickup') {
         setImmediate(async () => {
            try {
               const user = updated.user ? await User.findById(updated.user) : null;
               const recipientEmail = updated.email || user?.email;
               const recipientName = user?.name || `${updated.shippingAddress?.firstName || ''} ${updated.shippingAddress?.lastName || ''}`.trim();
               if (recipientEmail) {
                  await sendEmail({
                     email: recipientEmail,
                     subject: `Your Latest Smart order ${updated.orderNumber} is on the way`,
                     html: trackingUpdateTemplate(updated, finalTracking, { name: recipientName || 'Valued Client' })
                  });
               }
            } catch (emailErr) {
               console.error('[FULFILL EMAIL] Shipment email failed:', emailErr.message);
            }
         });
      }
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
      if (ful.status === 'cancelled') return res.status(200).json({ success: true, data: order });
      ful.status = 'cancelled';
      syncMongoFulfillmentState(order);
      if (order.fulfillmentStatus === 'unfulfilled' && ['out for delivery', 'packaged'].includes(order.status)) {
         order.status = order.isPaid ? 'paid' : 'processing';
      }
      const fadarNote = /fadar/i.test(ful.carrier || '') && ful.trackingNumber
         ? ` · Parcel ${ful.trackingNumber} is still booked with Fadar Express: cancel the pickup with Fadar too`
         : '';
      order.timeline.unshift({
         message: `Fulfillment ${ful.fulfillmentNumber || ''} cancelled${fadarNote}`,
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

      if (!order.isPaid && Number(order.refundedAmount || 0) <= 0) {
         return res.status(400).json({ success: false, message: 'This order has not been paid, so there is nothing to refund. Use Cancel order instead.' });
      }
      const priorRefund = Number(order.refundedAmount || 0);
      const refundable = Math.max(0, Number(order.totalPrice || 0) - priorRefund);
      const requested = amount === undefined || amount === null || amount === '' ? refundable : Number(amount);
      if (!Number.isFinite(requested) || requested <= 0) {
         return res.status(400).json({ success: false, message: 'Refund amount must be more than 0' });
      }
      if (requested > refundable + 0.01) {
         return res.status(400).json({ success: false, message: `Only LKR ${refundable.toLocaleString()} is left to refund on this order` });
      }
      const addedRefund = requested;
      const totalRefunded = Math.min(order.totalPrice, priorRefund + addedRefund);
      order.refundedAmount = totalRefunded;
      order.financialStatus = totalRefunded >= order.totalPrice ? 'refunded' : 'partially_refunded';
      order.isPaid = totalRefunded < order.totalPrice;
      let restocked = false;
      const fullRefund = totalRefunded >= order.totalPrice;
      // A part refund (one item, or the delivery fee) must not put every item back on the shelf
      if (restock && fullRefund) {
         restocked = await restockOnce(order);
         if (restocked) order.fulfillmentStatus = 'restocked';
      }
      if (totalRefunded >= order.totalPrice) {
         order.status = 'returned';
      }
      order.timeline = order.timeline || [];
      order.timeline.unshift({
         message: `Refunded LKR ${addedRefund.toLocaleString()} - ${reason}${restocked ? ' (Items restocked)' : ''}`,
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
      if (CLOSED_STATUSES.includes(order.status)) {
         return res.status(400).json({ success: false, message: `This order is ${order.status}, so its items can't be edited.` });
      }
      const hadStock = Boolean(order.stockDeducted);
      const previousTotal = Number(order.totalPrice || 0);
      // Put the old items back on the shelf before taking the new ones
      if (hadStock) await restockOnce(order);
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
      if (hadStock) await deductStockOnce(order);
      const difference = order.totalPrice - previousTotal;
      const balanceNote = order.isPaid && Math.abs(difference) >= 1
         ? difference > 0
            ? ` · Customer already paid LKR ${previousTotal.toLocaleString()}: collect LKR ${difference.toLocaleString()} more`
            : ` · Customer already paid LKR ${previousTotal.toLocaleString()}: refund LKR ${Math.abs(difference).toLocaleString()}`
         : '';
      order.timeline.unshift({
         message: `Order line items edited (New total LKR ${order.totalPrice.toLocaleString()})${balanceNote}`,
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
      if (!order.email || /walkin@/i.test(order.email)) {
         return res.status(400).json({ success: false, message: 'Add the customer\'s email to this order before sending an invoice.' });
      }
      const sent = await sendEmail({
         email: order.email,
         subject: `Your Latest Smart invoice ${order.orderNumber}`,
         html: orderConfirmationTemplate(order, { name: order.shippingAddress?.firstName || 'there' })
      }).then((r) => !r?.mock).catch((e) => {
         console.error('[INVOICE EMAIL] failed:', e.message);
         return false;
      });
      if (!sent) return res.status(502).json({ success: false, message: 'The invoice email could not be sent. Check the Brevo email setup, then try again.' });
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
      if (order.status === 'cancelled') {
         return res.status(400).json({ success: false, message: 'Order is already cancelled' });
      }
      const wasPaid = order.isPaid && Number(order.refundedAmount || 0) < Number(order.totalPrice || 0);
      order.status = 'cancelled';
      order.financialStatus = wasPaid ? order.financialStatus : 'voided';
      let restocked = false;
      if (restock) {
         restocked = await restockOnce(order);
         if (restocked) order.fulfillmentStatus = 'restocked';
      }
      order.timeline = order.timeline || [];
      order.timeline.unshift({
         message: `${reason}${restocked ? ' (Items restocked)' : ''}${wasPaid ? ' · Payment not refunded yet: issue a refund if the customer paid' : ''}`,
         author: req.user?.name || 'Admin',
         type: 'status'
      });
      const updated = await order.save();
      res.status(200).json({ success: true, data: updated });
   } catch (err) {
      res.status(400).json({ success: false, message: err.message });
   }
};
