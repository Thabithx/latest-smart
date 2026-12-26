const Order = require('../models/Order');
const crypto = require('crypto');
const { isDevStore } = require('../config/database');
const devStore = require('../devStore');
const Product = require('../models/Product');
const { saleBlock } = require('../utils/saleState');
const { finalizeOrder } = require('../utils/orderFinalizer');
const { buildPayHereParams, buildKokoParams, normalizePemKey, isPayHereSandbox, isKokoEnabled } = require('../utils/paymentPayloads');

async function findOrderAny(orderId) {
   if (isDevStore()) return devStore.findDevOrder(orderId);
   return Order.findById(orderId);
}

/** An online order started earlier can't be paid once one of its pieces has left sale. Orders staff made can. */
async function blockedItem(order) {
   if (order.isPaid || (order.channel || 'Online Store') !== 'Online Store') return null;
   for (const item of order.orderItems || []) {
      const product = isDevStore() ? devStore.getProduct(String(item.product)) : await Product.findById(item.product).lean();
      const blocked = saleBlock(product);
      if (blocked) return blocked;
   }
   return null;
}

// @desc    Public gateway configuration readiness (no secrets exposed)
// @route   GET /api/payments/config
// @access  Public
exports.getPaymentConfig = async (req, res) => {
   const payhereConfigured = Boolean(process.env.PAYHERE_MERCHANT_ID && process.env.PAYHERE_SECRET);
   const kokoConfigured = Boolean(process.env.KOKO_MERCHANT_ID && process.env.KOKO_API_KEY && process.env.KOKO_PRIVATE_KEY);
   res.status(200).json({
      success: true,
      data: {
         payhereConfigured,
         payhereMode: isPayHereSandbox() ? 'sandbox' : 'live',
         kokoEnabled: isKokoEnabled(),
         kokoConfigured,
         kokoMode: process.env.KOKO_MODE === 'qa' ? 'qa' : 'live',
         simulationAvailable: process.env.NODE_ENV !== 'production'
      }
   });
};

// @desc    Initiate PayHere Payment Parameters
// @route   POST /api/payments/payhere/initiate
// @access  Public
exports.initiatePayHerePayment = async (req, res) => {
   try {
      const { orderId } = req.body;
      const order = await findOrderAny(orderId);
      if (!order) {
         return res.status(404).json({ success: false, message: 'Order not found' });
      }
      const blocked = await blockedItem(order);
      if (blocked) return res.status(409).json({ success: false, message: blocked });
      const params = buildPayHereParams(order);
      if (!params.configured && !params.simulationAvailable) {
         return res.status(400).json({ success: false, message: params.reason });
      }
      res.status(200).json({ success: true, params });
   } catch (err) {
      console.error('PayHere Initiation Error:', err);
      res.status(500).json({ success: false, message: err.message });
   }
};

// @desc    Initiate Koko Pay Signed Form Parameters
// @route   POST /api/payments/koko/initiate
// @access  Public
exports.initiateKokoPayment = async (req, res) => {
   if (!isKokoEnabled()) {
      return res.status(400).json({ success: false, message: 'Koko Pay is not available right now. Please pay with PayHere.' });
   }
   try {
      const { orderId } = req.body;
      const order = await findOrderAny(orderId);
      if (!order) {
         return res.status(404).json({ success: false, message: 'Order not found' });
      }
      const blocked = await blockedItem(order);
      if (blocked) return res.status(409).json({ success: false, message: blocked });
      const params = buildKokoParams(order);
      if (!params.configured && !params.simulationAvailable) {
         return res.status(400).json({ success: false, message: params.reason });
      }
      res.status(200).json({ success: true, params });
   } catch (err) {
      console.error('Koko Initiation Error:', err);
      res.status(500).json({ success: false, message: err.message });
   }
};

