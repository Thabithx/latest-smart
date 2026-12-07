const Product = require('../models/Product');
const { isDevStore } = require('../config/database');
const devStore = require('../devStore');
const { isStaffRole } = require('../middleware/rbac');
const { collectCodesFromList, prepareProductPayload } = require('../utils/productCodes');

async function getUsedCodes(excludeId = null) {
   const docs = await Product.find(
      excludeId ? { _id: { $ne: excludeId } } : {},
      'sku barcode variants.sku variants.barcode'
   ).lean();
   return collectCodesFromList(docs, { excludeId });
}

// Performance: In-memory cache for high-traffic read operations
const cache = {
   products: null,
   lastFetch: 0,
   ttl: 5 * 60 * 1000 // 5 minutes
};

const clearCache = () => {
   cache.products = null;
   cache.lastFetch = 0;
};

// @desc    Get all products
// @route   GET /api/products
// @access  Public
exports.getProducts = async (req, res) => {
   try {
      if (isDevStore()) {
         const devQuery = { ...req.query };
         if (!devQuery.status) devQuery.status = 'active';
         const data = devStore.getProducts(devQuery);
         return res.status(200).json({
            success: true,
            count: data.length,
            data,
            source: 'dev-store',
         });
      }

      // 1. Optimized Fast-Path for global fetching (Home/ProductList defaults)
      const isSimpleFetch = Object.keys(req.query).length === 0 || (req.query.limit === '1000' && Object.keys(req.query).length === 1);

      if (isSimpleFetch) {
         res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
      }

      if (isSimpleFetch && cache.products && (Date.now() - cache.lastFetch < cache.ttl)) {
         return res.status(200).json({
            success: true,
            count: cache.products.length,
            data: cache.products,
            source: 'cache'
         });
      }

      let query;

      // Copy req.query
      const reqQuery = { ...req.query };

      // Fields to exclude
      const removeFields = ['select', 'sort', 'page', 'limit', 'status'];

      // Loop over removeFields and delete them from reqQuery
      removeFields.forEach(param => delete reqQuery[param]);

      // Create query string
      let queryStr = JSON.stringify(reqQuery);

      // Create operators ($gt, $gte, etc)
      queryStr = queryStr.replace(/\b(gt|gte|lt|lte|in)\b/g, match => `$${match}`);
      const filterObj = JSON.parse(queryStr);

      // Hide draft/archived products on public storefront unless status=all or status specified
      if (req.query.status && req.query.status !== 'all') {
         filterObj.status = req.query.status;
      } else if (req.query.status !== 'all') {
         filterObj.status = { $nin: ['draft', 'archived'] };
      }

      // Finding resource
      query = Product.find(filterObj).populate('categories').populate('category');

      // Select Fields
      if (req.query.select) {
         const fields = req.query.select.split(',').join(' ');
         query = query.select(fields);
      }

      // Sort
      if (req.query.sort) {
         const sortBy = req.query.sort.split(',').join(' ');
         query = query.sort(sortBy);
      } else {
         query = query.sort('-createdAt');
      }

      // Pagination
      const page = parseInt(req.query.page, 10) || 1;
      const limit = parseInt(req.query.limit, 10) || 100;
      const startIndex = (page - 1) * limit;

      query = query.skip(startIndex).limit(limit);

      // Executing query with lean() for faster serialization & lower memory
      const products = await query.lean();

      // Update cache if it was a simple fetch
      if (isSimpleFetch) {
         cache.products = products;
         cache.lastFetch = Date.now();
      }

      res.status(200).json({
         success: true,
         count: products.length,
         data: products,
         source: 'database'
      });
   } catch (err) {
      res.status(500).json({ success: false, message: err.message });
   }
};

// @desc    Get single product
// @route   GET /api/products/:id
// @access  Public
exports.getProduct = async (req, res) => {
   try {
      res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
      if (isDevStore()) {
         const product = devStore.getProduct(req.params.id);
         if (!product) {
            return res.status(404).json({ success: false, message: 'Product not found' });
         }
         return res.status(200).json({ success: true, data: product });
      }

      const product = await Product.findById(req.params.id).populate('categories').populate('category').lean();

      if (!product) {
         return res.status(404).json({ success: false, message: 'Product not found' });
      }

      res.status(200).json({
         success: true,
         data: product
      });
   } catch (err) {
      res.status(500).json({ success: false, message: err.message });
   }
};

// @desc    Create new product
// @route   POST /api/products
// @access  Private/Admin
exports.createProduct = async (req, res) => {
   try {
      if (isDevStore()) {
         const data = devStore.createProduct(req.body);
         return res.status(201).json({ success: true, data });
      }
      const { usedSkus, usedBarcodes } = await getUsedCodes();
      const payload = prepareProductPayload(req.body, { usedSkus, usedBarcodes, isCreate: true });
      const product = await Product.create(payload);
      clearCache();

      res.status(201).json({
         success: true,
         data: product
      });
   } catch (err) {
      res.status(400).json({ success: false, message: err.message });
   }
};

