const Order = require('../models/Order');
const { deductStockOnce } = require('./orderStock');
const Discount = require('../models/Discount');
const { isDevStore } = require('../config/database');
const devStore = require('../devStore');
const sendEmail = require('./sendEmail');
const { paymentSuccessTemplate } = require('./emailTemplates');

/**
 * Finalizes an order after verified online payment (PayHere / Koko / Simulation).
 * Deducts stock, marks order paid, and dispatches confirmation emails.
 */
exports.finalizeOrder = async (orderId, paymentId, provider) => {
   try {
      if (isDevStore()) {
         const order = devStore.findDevOrder(orderId);
         if (!order) return { success: false, message: 'Order not found' };
         if (order.isPaid) return { success: true, message: 'Already paid', data: order };
         const updated = devStore.markOrderPaid(orderId, provider || order.paymentMethod);
         updated.paymentResult = { id: paymentId, status: 'succeeded', provider };
         return { success: true, data: updated };
      }

      // Atomically claim the unpaid -> paid transition so duplicate gateway callbacks can't double-process.
      const order = await Order.findOneAndUpdate(
         // Also skip orders that were already paid once (a refund marks them unpaid again)
         { _id: orderId, isPaid: { $ne: true }, 'paymentResult.status': { $ne: 'succeeded' }, refundedAmount: { $not: { $gt: 0 } } },
         { $set: { isPaid: true } },
         { new: true }
      ).catch(() => null);
      if (!order) {
         const existing = await Order.findById(orderId).catch(() => null);
         if (!existing) {
            console.error(`[CRITICAL] Finalization failed: Order ${orderId} not found.`);
            return { success: false, message: 'Order not found' };
         }
         console.log(`[FINALIZE] Order ${orderId} was already paid (or refunded). Skipping.`);
         return { success: true, message: 'Already paid', data: existing };
      }

      const wasCancelled = ['cancelled', 'returned'].includes(order.status);
      order.isPaid = true;
      order.financialStatus = 'paid';
      order.paidAt = Date.now();
      if (['draft', 'pending', 'cancelled'].includes(order.status)) order.status = 'paid';
      if (wasCancelled) {
         order.timeline = order.timeline || [];
         order.timeline.unshift({
            message: 'Payment arrived after this order was cancelled, so it has been reopened as paid. Ship it, or refund the customer in PayHere.',
            author: 'System',
            type: 'note'
         });
         order.tags = Array.from(new Set([...(order.tags || []), 'paid-after-cancel']));
      }
      order.paymentResult = {
         id: paymentId,
         status: 'succeeded',
         provider
      };
      order.timeline = order.timeline || [];
      order.timeline.unshift({
         message: `Payment verified via ${provider} (Txn: ${paymentId || 'OK'})`,
         author: 'Payment Gateway',
         type: 'payment'
      });

      try {
         await deductStockOnce(order);
      } catch (stockErr) {
         console.error(`[FINALIZE] Stock update failed for ${orderId}:`, stockErr.message);
      }

      if (order.discountCode) {
         Discount.updateOne({ code: order.discountCode }, { $inc: { usageCount: 1 } })
            .catch((e) => console.error('[FINALIZE] Discount usage count failed:', e.message));
      }

      const saved = await order.save();
      console.log(`[FINALIZE] Order ${orderId} finalized via ${provider}.`);

      const adminEmail = sendEmail.STORE_INBOX;
      setImmediate(() => {
         sendEmail({
            email: order.email,
            subject: `Order Confirmed ${order.orderNumber}`,
            html: paymentSuccessTemplate(order, false)
         }).catch((e) => console.error('[FINALIZE EMAIL FAILURE] Client Notify:', e.message));

         sendEmail({
            email: adminEmail,
            subject: `New Paid Order ${order.orderNumber}${(order.tags || []).includes('stock-short') ? ' (STOCK SHORT)' : ''}`,
            html: paymentSuccessTemplate(order, true)
         }).catch((e) => console.error('[FINALIZE EMAIL FAILURE] Admin Alert:', e.message));
      });

      return { success: true, data: saved };
   } catch (err) {
      console.error(`[FINALIZE ERROR] Order ${orderId}:`, err.message);
      return { success: false, message: err.message };
   }
};
