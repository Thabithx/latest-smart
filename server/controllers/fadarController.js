const axios = require('axios');
const FormData = require('form-data');
const Order = require('../models/Order');
const Settings = require('../models/Settings');
const User = require('../models/User');
const { isDevStore } = require('../config/database');
const devStore = require('../devStore');
const enterpriseStore = require('../services/enterpriseStore');
const sendEmail = require('../utils/sendEmail');
const { trackingUpdateTemplate } = require('../utils/emailTemplates');

const FADAR_API_URL = 'https://www.fdedomestic.com/api/parcel/new_api_v1.php';

// Fadar replies HTTP 200 with {"status":"<code>","waybill_no":"..."}; anything but 200 is a rejection.
const FADAR_STATUS_MESSAGES = {
   '201': 'inactive or incorrect client account',
   '202': 'invalid order ID',
   '203': 'invalid parcel weight',
   '204': 'empty or invalid parcel description',
   '205': 'empty or invalid recipient name',
   '206': 'recipient phone number is not valid',
   '207': 'second phone number is not valid',
   '208': 'empty or invalid address',
   '209': 'empty or invalid COD amount',
   '210': 'invalid city',
   '211': 'parcel could not be saved, try again',
   '212': 'API key or client ID is incorrect',
   '213': 'client account is inactive',
   '214': 'invalid exchange value'
};

function parseFadarResponse(data) {
   if (data && typeof data === 'object') return data;
   try {
      return JSON.parse(String(data || '').trim());
   } catch {
      return { raw: String(data || '').slice(0, 200) };
   }
}

/** Sandbox waybills are only allowed off production, or when the admin explicitly asks for one. */
function sandboxFallbackAllowed(settings, forceSandbox) {
   if (forceSandbox) return true;
   if (process.env.NODE_ENV === 'production') return false;
   return settings.fadarSandboxFallback !== false;
}

function normalizeSriLankaPhone(phone) {
   let digits = String(phone || '').replace(/\D/g, '');
   if (digits.length === 9) digits = `0${digits}`;
   return digits;
}

function computeNumericOrderId(orderId) {
   const hexId = String(orderId || '').slice(-7);
   const parsed = parseInt(hexId, 16);
   return Number.isNaN(parsed) ? Date.now().toString().slice(-7) : String(parsed);
}

function resolveCodAmount(order, explicitCod) {
   if (explicitCod !== undefined && explicitCod !== null && explicitCod !== '') {
      return Math.max(0, Number(explicitCod) || 0);
   }
   const isCod = order.paymentMethod === 'COD' || order.paymentMethod === 'Cash on Delivery';
   return isCod && !order.isPaid ? Math.max(0, Number(order.totalPrice || 0)) : 0;
}

function syncMongoFulfillmentState(order) {
   const active = (order.fulfillments || []).filter((f) => f.status !== 'cancelled');
   const map = {};
   for (const f of active) {
      for (const l of f.items || []) {
         const key = `${l.product || l.name}::${l.size || ''}::${l.color || ''}`;
         map[key] = (map[key] || 0) + Number(l.qty || 0);
      }
   }
   let ordered = 0;
   let fulfilled = 0;
   for (const it of order.orderItems || []) {
      const key = `${it.product || it.name}::${it.size || ''}::${it.color || ''}`;
      const qty = Number(it.qty || 0);
      ordered += qty;
      fulfilled += Math.min(qty, map[key] || 0);
   }
   if (fulfilled <= 0) order.fulfillmentStatus = 'unfulfilled';
   else if (fulfilled < ordered) order.fulfillmentStatus = 'partial';
   else order.fulfillmentStatus = 'fulfilled';
}

function fulfillmentLineKey(l) {
   return `${l.product || l.name}::${l.size || ''}::${l.color || ''}`;
}

