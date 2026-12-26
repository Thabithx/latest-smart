const Cart = require('../models/Cart');
const Product = require('../models/Product');
const { isDevStore } = require('../config/database');
const devStore = require('../devStore');
const { saleBlock } = require('../utils/saleState');

const devCarts = new Map();

const MAX_LINE_QTY = 99;

/** Whole number between 1 and 99, or null when the value is not a usable quantity. */
function cleanQty(value) {
   const n = Math.floor(Number(value));
   if (!Number.isFinite(n) || n < 1) return null;
   return Math.min(n, MAX_LINE_QTY);
}

/** Most of one product/size a bag may hold: the shelf stock, unless the product keeps selling when sold out. */
function stockLimit(product, size) {
   if (!product) return 0;
   if (product.continueSellingOutOfStock) return MAX_LINE_QTY;
   const variants = Array.isArray(product.variants) ? product.variants : [];
   if (variants.length) {
      const v = variants.find((x) => x.size === size);
      return v ? Math.max(0, Math.min(MAX_LINE_QTY, Number(v.stock) || 0)) : 0;
   }
   return Math.max(0, Math.min(MAX_LINE_QTY, Number(product.stock) || 0));
}

function soldOutMessage(product, size) {
   return `${product?.name || 'This item'}${size ? ` (size ${size})` : ''} is sold out.`;
}

function hydrateDevCart(userId) {
   const entry = devCarts.get(userId) || { _id: `dev-cart-${userId}`, user: userId, items: [] };
   const products = devStore.getProducts({ status: 'all' });
   return {
      ...entry,
      items: entry.items
         .map((it) => ({
            ...it,
            product: products.find((p) => p._id === it.productId) || it.productSnapshot || null
         }))
         .filter((it) => it.product)
   };
}

exports.getCart = async (req, res) => {
   try {
      if (isDevStore()) {
         return res.status(200).json({ success: true, data: hydrateDevCart(req.user.id) });
      }
      let cart = await Cart.findOne({ user: req.user.id }).populate('items.product');
      if (!cart) {
         cart = await Cart.create({ user: req.user.id, items: [] });
      }
      res.status(200).json({ success: true, data: cart });
   } catch (err) {
      res.status(500).json({ success: false, message: err.message });
   }
};

exports.addItemToCart = async (req, res) => {
   try {
      const { productId, quantity = 1, size, color } = req.body;
      const colorToSave = String(color || '');
      const qty = cleanQty(quantity);
      if (!productId || !qty) return res.status(400).json({ success: false, message: 'Invalid cart item' });

      if (isDevStore()) {
         const devProduct = devStore.getProducts({ status: 'all' }).find((p) => p._id === productId);
         const devBlocked = saleBlock(devProduct);
         if (devBlocked) return res.status(400).json({ success: false, message: devBlocked });
         const devLimit = stockLimit(devProduct, size);
         if (devLimit <= 0) return res.status(400).json({ success: false, message: soldOutMessage(devProduct, size) });
         const cur = devCarts.get(req.user.id) || { _id: `dev-cart-${req.user.id}`, user: req.user.id, items: [] };
         const idx = cur.items.findIndex((i) => i.productId === productId && i.size === size && i.color === colorToSave);
         if (idx > -1) cur.items[idx].quantity = Math.min(devLimit, cur.items[idx].quantity + qty);
         else cur.items.push({ productId, quantity: Math.min(devLimit, qty), size, color: colorToSave });
         devCarts.set(req.user.id, cur);
         return res.status(200).json({ success: true, data: hydrateDevCart(req.user.id) });
      }

      const product = await Product.findById(productId).lean();
      if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
      const blocked = saleBlock(product);
      if (blocked) return res.status(400).json({ success: false, message: blocked });
      const limit = stockLimit(product, size);
      if (limit <= 0) return res.status(400).json({ success: false, message: soldOutMessage(product, size) });

      let cart = await Cart.findOne({ user: req.user.id });
      if (!cart) cart = new Cart({ user: req.user.id, items: [] });

      const itemIndex = cart.items.findIndex(
         (item) => item.product.toString() === productId && item.size === size && (item.color || '') === colorToSave
      );

      if (itemIndex > -1) {
         cart.items[itemIndex].quantity = Math.min(limit, cart.items[itemIndex].quantity + qty);
      } else {
         cart.items.push({ product: productId, quantity: Math.min(limit, qty), size, color: colorToSave });
      }

      cart.updatedAt = Date.now();
      await cart.save();
      const updatedCart = await Cart.findById(cart._id).populate('items.product');
      res.status(200).json({ success: true, data: updatedCart });
   } catch (err) {
      res.status(500).json({ success: false, message: err.message });
   }
};

