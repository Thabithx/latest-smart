const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema({
   storeName: {
      type: String,
      default: 'Latest Smart'
   },
   storeEmail: {
      type: String,
      default: 'support@latestsmart.lk'
   },
   storePhone: {
      type: String,
      default: '076 480 0541'
   },
   storeAddress: {
      type: String,
      default: 'New Bus Stand, Near BOC Bank, Anuradhapura, 50000'
   },
   currency: {
      type: String,
      default: 'LKR'
   },
   shippingRate: {
      type: Number,
      default: 450
   },
   freeShippingThreshold: {
      type: Number,
      default: 10000
   },
   taxRate: {
      type: Number,
      default: 0
   },
   codEnabled: {
      type: Boolean,
      default: true
   },
   kokoEnabled: {
      type: Boolean,
      default: true
   },
   payhereEnabled: {
      type: Boolean,
      default: true
   },
   showroomHours: {
      type: String,
      default: 'Mon – Sat: 9:00 AM – 7:00 PM'
   },
   fadarPickupName: {
      type: String,
      default: 'Latest Smart Flagship'
   },
   fadarOriginCity: {
      type: String,
      default: 'Anuradhapura'
   },
   fadarDefaultWeight: {
      type: Number,
      default: 1
   },
   fadarAutoBookOnDispatch: {
      type: Boolean,
      default: true
   },
   fadarSandboxFallback: {
      type: Boolean,
      default: true
   },
   invoiceFooterNote: {
      type: String,
      default: 'Thank you for choosing Latest Smart. Exchanges accepted within 7 days with tags intact.'
   },
   timerEnabled: {
      type: Boolean,
      default: false
   },
   timerEndTime: {
      type: Date
   },
   timerMessage: {
      type: String,
      default: "Don't miss out on these great deals"
   },
   siteMaintenance: {
      type: Boolean,
      default: false
   }
}, { timestamps: true });

module.exports = mongoose.model('Settings', settingsSchema);