/** Order lines with how many units are still waiting to be shipped. */
function remainingLines(order) {
   const shipped = {};
   for (const f of order.fulfillments || []) {
      if (f.status === 'cancelled') continue;
      for (const l of f.items || []) {
         const k = fulfillmentLineKey(l);
         shipped[k] = (shipped[k] || 0) + Number(l.qty || 0);
      }
   }
   return (order.orderItems || []).map((i) => {
      const k = fulfillmentLineKey(i);
      const already = Math.min(Number(i.qty || 0), shipped[k] || 0);
      shipped[k] = Math.max(0, (shipped[k] || 0) - already);
      return {
         name: i.name,
         qty: Math.max(0, Number(i.qty || 0) - already),
         size: i.size,
         color: i.color,
         image: i.image,
         price: i.price,
         product: i.product ? String(i.product) : ''
      };
   });
}

function httpError(message, statusCode = 400) {
   const err = new Error(message);
   err.statusCode = statusCode;
   return err;
}

/** Refuses orders that must not ship: cancelled/returned, or online orders whose payment never arrived. */
function assertShippable(order) {
   if (['cancelled', 'returned'].includes(order.status)) {
      throw httpError(`Order is ${order.status} and can't be fulfilled.`);
   }
   if (['PayHere', 'Koko'].includes(order.paymentMethod) && !order.isPaid) {
      throw httpError(`${order.paymentMethod} payment for this order hasn't been confirmed, so it can't be shipped yet.`);
   }
}

/**
 * Works out which units to put in a new fulfilment. With no explicit items it takes everything
 * still unshipped. Never allows shipping more of a line than is left.
 */
function resolveFulfillmentItems(order, items) {
   const remaining = remainingLines(order);
   const left = {};
   for (const r of remaining) left[fulfillmentLineKey(r)] = (left[fulfillmentLineKey(r)] || 0) + r.qty;

   let chosen;
   if (Array.isArray(items) && items.length > 0) {
      chosen = items.filter((l) => Number(l.qty || 0) > 0).map((l) => ({
         name: l.name,
         qty: Math.floor(Number(l.qty)),
         size: l.size,
         color: l.color,
         image: l.image,
         price: l.price,
         product: l.product ? String(l.product) : ''
      }));
      for (const l of chosen) {
         const k = fulfillmentLineKey(l);
         if (!left[k] || l.qty > left[k]) {
            throw httpError(`Only ${left[k] || 0} of "${l.name}"${l.size ? ` (${l.size})` : ''} left to fulfill.`, 409);
         }
         left[k] -= l.qty;
      }
   } else {
      chosen = remaining.filter((r) => r.qty > 0);
   }
   if (chosen.length === 0) throw httpError('All items in this order are already fulfilled. To rebook, cancel the existing fulfilment on the order first.', 409);
   return chosen;
}

function plainAddress(addr) {
   if (!addr) return {};
   return typeof addr.toObject === 'function' ? addr.toObject() : { ...addr };
}

async function recordFadarAttemptLog(entry) {
   try {
      await enterpriseStore.createCollectionItem('fadarLogs', entry);
   } catch (e) {
      console.error('[FADAR LOG ERROR]:', e.message);
   }
}

