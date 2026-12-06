const Order = require('../models/Order');
const Product = require('../models/Product');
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

      const order = await Order.findById(orderId);
      if (!order) {
         console.error(`[CRITICAL] Finalization failed: Order ${orderId} not found.`);
         return { success: false, message: 'Order not found' };
      }

      if (order.isPaid) {
         console.log(`[FINALIZE] Order ${orderId} is already marked as paid. Skipping.`);
         return { success: true, message: 'Already paid', data: order };
      }

      order.isPaid = true;
      order.financialStatus = 'paid';
      order.paidAt = Date.now();
      order.status = 'paid';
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

      for (const item of order.orderItems) {
         if (!item.product) continue;
         const product = await Product.findById(item.product);
         if (product && product.variants && product.variants.length > 0) {
            const variantIndex = product.variants.findIndex((v) => v.size === item.size);
            if (variantIndex !== -1) {
               product.variants[variantIndex].stock = Math.max(0, product.variants[variantIndex].stock - (item.qty || 1));
               product.stock = product.variants.reduce((s, v) => s + Number(v.stock || 0), 0);
               await product.save();
            }
         }
      }

      const saved = await order.save();
      console.log(`[FINALIZE] Order ${orderId} finalized via ${provider}.`);

      const adminEmail = process.env.ADMIN_EMAIL || 'luzzioclothing.com@gmail.com';
      setImmediate(() => {
         sendEmail({
            email: order.email,
            subject: `Order Confirmation #${order._id.toString().slice(-6).toUpperCase()}`,
            html: paymentSuccessTemplate(order, false)
         }).catch((e) => console.error('[FINALIZE EMAIL FAILURE] Client Notify:', e.message));

         sendEmail({
            email: adminEmail,
            subject: `New Paid Order #${order._id.toString().slice(-6).toUpperCase()}`,
            html: paymentSuccessTemplate(order, true)
         }).catch((e) => console.error('[FINALIZE EMAIL FAILURE] Admin Alert:', e.message));
      });

      return { success: true, data: saved };
   } catch (err) {
      console.error(`[FINALIZE ERROR] Order ${orderId}:`, err.message);
      return { success: false, message: err.message };
   }
};