// @desc    Update product
// @route   PUT /api/products/:id
// @access  Private/Admin
exports.updateProduct = async (req, res) => {
   try {
      if (isDevStore()) {
         const updated = devStore.updateProduct(req.params.id, req.body);
         if (!updated) return res.status(404).json({ success: false, message: 'Product not found' });
         return res.status(200).json({ success: true, data: updated });
      }

      let product = await Product.findById(req.params.id);

      if (!product) {
         return res.status(404).json({ success: false, message: 'Product not found' });
      }

      const { usedSkus, usedBarcodes } = await getUsedCodes(req.params.id);
      const payload = prepareProductPayload(req.body, {
         usedSkus,
         usedBarcodes,
         isCreate: false,
         fallbackSku: product.sku || ''
      });
      if (Array.isArray(payload.variants) && payload.variants.length > 0) {
         payload.stock = payload.variants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0);
      }

      product = await Product.findByIdAndUpdate(req.params.id, payload, {
         new: true,
         runValidators: true
      });

      clearCache();

      res.status(200).json({
         success: true,
         data: product
      });
   } catch (err) {
      res.status(400).json({ success: false, message: err.message });
   }
};

// @desc    Quick adjust product or variant inventory (Shopify Inventory inline editor)
// @route   PATCH /api/products/:id/inventory
// @access  Private/Admin
exports.adjustInventory = async (req, res) => {
   try {
      if (isDevStore()) {
         const updated = devStore.adjustInventory(req.params.id, req.body);
         if (!updated) return res.status(404).json({ success: false, message: 'Product not found' });
         return res.status(200).json({ success: true, data: updated });
      }

      const product = await Product.findById(req.params.id);
      if (!product) return res.status(404).json({ success: false, message: 'Product not found' });

      if (Array.isArray(req.body.variants)) {
         product.variants = req.body.variants;
         product.stock = product.variants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0);
      } else if (typeof req.body.stock === 'number') {
         product.stock = Math.max(0, req.body.stock);
      }

      await product.save();
      clearCache();

      res.status(200).json({ success: true, data: product });
   } catch (err) {
      res.status(400).json({ success: false, message: err.message });
   }
};

// @desc    Bulk update or delete products (Shopify Bulk Actions)
// @route   PATCH /api/products/bulk
// @access  Private/Admin
exports.bulkUpdateProducts = async (req, res) => {
   try {
      const { ids = [], action, status } = req.body;
      if (!Array.isArray(ids) || ids.length === 0) {
         return res.status(400).json({ success: false, message: 'No product IDs selected' });
      }

      if (isDevStore()) {
         const result = devStore.bulkUpdateProducts({ ids, action, status });
         return res.status(200).json({ success: true, ...result });
      }

      if (action === 'delete') {
         const resDel = await Product.deleteMany({ _id: { $in: ids } });
         clearCache();
         return res.status(200).json({ success: true, modifiedCount: resDel.deletedCount });
      }

      if (action === 'status' && ['active', 'draft', 'archived'].includes(status)) {
         const resUpd = await Product.updateMany({ _id: { $in: ids } }, { $set: { status } });
         clearCache();
         return res.status(200).json({ success: true, modifiedCount: resUpd.modifiedCount });
      }

      res.status(400).json({ success: false, message: 'Invalid bulk action' });
   } catch (err) {
      res.status(400).json({ success: false, message: err.message });
   }
};

// @desc    Spreadsheet inline bulk update (Shopify Bulk Editor)
// @route   PATCH /api/products/bulk-edit
// @access  Private/Admin
exports.bulkSpreadsheetUpdate = async (req, res) => {
   try {
      const { rows = [] } = req.body;
      if (!Array.isArray(rows) || rows.length === 0) {
         return res.status(400).json({ success: false, message: 'No rows submitted' });
      }
      if (isDevStore()) {
         const updated = devStore.bulkSpreadsheetUpdate(rows);
         return res.status(200).json({ success: true, modifiedCount: updated.length, data: updated });
      }
      const updated = [];
      for (const row of rows) {
         const patch = {};
         if (row.price !== undefined) patch.price = Number(row.price);
         if (row.compareAtPrice !== undefined) patch.compareAtPrice = Number(row.compareAtPrice);
         if (row.cost !== undefined) patch.cost = Number(row.cost);
         if (row.stock !== undefined) patch.stock = Math.max(0, Number(row.stock));
         if (row.status) patch.status = row.status;
         if (row.sku !== undefined) patch.sku = row.sku;
         if (row.vendor !== undefined) patch.vendor = row.vendor;
         const doc = await Product.findByIdAndUpdate(row._id, patch, { new: true });
         if (doc) updated.push(doc);
      }
      clearCache();
      res.status(200).json({ success: true, modifiedCount: updated.length, data: updated });
   } catch (err) {
      res.status(400).json({ success: false, message: err.message });
   }
};

