const crypto = require('crypto');

function getBaseUrls() {
   const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '');
   const serverUrl = (process.env.SERVER_URL || 'http://localhost:5001').replace(/\/$/, '');
   return { clientUrl, serverUrl };
}

function normalizePhone(phone) {
   let digits = String(phone || '').replace(/\D/g, '');
   if (digits.length === 9) digits = `0${digits}`;
   return digits || '0720902629';
}

function normalizePemKey(rawKey) {
   const trimmed = String(rawKey || '').trim().replace(/^["']|["']$/g, '');
   if (!trimmed) return '';
   return trimmed.replace(/\\n/g, '\n');
}

/** PAYHERE_MODE=live|sandbox. Unset means live in production and sandbox everywhere else. */
function isPayHereSandbox() {
   const mode = String(process.env.PAYHERE_MODE || '').trim().toLowerCase();
   if (mode) return mode !== 'live';
   return process.env.NODE_ENV !== 'production';
}

/** Koko Pay stays off unless KOKO_ENABLED=true is set on the server. */
function isKokoEnabled() {
   return String(process.env.KOKO_ENABLED || '').trim().toLowerCase() === 'true';
}

function buildPayHereParams(order) {
   const merchantId = (process.env.PAYHERE_MERCHANT_ID || '').trim();
   const merchantSecret = (process.env.PAYHERE_SECRET || '').trim();
   const isSandbox = isPayHereSandbox();

   if (!merchantId || !merchantSecret) {
      return {
         configured: false,
         sandbox: isSandbox,
         simulationAvailable: process.env.NODE_ENV !== 'production',
         reason: 'PAYHERE_MERCHANT_ID and PAYHERE_SECRET are not configured on the server.'
      };
   }

   const { clientUrl, serverUrl } = getBaseUrls();
   const orderId = String(order._id);
   const amount = Number(order.totalPrice || 0).toFixed(2);
   const currency = 'LKR';

   const hashedSecret = crypto.createHash('md5').update(merchantSecret).digest('hex').toUpperCase();
   const hashSource = merchantId + orderId + amount + currency + hashedSecret;
   const hash = crypto.createHash('md5').update(hashSource).digest('hex').toUpperCase();

   return {
      configured: true,
      sandbox: isSandbox,
      checkoutUrl: isSandbox ? 'https://sandbox.payhere.lk/pay/checkout' : 'https://www.payhere.lk/pay/checkout',
      merchant_id: merchantId,
      return_url: `${clientUrl}/payment-success?orderId=${orderId}&method=payhere`,
      cancel_url: `${clientUrl}/cart`,
      notify_url: `${serverUrl}/api/payments/payhere/notify`,
      order_id: orderId,
      items: (order.orderItems || []).map((i) => `${i.name} x${i.qty}`).join(', ').substring(0, 120) || `Order ${order.orderNumber || orderId}`,
      amount,
      currency,
      hash,
      first_name: order.shippingAddress?.firstName || 'Valued',
      last_name: order.shippingAddress?.lastName || 'Customer',
      email: order.email || 'customer@latestsmartclothing.com',
      phone: normalizePhone(order.shippingAddress?.phone),
      address: order.shippingAddress?.address || 'Sri Lanka',
      city: order.shippingAddress?.city || 'Colombo',
      country: 'Sri Lanka'
   };
}

function buildKokoParams(order) {
   const mId = (process.env.KOKO_MERCHANT_ID || '').trim();
   const apiKey = (process.env.KOKO_API_KEY || '').trim();
   const privateKey = normalizePemKey(process.env.KOKO_PRIVATE_KEY);
   const kokoMode = process.env.KOKO_MODE === 'qa' ? 'qa' : 'live';

   if (!mId || !apiKey || !privateKey) {
      return {
         configured: false,
         mode: kokoMode,
         simulationAvailable: process.env.NODE_ENV !== 'production',
         reason: 'KOKO_MERCHANT_ID, KOKO_API_KEY, and KOKO_PRIVATE_KEY are not configured on the server.'
      };
   }

   try {
      const { clientUrl, serverUrl } = getBaseUrls();
      const orderId = String(order._id);
      const amount = Number(order.totalPrice || 0).toFixed(2);
      const currency = 'LKR';
      const pluginName = 'customapi';
      const pluginVersion = '1.0.1';
      const returnUrl = `${clientUrl}/payment-success?orderId=${orderId}&method=koko`;
      const cancelUrl = `${clientUrl}/cart`;
      const responseUrl = `${serverUrl}/api/payments/koko/notify`;
      const reference = `REF-${orderId.slice(-6).toUpperCase()}`;
      const firstName = order.shippingAddress?.firstName || 'Valued';
      const lastName = order.shippingAddress?.lastName || 'Customer';
      const email = order.email || 'customer@latestsmartclothing.com';
      const productName = (order.orderItems || []).map((item) => item.name).join(', ').substring(0, 100) || `Order ${reference}`;

      const dataString = mId + amount + currency + pluginName + pluginVersion +
         returnUrl + cancelUrl + orderId + reference +
         firstName + lastName + email + productName +
         apiKey + responseUrl;

      const sign = crypto.createSign('SHA256');
      sign.update(dataString);
      const signature = sign.sign(privateKey, 'base64');

      return {
         configured: true,
         mode: kokoMode,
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
         _mobileNumber: normalizePhone(order.shippingAddress?.phone),
         dataString,
         signature,
         kokoUrl: kokoMode === 'qa'
            ? 'https://qaapi.paykoko.com/api/merchants/orderCreate'
            : 'https://prodapi.paykoko.com/api/merchants/orderCreate'
      };
   } catch (err) {
      return {
         configured: false,
         mode: kokoMode,
         simulationAvailable: process.env.NODE_ENV !== 'production',
         reason: `Koko signing error: ${err.message}`
      };
   }
}

module.exports = {
   isPayHereSandbox,
   isKokoEnabled,
   buildPayHereParams,
   buildKokoParams,
   normalizePhone,
   normalizePemKey
};
