const Product = require('../models/Product');
const Order = require('../models/Order');

/**
 * Applies a signed quantity change to the product (and size variant) behind each order line.
 * Uses atomic $inc so two orders paid at the same moment can't overwrite each other's stock.
 * Returns the lines that asked for more than was on the shelf (only when taking stock).
 */
async function adjustStock(orderItems = [], direction = -1) {
   const shortages = [];
   for (const item of orderItems) {
      if (!item.product) continue;
      const product = await Product.findById(item.product).lean().catch(() => null);
      if (!product) continue;
      const qty = Math.max(1, Number(item.qty || 1));
      const delta = direction * qty;
      const hasVariants = Array.isArray(product.variants) && product.variants.length > 0;

      if (hasVariants) {
         const variant = product.variants.find((v) => v.size === item.size);
         if (!variant) continue;
         if (direction < 0 && !product.continueSellingOutOfStock && Number(variant.stock || 0) < qty) {
            shortages.push({ name: product.name, size: item.size, wanted: qty, available: Math.max(0, Number(variant.stock || 0)) });
         }
         await Product.updateOne(
            { _id: product._id, 'variants.size': item.size },
            { $inc: { 'variants.$.stock': delta, stock: delta } }
         );
         // Never leave a size below zero, then keep the total in step with the sizes
         const after = await Product.findById(product._id).select('variants stock').lean();
         if (after && after.variants.some((v) => Number(v.stock) < 0)) {
            const variants = after.variants.map((v) => ({ ...v, stock: Math.max(0, Number(v.stock || 0)) }));
            await Product.updateOne(
               { _id: product._id },
               { $set: { variants, stock: variants.reduce((sum, v) => sum + v.stock, 0) } }
            );
         }
      } else {
         if (direction < 0 && !product.continueSellingOutOfStock && Number(product.stock || 0) < qty) {
            shortages.push({ name: product.name, size: item.size, wanted: qty, available: Math.max(0, Number(product.stock || 0)) });
         }
         await Product.updateOne({ _id: product._id }, { $inc: { stock: delta } });
         await Product.updateOne({ _id: product._id, stock: { $lt: 0 } }, { $set: { stock: 0 } });
      }
   }
   return shortages;
}

/** Takes stock for an order once. Caller saves the order. */
async function deductStockOnce(order) {
   if (!order || order.stockDeducted) return false;
   const shortages = await adjustStock(order.orderItems, -1);
   order.stockDeducted = true;
   if (shortages.length) {
      // Someone else bought the last pieces first: tell the team before they try to pack it
      const list = shortages.map((s) => `${s.name}${s.size ? ` (${s.size})` : ''}: ordered ${s.wanted}, only ${s.available} in stock`).join('; ');
      order.timeline = order.timeline || [];
      order.timeline.unshift({ message: `Stock short: ${list}. Contact the customer before packing.`, author: 'System', type: 'note' });
      order.tags = Array.from(new Set([...(order.tags || []), 'stock-short']));
   }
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