exports.updateCartItem = async (req, res) => {
   try {
      const { productId, size, color, quantity } = req.body;
      const colorToMatch = String(color || '');
      const qty = cleanQty(quantity);
      if (!qty) return res.status(400).json({ success: false, message: 'Quantity must be at least 1' });

      if (isDevStore()) {
         const cur = devCarts.get(req.user.id);
         if (!cur) return res.status(404).json({ success: false, message: 'Cart not found' });
         const idx = cur.items.findIndex((i) => i.productId === productId && i.size === size && i.color === colorToMatch);
         if (idx === -1) return res.status(404).json({ success: false, message: 'Item not found in cart' });
         const devProduct = devStore.getProducts({ status: 'all' }).find((p) => p._id === productId);
         const devBlocked = saleBlock(devProduct);
         if (devBlocked) return res.status(400).json({ success: false, message: devBlocked });
         const devLimit = stockLimit(devProduct, size);
         if (devLimit <= 0) return res.status(400).json({ success: false, message: soldOutMessage(devProduct, size) });
         cur.items[idx].quantity = Math.min(devLimit, qty);
         return res.status(200).json({ success: true, data: hydrateDevCart(req.user.id) });
      }

      const cart = await Cart.findOne({ user: req.user.id });
      if (!cart) return res.status(404).json({ success: false, message: 'Cart not found' });

      const itemIndex = cart.items.findIndex(
         (item) => item.product.toString() === productId && item.size === size && (item.color || '') === colorToMatch
      );
      if (itemIndex === -1) return res.status(404).json({ success: false, message: 'Item not found in cart' });

      const product = await Product.findById(productId).lean();
      const blocked = saleBlock(product);
      if (blocked) return res.status(400).json({ success: false, message: blocked });
      const limit = stockLimit(product, size);
      if (limit <= 0) return res.status(400).json({ success: false, message: soldOutMessage(product, size) });
      cart.items[itemIndex].quantity = Math.min(limit, qty);
      cart.updatedAt = Date.now();
      await cart.save();
      const updatedCart = await Cart.findById(cart._id).populate('items.product');
      res.status(200).json({ success: true, data: updatedCart });
   } catch (err) {
      res.status(500).json({ success: false, message: err.message });
   }
};

exports.removeItemFromCart = async (req, res) => {
   try {
      const { productId, size, color } = req.params;
      const colorToMatch = color === '_' ? '' : String(color || '');

      if (isDevStore()) {
         const cur = devCarts.get(req.user.id);
         if (!cur) return res.status(404).json({ success: false, message: 'Cart not found' });
         cur.items = cur.items.filter((i) => !(i.productId === productId && i.size === size && i.color === colorToMatch));
         return res.status(200).json({ success: true, data: hydrateDevCart(req.user.id) });
      }

      const cart = await Cart.findOne({ user: req.user.id });
      if (!cart) return res.status(404).json({ success: false, message: 'Cart not found' });

      cart.items = cart.items.filter(
         (item) => !(item.product.toString() === productId && item.size === size && (item.color || '') === colorToMatch)
      );
      cart.updatedAt = Date.now();
      await cart.save();
      const updatedCart = await Cart.findById(cart._id).populate('items.product');
      res.status(200).json({ success: true, data: updatedCart });
   } catch (err) {
      res.status(500).json({ success: false, message: err.message });
   }
};

exports.clearCart = async (req, res) => {
   try {
      if (isDevStore()) {
         devCarts.set(req.user.id, { _id: `dev-cart-${req.user.id}`, user: req.user.id, items: [] });
         return res.status(200).json({ success: true, data: hydrateDevCart(req.user.id) });
      }
      const updatedCart = await Cart.findOneAndUpdate({ user: req.user.id }, { items: [] }, { new: true }).populate('items.product');
      res.status(200).json({ success: true, data: updatedCart });
   } catch (err) {
      res.status(500).json({ success: false, message: err.message });
   }
};
