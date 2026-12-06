const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
   user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false
   },
   isAdminAlert: {
      type: Boolean,
      default: false
   },
   type: {
      type: String,
      enum: [
         'order_status', 'contact_reply', 'general',
         'new_order', 'payment_received', 'payment_failed', 'order_cancelled',
         'low_stock', 'out_of_stock', 'return_requested', 'refund_completed',
         'fadar_failed', 'parcel_dispatched', 'parcel_delivered', 'delivery_failed',
         'cod_settled', 'supplier_due'
      ],
      required: true
   },
   title: {
      type: String,
      required: true,
      trim: true
   },
   message: {
      type: String,
      required: true,
      trim: true
   },
   targetUrl: {
      type: String,
      default: ''
   },
   relatedId: {
      type: mongoose.Schema.Types.Mixed
   },
   relatedModel: {
      type: String,
      default: ''
   },
   isRead: {
      type: Boolean,
      default: false
   },
   createdAt: {
      type: Date,
      default: Date.now
   }
});

notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ isAdminAlert: 1, isRead: 1 });

module.exports = mongoose.model('Notification', notificationSchema);