// @desc    PayHere Webhook Handler (Notify URL)
// @route   POST /api/payments/payhere/notify
// @access  Public (Signature Verified)
exports.payHereNotify = async (req, res) => {
   try {
      const {
         merchant_id,
         order_id,
         payment_id,
         payhere_amount,
         payhere_currency,
         status_code,
         md5sig
      } = req.body;

      const merchantSecret = (process.env.PAYHERE_SECRET || '').trim();
      if (!merchantSecret) {
         return res.status(500).send('PayHere secret missing');
      }
      const hashedSecret = crypto.createHash('md5').update(merchantSecret).digest('hex').toUpperCase();
      const signatureSource = `${merchant_id}${order_id}${payhere_amount}${payhere_currency}${status_code}${hashedSecret}`;
      const localMd5sig = crypto.createHash('md5').update(signatureSource).digest('hex').toUpperCase();

      if (localMd5sig !== String(md5sig || '').toUpperCase()) {
         console.warn('PayHere Signature Mismatch');
         return res.status(400).send('Invalid Signature');
      }

      if (String(status_code) === '2') {
         const order = await findOrderAny(order_id);
         if (!order) return res.status(404).send('Order not found');
         const paid = Number(payhere_amount);
         if (!Number.isFinite(paid) || Math.abs(paid - Number(order.totalPrice || 0)) > 1 || String(payhere_currency || 'LKR').toUpperCase() !== 'LKR') {
            console.error(`[PAYHERE] Amount mismatch on ${order_id}: paid ${payhere_amount} ${payhere_currency}, expected ${order.totalPrice} LKR`);
            if (!isDevStore() && order.timeline) {
               order.timeline.unshift({
                  message: `PayHere reported LKR ${payhere_amount} ${payhere_currency || ''} but the order total is LKR ${order.totalPrice}. Not marked paid. Check PayHere before shipping.`,
                  author: 'Payment Gateway',
                  type: 'payment'
               });
               await order.save().catch(() => {});
            }
            return res.status(200).send('Amount mismatch recorded');
         }
         await finalizeOrder(order_id, payment_id, 'PayHere');
      }
      res.status(200).send('OK');
   } catch (err) {
      console.error('PayHere Notify Error:', err);
      res.status(500).send('Internal Server Error');
   }
};

// @desc    Koko Pay Webhook Handler (Response URL)
// @route   POST /api/payments/koko/notify
// @access  Public (Signature Verified)
exports.kokoNotify = async (req, res) => {
   try {
      const { orderId, trnId, status, signature } = req.body;
      if (!orderId || !signature) {
         return res.status(400).send('Missing parameters');
      }

      const dataString = `${orderId}${trnId}${status}`;
      const publicKey = normalizePemKey(process.env.KOKO_PUBLIC_KEY);
      if (!publicKey) {
         return res.status(500).send('Koko public key missing from environment');
      }

      const verifier = crypto.createVerify('SHA256');
      verifier.update(dataString);
      const isVerified = verifier.verify(
         { key: publicKey, padding: crypto.constants.RSA_PKCS1_PADDING },
         signature,
         'base64'
      );

      if (!isVerified) {
         return res.status(400).send('Invalid Signature');
      }

      if (status === 'SUCCESS') {
         await finalizeOrder(orderId, trnId, 'Koko');
      }
      res.status(200).send('OK');
   } catch (err) {
      console.error('Koko Notify Error:', err);
      res.status(500).send('Internal Server Error');
   }
};

// @desc    Non-production Sandbox Simulation Confirmation (when keys aren't configured locally)
// @route   POST /api/payments/dev-complete
// @access  Public (Disabled in Production)
exports.completeSandboxPayment = async (req, res) => {
   if (process.env.NODE_ENV === 'production') {
      return res.status(403).json({ success: false, message: 'Sandbox payment simulation is disabled in production.' });
   }
   try {
      const { orderId, provider = 'PayHere' } = req.body || {};
      if (!orderId) return res.status(400).json({ success: false, message: 'Order ID is required' });
      const result = await finalizeOrder(orderId, `SANDBOX-${Date.now().toString().slice(-6)}`, provider);
      if (!result.success) return res.status(404).json({ success: false, message: result.message });
      res.status(200).json({ success: true, data: result.data });
   } catch (err) {
      res.status(500).json({ success: false, message: err.message });
   }
};

// @desc    Safe Payment Return Status Lookup
// @route   GET /api/payments/status/:orderId
// @access  Public
exports.getPaymentOrderStatus = async (req, res) => {
   try {
      const order = await findOrderAny(req.params.orderId);
      if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
      res.status(200).json({
         success: true,
         data: {
            _id: order._id,
            orderNumber: order.orderNumber || `#LS-${String(order._id).slice(-6).toUpperCase()}`,
            isPaid: Boolean(order.isPaid),
            status: order.status,
            paymentMethod: order.paymentMethod,
            totalPrice: order.totalPrice
         }
      });
   } catch (err) {
      res.status(500).json({ success: false, message: err.message });
   }
};

exports.createCheckoutSession = async (req, res) => res.status(410).json({ success: false, message: 'Deprecated' });
exports.stripeWebhook = async (req, res) => res.status(410).json({ success: false, message: 'Deprecated' });
