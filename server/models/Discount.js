const mongoose = require('mongoose');

const discountSchema = new mongoose.Schema({
   code: {
      type: String,
      required: [true, 'Please provide a discount code'],
      unique: true,
      trim: true,
      uppercase: true
   },
   title: {
      type: String,
      required: true,
      trim: true
   },
   type: {
      type: String,
      enum: ['percentage', 'fixed_amount', 'free_shipping', 'buy_x_get_y'],
      default: 'percentage'
   },
   value: {
      type: Number,
      default: 0,
      min: 0
   },
   scope: {
      type: String,
      enum: ['order', 'product', 'collection', 'shipping'],
      default: 'order'
   },
   isAutomatic: {
      type: Boolean,
      default: false
   },
   eligibleProductIds: {
      type: [String],
      default: []
   },
   eligibleCollectionIds: {
      type: [String],
      default: []
   },
   minQuantity: {
      type: Number,
      default: 0
   },
   buyQty: {
      type: Number,
      default: 1
   },
   getQty: {
      type: Number,
      default: 1
   },
   perCustomerLimit: {
      type: Number,
      default: 0
   },
   combinable: {
      type: Boolean,
      default: false
   },
   customerSegmentId: {
      type: String,
      default: ''
   },
   minOrderAmount: {
      type: Number,
      default: 0,
      min: 0
   },
   usageLimit: {
      type: Number,
      default: 0 // 0 = unlimited
   },
   usageCount: {
      type: Number,
      default: 0
   },
   appliesTo: {
      type: String,
      default: 'All products'
   },
   status: {
      type: String,
      enum: ['active', 'scheduled', 'expired', 'disabled'],
      default: 'active'
   },
   startsAt: {
      type: Date,
      default: Date.now
   },
   endsAt: {
      type: Date
   }
}, { timestamps: true });

module.exports = mongoose.model('Discount', discountSchema);