async function bookFadarParcelForOrder(orderId, options = {}) {
   const {
      weight = 1,
      parcelDescription,
      recipientName,
      recipientPhone,
      recipientPhone2,
      recipientAddress,
      recipientCity,
      codAmount,
      exchange = false,
      items = null,
      notifyCustomer = true,
      forceSandbox = false,
      allowRetry = false,
      additionalFulfillment = false
   } = options;

   const weightVal = Number(weight) > 0 ? Number(weight) : 1;

   if (isDevStore()) {
      const order = devStore.findDevOrder(orderId);
      if (!order) {
         const err = new Error('Order not found');
         err.statusCode = 404;
         throw err;
      }

      assertShippable(order);
      const devItems = resolveFulfillmentItems(order, items);

      if (recipientName || recipientPhone || recipientAddress || recipientCity || recipientPhone2 !== undefined) {
         const nameParts = String(recipientName || '').trim().split(/\s+/);
         order.shippingAddress = {
            ...plainAddress(order.shippingAddress),
            ...(recipientName ? { firstName: nameParts[0] || '', lastName: nameParts.slice(1).join(' ') } : {}),
            ...(recipientPhone ? { phone: recipientPhone } : {}),
            ...(recipientPhone2 !== undefined ? { phone2: recipientPhone2 } : {}),
            ...(recipientAddress ? { address: recipientAddress } : {}),
            ...(recipientCity ? { city: recipientCity } : {})
         };
      }

      const calculatedCod = resolveCodAmount(order, codAmount);
      const codeNum = String(Math.floor(100000 + Math.random() * 899999));
      const waybill = `FD-${codeNum}`;

      const updated = devStore.fulfillOrder(orderId, {
         carrier: 'Fadar Express',
         trackingNumber: waybill,
         trackingUrl: `https://www.fdedomestic.com/track?id=${waybill}`,
         fadarOrderId: codeNum,
         fadarMode: 'sandbox',
         parcelWeight: weightVal,
         codAmount: calculatedCod,
         exchange: Boolean(exchange),
         notifyCustomer,
         items: devItems
      });

      await recordFadarAttemptLog({
         orderId: String(order._id),
         orderNumber: order.orderNumber || `#LS-${String(order._id).slice(-4).toUpperCase()}`,
         waybill,
         fadarMode: 'sandbox',
         codAmount: calculatedCod,
         weight: weightVal,
         recipientName: `${order.shippingAddress?.firstName || ''} ${order.shippingAddress?.lastName || ''}`.trim(),
         city: order.shippingAddress?.city || '',
         status: 'success',
         errorMessage: '',
         actor: options.actorName || 'Admin'
      });

      return {
         order: updated,
         waybill,
         fadar_order_id: codeNum,
         fadarMode: 'sandbox',
         codAmount: calculatedCod
      };
   }

   const order = await Order.findById(orderId);
   if (!order) {
      const err = new Error('Order not found');
      err.statusCode = 404;
      throw err;
   }

   assertShippable(order);
   const resolvedItems = resolveFulfillmentItems(order, items);

   if (recipientName || recipientPhone || recipientAddress || recipientCity || recipientPhone2 !== undefined) {
      const nameParts = String(recipientName || '').trim().split(/\s+/);
      order.shippingAddress = {
         ...plainAddress(order.shippingAddress),
         ...(recipientName ? { firstName: nameParts[0] || '', lastName: nameParts.slice(1).join(' ') } : {}),
         ...(recipientPhone ? { phone: recipientPhone } : {}),
         ...(recipientPhone2 !== undefined ? { phone2: recipientPhone2 } : {}),
         ...(recipientAddress ? { address: recipientAddress } : {}),
         ...(recipientCity ? { city: recipientCity } : {})
      };
   }

   const settings = (await Settings.findOne()) || {};
   const apiKey = String(process.env.FADAR_API_KEY || '').trim();
   const clientId = String(process.env.FADAR_CLIENT_ID || '').trim();
   const canFallbackSandbox = sandboxFallbackAllowed(settings, forceSandbox);

   const calculatedCod = resolveCodAmount(order, codAmount);
   const numericOrderId = computeNumericOrderId(order._id);
   const descriptionText = parcelDescription ||
      resolvedItems.map((it) => `${it.name}${it.size ? ` [${it.size}]` : ''} (Qty:${it.qty})`).join(', ').substring(0, 100);

   let fadarId = '';
   let fadarMode = 'live';

   if (apiKey && clientId && !forceSandbox) {
      const form = new FormData();
      form.append('api_key', apiKey);
      form.append('client_id', clientId);
      // A rebooked order (earlier fulfilment cancelled) needs a fresh reference so Fadar doesn't refuse a duplicate
      const priorBookings = (order.fulfillments || []).length;
      form.append('order_id', priorBookings > 0 ? `${numericOrderId}${priorBookings}` : numericOrderId);
      form.append('parcel_weight', String(weightVal));
      form.append('parcel_description', descriptionText || `Order ${order.orderNumber || numericOrderId}`);

      const fullRecipientName = `${order.shippingAddress?.firstName || ''} ${order.shippingAddress?.lastName || ''}`.trim();
      form.append('recipient_name', fullRecipientName || 'Valued Client');
      form.append('recipient_contact_1', normalizeSriLankaPhone(order.shippingAddress?.phone));
      form.append('recipient_contact_2', normalizeSriLankaPhone(order.shippingAddress?.phone2));
      form.append('recipient_address', order.shippingAddress?.address || '');
      form.append('recipient_city', order.shippingAddress?.city || '');
      form.append('amount', String(calculatedCod));
      form.append('exchange', exchange ? '1' : '0');

      let response;
      try {
         response = await axios.post(FADAR_API_URL, form, {
            headers: { ...form.getHeaders() },
            timeout: 20000
         });
      } catch (apiErr) {
         const detail = apiErr.response?.data?.message || apiErr.message;
         throw httpError(`Fadar Express didn't accept the booking: ${detail}`, 502);
      }

      const payload = parseFadarResponse(response.data);
      const status = String(payload.status ?? '').trim();
      const extracted = String(payload.waybill_no || '').trim();
      if ((status && status !== '200') || !extracted) {
         const reason = FADAR_STATUS_MESSAGES[status] || payload.message || payload.raw || 'no waybill number returned';
         console.error(`[FADAR] Booking rejected for ${order._id}: status ${status || 'n/a'}`, payload);
         throw httpError(`Fadar Express rejected the booking (code ${status || 'n/a'}: ${reason}).`, 502);
      }
      fadarId = extracted;
   } else if (canFallbackSandbox) {
      fadarMode = 'sandbox';
      fadarId = `FD-${numericOrderId.slice(-6).padStart(6, '0')}`;
   } else {
      const err = new Error('Fadar API credentials (FADAR_API_KEY, FADAR_CLIENT_ID) are missing.');
      err.statusCode = 400;
      throw err;
   }

   const fulIdx = (order.fulfillments || []).length + 1;
   order.fadar_order_id = fadarId;
   order.fadar_tracking_number = fadarId;
   order.trackingNumber = fadarId;
   order.carrier = 'Fadar Express';
   order.parcelWeight = weightVal;
   order.fadarExchange = Boolean(exchange);
   order.fadarMode = fadarMode;

   order.fulfillments = order.fulfillments || [];
   order.fulfillments.push({
      fulfillmentNumber: `${order.orderNumber || `#LS-${order._id.toString().slice(-4).toUpperCase()}`}-F${fulIdx}`,
      carrier: 'Fadar Express',
      trackingNumber: fadarId,
      trackingUrl: `https://www.fdedomestic.com/track?id=${fadarId}`,
      fadarOrderId: fadarId,
      fadarMode,
      parcelWeight: weightVal,
      codAmount: calculatedCod,
      exchange: Boolean(exchange),
      status: 'fulfilled',
      notifyCustomer: Boolean(notifyCustomer),
      items: resolvedItems
   });

   syncMongoFulfillmentState(order);
   if (['draft', 'pending', 'paid', 'processing', 'packaged'].includes(order.status)) {
      order.status = 'out for delivery';
   }

   order.timeline = order.timeline || [];
   order.timeline.unshift({
      message: `Fadar Express parcel ${fadarId} booked (${weightVal}kg · COD LKR ${calculatedCod.toLocaleString()})${fadarMode === 'sandbox' ? ' [Sandbox]' : ''}`,
      author: 'Admin',
      type: 'fulfillment'
   });

   const savedOrder = await order.save();

   await recordFadarAttemptLog({
      orderId: String(order._id),
      orderNumber: order.orderNumber || `#LS-${String(order._id).slice(-4).toUpperCase()}`,
      waybill: fadarId,
      fadarMode,
      codAmount: calculatedCod,
      weight: weightVal,
      recipientName: `${order.shippingAddress?.firstName || ''} ${order.shippingAddress?.lastName || ''}`.trim(),
      city: order.shippingAddress?.city || '',
      status: 'success',
      errorMessage: '',
      actor: options.actorName || 'Admin'
   });

   if (notifyCustomer && fadarMode === 'live') {
      setImmediate(async () => {
         try {
            const user = order.user ? await User.findById(order.user) : null;
            const recipientEmail = order.email || (user ? user.email : null);
            const customerName = user ? user.name : `${order.shippingAddress?.firstName || ''} ${order.shippingAddress?.lastName || ''}`.trim();
            if (recipientEmail) {
               await sendEmail({
                  email: recipientEmail,
                  subject: `LATEST SMART LOGISTICS: SHIPMENT DISPATCHED ${order.orderNumber || ''}`,
                  html: trackingUpdateTemplate(order, fadarId, { name: customerName || 'Valued Client' })
               });
            }
         } catch (emailErr) {
            console.error('[FADAR EMAIL DEFERRED]:', emailErr.message);
         }
      });
   }

   return {
      order: savedOrder,
      waybill: fadarId,
      fadar_order_id: fadarId,
      fadarMode,
      codAmount: calculatedCod
   };
}

