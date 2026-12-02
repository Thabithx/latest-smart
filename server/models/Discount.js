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
      enum: ['percentage', 'fixed_amount', 'free_shipping'],
      default: 'percentage'
   },
   value: {
      type: Number,
      default: 0,
      min: 0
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
