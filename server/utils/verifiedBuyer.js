const Order = require('../models/Order');
const devStore = require('../devStore');
const { isDevStore } = require('../config/database');

const received = (order) =>
   !['draft', 'cancelled'].includes(order.status) &&
   (order.isPaid || order.isDelivered || ['delivered', 'completed'].includes(order.status));

/** True only when this account or email has a paid or delivered order containing this piece */
async function hasBought({ productId, userId, email }) {
   const mail = String(email || '').trim().toLowerCase();
   if (isDevStore()) {
      return devStore.getOrders({}).some((order) =>
         received(order) &&
         (String(order.email || '').toLowerCase() === mail || (userId && String(order.user?._id || order.user) === String(userId))) &&
         (order.orderItems || []).some((item) => String(item.product?._id || item.product) === String(productId))
      );
   }
   const orders = await Order.find({
      'orderItems.product': productId,
      $or: [{ email: mail }, ...(userId ? [{ user: userId }] : [])]
   }).collation({ locale: 'en', strength: 2 }).select('status isPaid isDelivered').lean();
   return orders.some(received);
}

module.exports = { hasBought };
