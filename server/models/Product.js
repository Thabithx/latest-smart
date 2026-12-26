const mongoose = require('mongoose');
const slugify = require('slugify');
require('./Launch'); // registered here because every product query loads it

const productSchema = new mongoose.Schema({
   name: {
      type: String,
      required: [true, 'Please add a name'],
      trim: true,
      maxlength: [100, 'Name can not be more than 100 characters']
   },
   slug: String,
   description: {
      type: String,
      required: [true, 'Please add a description'],
      maxlength: [1000, 'Description can not be more than 1000 characters']
   },
   price: {
      type: Number,
      // Shop-only products are never sold online, so they don't need a website price
      required: [function () { return !this.inStoreOnly; }, 'Please add a price']
   },
   salePrice: {
      type: Number,
      default: 0
   },
   compareAtPrice: {
      type: Number,
      default: 0
   },
   costPerItem: {
      type: Number,
      default: 0
   },
   status: {
      type: String,
      enum: ['active', 'draft', 'archived'],
      default: 'active'
   },
   // Shown on the site but sold only at the shop: no online checkout
   inStoreOnly: {
      type: Boolean,
      default: false
   },
   // Shown on the site but can't be bought, online or by asking for it at checkout
   notForSale: {
      type: Boolean,
      default: false
   },
   // The launch it belongs to: it can only be bought between that launch's dates
   launch: {
      type: mongoose.Schema.ObjectId,
      ref: 'Launch',
      default: null
   },
   // Position in the homepage Featured grid, set by the admin (1 = first, 0 = not ordered)
   featuredOrder: {
      type: Number,
      default: 0
   },
   vendor: {
      type: String,
      trim: true,
      default: 'Latest Smart'
   },
   productType: {
      type: String,
      trim: true,
      default: 'Apparel'
   },
   tags: {
      type: [String],
      default: []
   },
   sku: {
      type: String,
      trim: true,
      default: ''
   },
   barcode: {
      type: String,
      trim: true,
      default: ''
   },
   trackQuantity: {
      type: Boolean,
      default: true
   },
   continueSellingOutOfStock: {
      type: Boolean,
      default: false
   },
   seoTitle: {
      type: String,
      trim: true,
      default: ''
   },
   seoDescription: {
      type: String,
      trim: true,
      default: ''
   },
   categories: [{
      type: mongoose.Schema.ObjectId,
      ref: 'Category'
   }],
   // Deprecated: Kept for backward compatibility with existing products
   category: {
      type: mongoose.Schema.ObjectId,
      ref: 'Category'
   },
   stock: {
      type: Number,
      default: 0
   },
   images: {
      type: [String],
      default: []
   },
   colors: {
      type: [String],
      default: []
   },
   sizes: {
      type: [String],
      default: []
   },
   styles: {
      type: [String],
      default: []
   },
   fits: {
      type: [String],
      default: []
   },
   variants: [
      {
         variantId: { type: String, default: '' },
         size: { type: String, required: true },
         color: { type: String, default: '' },
         style: { type: String, default: '' },
         fit: { type: String, default: '' },
         material: { type: String, default: '' },
         sku: { type: String, default: '' },
         barcode: { type: String, default: '' },
         price: { type: Number, default: 0 },
         cost: { type: Number, default: 0 },
         weight: { type: Number, default: 0.4 },
         image: { type: String, default: '' },
         stock: { type: Number, default: 0 },
         available: { type: Number, default: 0 },
         reserved: { type: Number, default: 0 },
         committed: { type: Number, default: 0 },
         incoming: { type: Number, default: 0 },
         damaged: { type: Number, default: 0 },
         reorderThreshold: { type: Number, default: 5 },
         active: { type: Boolean, default: true }
      }
   ],
   videoUrl: {
      type: String,
      default: ''
   },
   supplierId: {
      type: String,
      default: ''
   },
   weight: {
      type: Number,
      default: 0.4
   },
   dimensions: {
      length: { type: Number, default: 30 },
      width: { type: Number, default: 25 },
      height: { type: Number, default: 5 }
   },
   taxable: {
      type: Boolean,
      default: true
   },
   taxCategory: {
      type: String,
      default: 'Apparel Standard'
   },
   shippingCategory: {
      type: String,
      default: 'Standard Parcel'
   },
   reorderThreshold: {
      type: Number,
      default: 5
   },
   salesCount: {
      type: Number,
      default: 0
   },
   sizeChart: {
      type: String
   },
   sizeChartData: {
      unit: {
         type: String,
         enum: ['cm', 'in'],
         default: 'cm'
      },
      fitNote: {
         type: String,
         trim: true,
         default: ''
      },
      columns: {
         type: [String],
         default: []
      },
      rows: [
         {
            size: { type: String, trim: true, default: '' },
            values: { type: [String], default: [] }
         }
      ]
   },
   material: {
      type: String,
      trim: true
   },
   reviews: [
      {
         user: {
            type: mongoose.Schema.ObjectId,
            ref: 'User',
            required: false // Allow guest reviews possibly or require auth
         },
         name: { type: String, required: true },
         email: { type: String, required: true },
         rating: { type: Number, required: true },
         comment: { type: String, required: true },
         images: { type: [String], default: [] },
         isVerified: { type: Boolean, default: false },
         createdAt: { type: Date, default: Date.now }
      }
   ],
   rating: {
      type: Number,
      min: 0,
      max: 5,
      default: 0
   },
   numReviews: {
      type: Number,
      default: 0
   },
   createdAt: {
      type: Date,
      default: Date.now
   }
});

// Optimization: Indexing for blazingly fast lookups
productSchema.index({ slug: 1 });
productSchema.index({ categories: 1 });
productSchema.index({ price: 1 });
productSchema.index({ createdAt: -1 });
productSchema.index({ launch: 1 });

// Create product slug from the name
productSchema.pre('save', function (next) {
   this.slug = slugify(this.name, { lower: true });
   if (this.variants && this.variants.length > 0) {
      this.stock = this.variants.reduce((total, variant) => total + (variant.stock || 0), 0);
      // The shop's size buttons read `sizes`; keep it in step with the stocked sizes
      if (!this.sizes || this.sizes.length === 0) {
         this.sizes = [...new Set(this.variants.map((v) => v.size).filter(Boolean))];
      }
   }
   next();
});

// Every product read carries its launch, so nothing can sell a piece without seeing the launch's dates
productSchema.pre(['find', 'findOne', 'findOneAndUpdate'], function () {
   this.populate('launch', 'name line startsAt endsAt');
});

// Any write to a product invalidates the cached storefront product list
const { clearProductCache } = require('../utils/productCache');
['save', 'findOneAndUpdate', 'updateOne', 'updateMany', 'deleteOne', 'deleteMany', 'findOneAndDelete', 'insertMany', 'bulkWrite'].forEach((hook) => {
   productSchema.post(hook, () => clearProductCache());
});

module.exports = mongoose.model('Product', productSchema);
