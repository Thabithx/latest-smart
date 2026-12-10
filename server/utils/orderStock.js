const Product = require('../models/Product');
const Order = require('../models/Order');

/** Applies a signed quantity change to the product (and size variant) behind each order line. */
async function adjustStock(orderItems = [], direction = -1) {
   for (const item of orderItems) {
      if (!item.product) continue;
      const product = await Product.findById(item.product).catch(() => null);
      if (!product) continue;
      const delta = direction * Math.max(1, Number(item.qty || 1));
      if (product.variants && product.variants.length > 0) {
         const idx = product.variants.findIndex((v) => v.size === item.size);
         if (idx !== -1) {
            product.variants[idx].stock = Math.max(0, Number(product.variants[idx].stock || 0) + delta);
         }
         product.stock = product.variants.reduce((s, v) => s + Number(v.stock || 0), 0);
      } else {
         product.stock = Math.max(0, Number(product.stock || 0) + delta);
      }
      await product.save();
   }
}

/** Takes stock for an order once. Caller saves the order. */
async function deductStockOnce(order) {
   if (!order || order.stockDeducted) return false;
   await adjustStock(order.orderItems, -1);
   order.stockDeducted = true;
   return true;
}

/** Gives stock back for an order at most once. Caller saves the order. */
async function restockOnce(order) {
   if (!order || !order.stockDeducted) return false;
   await adjustStock(order.orderItems, 1);
   order.stockDeducted = false;
   return true;
}

/**
 * One-time database upkeep run on startup:
 * - drops the old TTL index that silently deleted orders after 60 days
 * - marks already-paid orders as having had their stock taken, so cancels/refunds restock correctly
 */
async function runOrderMaintenance() {
   try {
      const indexes = await Order.collection.indexes();
      for (const idx of indexes) {
         if (idx.expireAfterSeconds !== undefined) {
            await Order.collection.dropIndex(idx.name);
            console.log(`[orders] Removed auto-delete index ${idx.name}; orders are now kept permanently.`);
         }
      }
   } catch (err) {
      console.warn('[orders] Index check failed:', err.message);
   }
   try {
      const res = await Order.updateMany(
         {
            stockDeducted: { $exists: false },
            'paymentResult.status': 'succeeded',
            fulfillmentStatus: { $ne: 'restocked' }
         },
         { $set: { stockDeducted: true } }
      );
      if (res.modifiedCount) console.log(`[orders] Marked ${res.modifiedCount} paid orders as stock-deducted.`);
   } catch (err) {
      console.warn('[orders] Stock flag backfill failed:', err.message);
   }
}

module.exports = { adjustStock, deductStockOnce, restockOnce, runOrderMaintenance };