// @desc    Get Fadar Express integration config status
// @route   GET /api/fadar/config
// @access  Private/Admin
exports.getFadarConfig = async (req, res) => {
   try {
      const settings = isDevStore() ? devStore.getSettings() : ((await Settings.findOne()) || {});
      res.status(200).json({
         success: true,
         data: {
            liveConfigured: Boolean(process.env.FADAR_API_KEY && process.env.FADAR_CLIENT_ID),
            isDevStore: isDevStore(),
            sandboxFallback: sandboxFallbackAllowed(settings, false),
            defaultWeight: settings.fadarDefaultWeight || 1,
            originCity: settings.fadarOriginCity || 'Anuradhapura',
            pickupName: settings.fadarPickupName || 'Latest Smart Flagship'
         }
      });
   } catch (err) {
      res.status(500).json({ success: false, message: err.message });
   }
};

// @desc    Create / book parcel in Fadar Express & add Shopify fulfillment
// @route   POST /api/fadar/create-parcel
// @access  Private/Admin
exports.createFadarParcel = async (req, res) => {
   try {
      const { orderId } = req.body;
      if (!orderId) {
         return res.status(400).json({ success: false, message: 'Order ID is required' });
      }

      const result = await bookFadarParcelForOrder(orderId, { ...req.body, actorName: req.user?.name || 'Admin' });
      res.status(200).json({
         success: true,
         message: `Fadar Express parcel ${result.waybill} booked successfully`,
         waybill: result.waybill,
         fadar_order_id: result.fadar_order_id,
         fadarMode: result.fadarMode,
         codAmount: result.codAmount,
         data: result.order
      });
   } catch (err) {
      const statusCode = err.statusCode || 500;
      console.error('[FADAR CREATE PARCEL ERROR]:', err.message);
      await recordFadarAttemptLog({
         orderId: String(req.body?.orderId || ''),
         orderNumber: '',
         waybill: '',
         fadarMode: req.body?.forceSandbox ? 'sandbox' : 'live',
         codAmount: Number(req.body?.codAmount || 0),
         weight: Number(req.body?.weight || 1),
         recipientName: req.body?.recipientName || '',
         city: req.body?.recipientCity || '',
         status: 'failed',
         errorMessage: err.message,
         actor: req.user?.name || 'Admin'
      });
      res.status(statusCode).json({
         success: false,
         message: err.message || 'Failed to book Fadar Express parcel'
      });
   }
};

