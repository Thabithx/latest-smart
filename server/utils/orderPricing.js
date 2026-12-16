const Product = require('../models/Product');
const Discount = require('../models/Discount');
const enterpriseStore = require('../services/enterpriseStore');
const { evaluateDiscountEligibility } = require('../controllers/discountController');

const DEFAULT_FREE_SHIPPING_FROM = 10000;
const DEFAULT_SHIPPING_RATE = 390;

function priceError(message, statusCode = 400) {
   const err = new Error(message);
   err.statusCode = statusCode;
   return err;
}

/** Same rule matching the checkout page uses, so both sides agree on shipping. */
async function resolveShipping(city, subtotal) {
   let rules = [];
   try {
      rules = (await enterpriseStore.listCollection('shippingRules')).filter((r) => r.active !== false);
   } catch {
      rules = [];
   }
   const cityKey = String(city || '').toLowerCase();
   const matched = rules.find((r) => cityKey && String(r.zone || '').toLowerCase().includes(cityKey)) || rules[0];
   const freeLimit = matched?.freeThreshold > 0 ? Number(matched.freeThreshold) : DEFAULT_FREE_SHIPPING_FROM;
   const baseRate = matched?.rate > 0 ? Number(matched.rate) : DEFAULT_SHIPPING_RATE;
   return subtotal >= freeLimit ? 0 : baseRate;
}

/**
 * Rebuilds an online order's lines and totals from the database so the amount charged
 * can never be lowered by editing the request in the browser.
 */
async function priceOnlineOrder({ orderItems = [], discountCode = '', city = '' }) {
   if (!Array.isArray(orderItems) || orderItems.length === 0) throw priceError('No order items');

   const lines = [];
   for (const raw of orderItems) {
      const qty = Math.floor(Number(raw.qty || 0));
      if (!raw.product || qty < 1) throw priceError('Your cart has an invalid item. Please refresh and try again.');
      const product = await Product.findById(raw.product).catch(() => null);
      if (!product || product.status === 'draft' || product.status === 'archived') {
         throw priceError(`${raw.name || 'An item'} is no longer available. Please remove it from your cart.`);
      }
      if (product.inStoreOnly) {
         throw priceError(`${product.name} is available in our shop only. Please remove it from your cart to order online.`);
      }
      const unitPrice = Number(product.salePrice) > 0 ? Number(product.salePrice) : Number(product.price || 0);
      lines.push({
         name: product.name,
         qty,
         image: raw.image || product.images?.[0] || '',
         price: unitPrice,
         product: product._id,
         size: raw.size,
         color: raw.color,
         _categories: product.categories || (product.category ? [product.category] : [])
      });
   }

   // Refuse lines that ask for more than is on the shelf (sizes of the same product are counted together)
   const wanted = new Map();
   for (const l of lines) {
      const key = `${l.product}::${l.size || ''}`;
      wanted.set(key, (wanted.get(key) || 0) + l.qty);
   }
   for (const l of lines) {
      const product = await Product.findById(l.product).lean();
      if (!product || product.trackQuantity === false || product.continueSellingOutOfStock) continue;
      const hasVariants = Array.isArray(product.variants) && product.variants.length > 0;
      let available;
      if (hasVariants) {
         const variant = product.variants.find((v) => v.size === l.size);
         if (!variant) throw priceError(`${product.name}: size ${l.size || '(none)'} is not available. Please choose another size.`);
         available = Number(variant.stock || 0);
      } else {
         available = Number(product.stock || 0);
      }
      const qty = wanted.get(`${l.product}::${l.size || ''}`);
      if (available <= 0) throw priceError(`${product.name}${l.size ? ` (${l.size})` : ''} is sold out. Please remove it from your bag.`, 409);
      if (qty > available) throw priceError(`Only ${available} left of ${product.name}${l.size ? ` (${l.size})` : ''}. Please lower the quantity in your bag.`, 409);
   }

   const itemsPrice = lines.reduce((s, l) => s + l.price * l.qty, 0);

   let discountAmount = 0;
   let freeShipping = false;
   let appliedCode = '';
   const code = String(discountCode || '').trim().toUpperCase();
   if (code) {
      const discount = await Discount.findOne({ code, status: 'active' });
      const result = evaluateDiscountEligibility(
         discount,
         itemsPrice,
         lines.map((l) => ({ product: String(l.product), categories: l._categories, price: l.price, qty: l.qty }))
      );
      if (!result.valid) throw priceError(`Discount ${code}: ${result.message}`);
      discountAmount = Math.min(itemsPrice, Number(result.discountAmount || 0));
      freeShipping = Boolean(result.freeShipping);
      appliedCode = code;
   }

   const shippingPrice = freeShipping ? 0 : await resolveShipping(city, itemsPrice);
   const totalPrice = Math.max(0, itemsPrice - discountAmount + shippingPrice);

   return {
      orderItems: lines.map(({ _categories, ...l }) => l),
      itemsPrice,
      discountCode: appliedCode,
      discountAmount,
      shippingPrice,
      totalPrice
   };
}

module.exports = { priceOnlineOrder, resolveShipping };
