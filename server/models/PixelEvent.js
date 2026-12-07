const mongoose = require('mongoose');

const pixelEventSchema = new mongoose.Schema({
   visitorId: {
      type: String,
      required: true,
      index: true
   },
   user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
   },
   eventName: {
      type: String,
      required: true,
      enum: [
         'PageView',
         'ViewContent',
         'ViewCategory',
         'Search',
         'AddToCart',
         'InitiateCheckout',
         'AddPaymentInfo',
         'Purchase',
         'ProductEngagement'
      ],
      index: true
   },
   eventId: {
      type: String,
      index: true
   },
   product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      default: null,
      index: true
   },
   productName: {
      type: String,
      default: ''
   },
   category: {
      type: String,
      default: ''
   },
   searchQuery: {
      type: String,
      default: ''
   },
   value: {
      type: Number,
      default: 0
   },
   currency: {
      type: String,
      default: 'LKR'
   },
   path: {
      type: String,
      default: '/'
   },
   device: {
      type: String,
      enum: ['mobile', 'tablet', 'desktop'],
      default: 'desktop'
   },
   referrer: {
      type: String,
      default: ''
   },
   utmSource: {
      type: String,
      default: ''
   },
   utmCampaign: {
      type: String,
      default: ''
   },
   capiDispatched: {
      type: Boolean,
      default: false
   },
   timestamp: {
      type: Date,
      default: Date.now,
      index: true
   }
}, {
   timestamps: true
});

pixelEventSchema.index({ createdAt: 1 }, { expireAfterSeconds: 7776000 });
pixelEventSchema.index({ eventName: 1, timestamp: -1 });
pixelEventSchema.index({ visitorId: 1, timestamp: -1 });

module.exports = mongoose.model('PixelEvent', pixelEventSchema);