// @desc    Batch book Fadar Express parcels for multiple orders
// @route   POST /api/fadar/batch-create
// @access  Private/Admin
exports.batchCreateFadarParcels = async (req, res) => {
   try {
      const { ids = [], weight = 1, forceSandbox = false } = req.body;
      if (!Array.isArray(ids) || ids.length === 0) {
         return res.status(400).json({ success: false, message: 'Please select at least one order' });
      }

      const results = [];
      for (const id of ids) {
         try {
            const booked = await bookFadarParcelForOrder(id, { weight, forceSandbox });
            results.push({ id, success: true, waybill: booked.waybill, fadarMode: booked.fadarMode });
         } catch (err) {
            results.push({ id, success: false, message: err.message });
         }
      }

      const succeeded = results.filter((r) => r.success).length;
      res.status(200).json({
         success: succeeded > 0,
         message: `Booked Fadar Express parcels for ${succeeded} of ${ids.length} order(s)`,
         results
      });
   } catch (err) {
      res.status(500).json({ success: false, message: err.message });
   }
};

exports.bookFadarParcelForOrder = bookFadarParcelForOrder;
exports.resolveFulfillmentItems = resolveFulfillmentItems;
exports.assertShippable = assertShippable;
exports.plainAddress = plainAddress;
exports.syncMongoFulfillmentState = syncMongoFulfillmentState;