// @desc    Import products from parsed CSV rows
// @route   POST /api/products/import
// @access  Private/Admin
exports.importProducts = async (req, res) => {
   try {
      const { products: items = [] } = req.body;
      if (!Array.isArray(items) || items.length === 0) {
         return res.status(400).json({ success: false, message: 'No product rows found' });
      }
      if (isDevStore()) {
         const created = devStore.importProducts(items);
         return res.status(201).json({ success: true, importedCount: created.length, data: created });
      }
      const { usedSkus, usedBarcodes } = await getUsedCodes();
      const created = [];
      for (const item of items) {
         const prepared = prepareProductPayload({
            name: item.name || item.Title || 'Imported Piece',
            description: item.description || item.Description || 'Latest Smart apparel release',
            price: Number(item.price || item.Price || 4500),
            compareAtPrice: Number(item.compareAtPrice || 0),
            cost: Number(item.cost || item.Cost || 2200),
            sku: item.sku || item.SKU || '',
            barcode: item.barcode || item.Barcode || '',
            vendor: item.vendor || item.Vendor || 'Latest Smart',
            productType: item.productType || item.Type || 'Apparel',
            status: ['active', 'draft', 'archived'].includes(item.status) ? item.status : 'draft',
            stock: Math.max(0, Number(item.stock || 10)),
            images: item.image ? [item.image] : ['/images/products/tee-black.jpg']
         }, { usedSkus, usedBarcodes, isCreate: true });
         const doc = await Product.create(prepared);
         created.push(doc);
      }
      clearCache();
      res.status(201).json({ success: true, importedCount: created.length, data: created });
   } catch (err) {
      res.status(400).json({ success: false, message: err.message });
   }
};

// @desc    Delete product
// @route   DELETE /api/products/:id
// @access  Private/Admin
exports.deleteProduct = async (req, res) => {
   try {
      if (isDevStore()) {
         const ok = devStore.deleteProduct(req.params.id);
         if (!ok) return res.status(404).json({ success: false, message: 'Product not found' });
         return res.status(200).json({ success: true, data: {} });
      }

      const product = await Product.findById(req.params.id);

      if (!product) {
         return res.status(404).json({ success: false, message: 'Product not found' });
      }

      await product.deleteOne();
      clearCache();

      res.status(200).json({
         success: true,
         data: {}
      });
   } catch (err) {
      res.status(500).json({ success: false, message: err.message });
   }
};

// @desc    Create new review
// @route   POST /api/products/:id/reviews
// @access  Public
exports.createProductReview = async (req, res) => {
   try {
      const { rating, comment, name, email, images } = req.body;

      if (isDevStore()) {
         const review = devStore.addProductReview(req.params.id, {
            rating,
            comment,
            name,
            email,
            images,
            isVerified: req.user ? isStaffRole(req.user.role) : false
         });
         if (!review) {
            return res.status(404).json({ success: false, message: 'Product not found' });
         }
         return res.status(201).json({ success: true, message: 'Review added', data: review });
      }

      const product = await Product.findById(req.params.id);

      if (!product) {
         return res.status(404).json({ success: false, message: 'Product not found' });
      }

      const review = {
         name,
         email,
         rating: Number(rating),
         comment,
         images: images || [],
         user: req.user ? req.user._id : null,
         isVerified: req.user ? isStaffRole(req.user.role) : false,
         createdAt: new Date()
      };

      product.reviews.push(review);

      // Recalculate Average Rating
      product.numReviews = product.reviews.length;
      product.rating =
         product.reviews.reduce((acc, item) => item.rating + acc, 0) /
         product.reviews.length;

      await product.save();
      clearCache();

      res.status(201).json({ success: true, message: 'Review added', data: review });
   } catch (err) {
      res.status(400).json({ success: false, message: err.message });
   }
};
// @desc    Delete product review
// @route   DELETE /api/products/:id/reviews/:reviewId
// @access  Private/Admin
exports.deleteProductReview = async (req, res) => {
   try {
      if (isDevStore()) {
         const result = devStore.deleteProductReview(req.params.id, req.params.reviewId);
         if (result === null) return res.status(404).json({ success: false, message: 'Product not found' });
         if (result === false) return res.status(404).json({ success: false, message: 'Review not found' });
         return res.status(200).json({ success: true, message: 'Review deleted', data: result });
      }
      const product = await Product.findById(req.params.id);

      if (!product) {
         return res.status(404).json({ success: false, message: 'Product not found' });
      }

      // Check if review exists
      const reviewIndex = product.reviews.findIndex(
         r => r._id.toString() === req.params.reviewId
      );

      if (reviewIndex === -1) {
         return res.status(404).json({ success: false, message: 'Review not found' });
      }

      // Remove review
      product.reviews.splice(reviewIndex, 1);

      // Recalculate Average Rating
      product.numReviews = product.reviews.length;
      if (product.numReviews > 0) {
         product.rating =
            product.reviews.reduce((acc, item) => item.rating + acc, 0) /
            product.reviews.length;
      } else {
         product.rating = 0;
      }

      await product.save();
      clearCache();

      res.status(200).json({ success: true, message: 'Review deleted', data: product.reviews });
   } catch (err) {
      res.status(400).json({ success: false, message: err.message });
   }
};
