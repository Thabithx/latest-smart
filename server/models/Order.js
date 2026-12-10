const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
   user: {
      type: mongoose.Schema.ObjectId,
      ref: 'User',
      required: false
   },
   email: {
      type: String,
      required: true
   },
   orderItems: [
      {
         name: { type: String, required: true },
         qty: { type: Number, required: true },
         image: { type: String },
         price: { type: Number, required: true },
         product: {
            type: mongoose.Schema.ObjectId,
            ref: 'Product',
            required: false
         },
         size: { type: String },
         color: { type: String, default: 'Noir' },
         trackingNumber: { type: String, default: '' }
      }
   ],
   shippingAddress: {
      firstName: { type: String },
      lastName: { type: String },
      address: { type: String, required: true },
      city: { type: String, required: true },
      postalCode: { type: String },
      phone: { type: String, required: true },
      phone2: { type: String }
   },
   paymentMethod: {
      type: String,
      required: true,
      default: 'Stripe'
   },
   stripeSessionId: {
      type: String
   },
   paymentResult: {
      id: { type: String },
      status: { type: String },
      update_time: { type: String },
      email_address: { type: String }
   },
   itemsPrice: {
      type: Number,
      required: true,
      default: 0.0
   },
   shippingPrice: {
      type: Number,
      required: true,
      default: 0.0
   },
   totalPrice: {
      type: Number,
      required: true,
      default: 0.0
   },
   isPaid: {
      type: Boolean,
      required: true,
      default: false
   },
   paidAt: {
      type: Date
   },
   isDelivered: {
      type: Boolean,
      required: true,
      default: false
   },
   deliveredAt: {
      type: Date
   },
   status: {
      type: String,
      enum: ['draft', 'pending', 'paid', 'processing', 'packaged', 'out for delivery', 'delivered', 'completed', 'cancelled', 'returned'],
      default: 'draft'
   },
   fadar_order_id: {
      type: String,
      default: ''
   },
   fadar_tracking_number: {
      type: String,
      default: ''
   },
   carrier: {
      type: String,
      default: ''
   },
   parcelWeight: {
      type: Number,
      default: 1
   },
   fadarExchange: {
      type: Boolean,
      default: false
   },
   fadarMode: {
      type: String,
      enum: ['', 'live', 'sandbox'],
      default: ''
   },
   trackingNumber: {
      type: String,
      default: ''
   },
   orderNumber: {
      type: String,
      default: ''
   },
   financialStatus: {
      type: String,
      enum: ['pending', 'paid', 'partially_refunded', 'refunded', 'voided'],
      default: 'pending'
   },
   fulfillmentStatus: {
      type: String,
      enum: ['unfulfilled', 'partial', 'in_progress', 'fulfilled', 'restocked'],
      default: 'unfulfilled'
   },
   isArchived: {
      type: Boolean,
      default: false
   },
   assignedStaff: {
      type: String,
      default: ''
   },
   packerName: {
      type: String,
      default: ''
   },
   packingStatus: {
      type: String,
      enum: ['pending', 'packing', 'packed'],
      default: 'pending'
   },
   packingStartedAt: Date,
   packedAt: Date,
   taxPrice: {
      type: Number,
      default: 0
   },
   codSettlementStatus: {
      type: String,
      enum: ['unsettled', 'partial', 'settled', 'discrepancy', 'not_applicable'],
      default: 'unsettled'
   },
   codSettledAmount: {
      type: Number,
      default: 0
   },
   courierCharge: {
      type: Number,
      default: 0
   },
   exchangeOrderId: {
      type: String,
      default: ''
   },
   returnedFromOrderId: {
      type: String,
      default: ''
   },
   customerNotes: [
      {
         message: String,
         isCustomerFacing: { type: Boolean, default: false },
         attachment: { type: String, default: '' },
         author: { type: String, default: 'Admin' },
         createdAt: { type: Date, default: Date.now }
      }
   ],
   invoiceSentAt: {
      type: Date
   },
   fulfillments: [
      {
         fulfillmentNumber: { type: String },
         carrier: { type: String, default: 'Fadar Express' },
         trackingNumber: { type: String, default: '' },
         trackingUrl: { type: String, default: '' },
         fadarOrderId: { type: String, default: '' },
         fadarMode: { type: String, default: '' },
         parcelWeight: { type: Number, default: 1 },
         codAmount: { type: Number, default: 0 },
         exchange: { type: Boolean, default: false },
         status: { type: String, default: 'fulfilled' },
         notifyCustomer: { type: Boolean, default: true },
         items: [
            {
               name: { type: String },
               qty: { type: Number },
               size: { type: String },
               color: { type: String },
               image: { type: String },
               price: { type: Number },
               product: { type: String }
            }
         ],
         createdAt: { type: Date, default: Date.now }
      }
   ],
   discountCode: {
      type: String,
      default: ''
   },
   discountAmount: {
      type: Number,
      default: 0
   },
   refundedAmount: {
      type: Number,
      default: 0
   },
   // Inventory bookkeeping: stock is taken once (on payment / staff order) and given back at most once.
   stockDeducted: {
      type: Boolean,
      default: false
   },
   staffNote: {
      type: String,
      default: ''
   },
   channel: {
      type: String,
      default: 'Online Store'
   },
   tags: {
      type: [String],
      default: []
   },
   timeline: [
      {
         message: { type: String, required: true },
         author: { type: String, default: 'System' },
         type: { type: String, default: 'event' },
         visibility: { type: String, default: 'internal' },
         attachmentUrl: { type: String, default: '' },
         editedAt: { type: Date },
         createdAt: { type: Date, default: Date.now }
      }
   ]
}, {
   timestamps: true
});

orderSchema.pre('save', function (next) {
   if (!this.orderNumber) {
      this.orderNumber = `#LS-${this._id.toString().slice(-4).toUpperCase()}`;
   }
   if (this.isPaid && this.financialStatus === 'pending') {
      this.financialStatus = 'paid';
   }
   if ((this.status === 'delivered' || this.status === 'completed') && this.fulfillmentStatus === 'unfulfilled') {
      this.fulfillmentStatus = 'fulfilled';
   }
   if (this.timeline.length === 0) {
      this.timeline.push({
         message: `Order ${this.orderNumber} placed via ${this.channel || 'Online Store'}`,
         author: 'System',
         type: 'created'
      });
   }
   next();
});

// Optimization: Indexing for common searches & filtered views
orderSchema.index({ user: 1 });
orderSchema.index({ status: 1 });
orderSchema.index({ email: 1 });
orderSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Order', orderSchema);
