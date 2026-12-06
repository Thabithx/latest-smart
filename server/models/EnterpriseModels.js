const mongoose = require('mongoose');

const roleSchema = new mongoose.Schema({
   name: { type: String, required: true, unique: true },
   slug: { type: String, required: true, unique: true },
   description: { type: String, default: '' },
   isSystem: { type: Boolean, default: false },
   permissions: { type: mongoose.Schema.Types.Mixed, default: {} }
}, { timestamps: true });

const activityLogSchema = new mongoose.Schema({
   userId: String,
   userName: { type: String, required: true },
   userRole: { type: String, default: 'admin' },
   action: { type: String, required: true },
   entity: { type: String, required: true },
   entityId: { type: String, default: '' },
   previousValue: mongoose.Schema.Types.Mixed,
   newValue: mongoose.Schema.Types.Mixed,
   result: { type: String, enum: ['success', 'denied', 'failed'], default: 'success' },
   ip: { type: String, default: '' }
}, { timestamps: true });

const inventoryMovementSchema = new mongoose.Schema({
   productId: { type: String, required: true },
   productName: { type: String, required: true },
   variantId: { type: String, default: '' },
   sku: { type: String, default: '' },
   size: { type: String, default: '' },
   color: { type: String, default: '' },
   location: { type: String, default: 'Anuradhapura Flagship Showroom' },
   type: {
      type: String,
      enum: ['adjustment', 'set', 'sale_reserve', 'sale_release', 'fulfill', 'return_restock', 'damaged', 'po_receive', 'exchange_reserve'],
      required: true
   },
   delta: { type: Number, required: true },
   availableAfter: { type: Number, default: 0 },
   referenceType: { type: String, default: '' },
   referenceId: { type: String, default: '' },
   reason: { type: String, default: '' },
   actor: { type: String, default: 'System' }
}, { timestamps: true });

const inventoryReservationSchema = new mongoose.Schema({
   orderId: { type: String, required: true },
   orderNumber: { type: String, default: '' },
   productId: { type: String, required: true },
   variantId: { type: String, default: '' },
   size: { type: String, default: '' },
   qty: { type: Number, required: true },
   status: { type: String, enum: ['active', 'fulfilled', 'released'], default: 'active' }
}, { timestamps: true });

const supplierSchema = new mongoose.Schema({
   name: { type: String, required: true },
   company: { type: String, default: '' },
   contactPerson: { type: String, default: '' },
   phone: { type: String, default: '' },
   email: { type: String, default: '' },
   address: { type: String, default: '' },
   paymentTerms: { type: String, default: 'Net 30' },
   notes: { type: String, default: '' },
   outstandingBalance: { type: Number, default: 0 }
}, { timestamps: true });

const purchaseOrderSchema = new mongoose.Schema({
   poNumber: { type: String, required: true },
   supplierId: { type: String, required: true },
   supplierName: { type: String, default: '' },
   status: { type: String, enum: ['draft', 'ordered', 'partial', 'received', 'cancelled', 'closed'], default: 'draft' },
   expectedDate: Date,
   shippingCost: { type: Number, default: 0 },
   totalCost: { type: Number, default: 0 },
   paidAmount: { type: Number, default: 0 },
   notes: { type: String, default: '' },
   attachmentUrl: { type: String, default: '' },
   items: [
      {
         productId: String,
         productName: String,
         variantId: String,
         size: String,
         color: String,
         sku: String,
         orderedQty: Number,
         receivedQty: { type: Number, default: 0 },
         unitCost: Number
      }
   ]
}, { timestamps: true });

const supplierBillSchema = new mongoose.Schema({
   billNumber: { type: String, required: true },
   supplierId: { type: String, required: true },
   supplierName: { type: String, default: '' },
   poId: { type: String, default: '' },
   poNumber: { type: String, default: '' },
   dueDate: Date,
   items: [{ description: String, qty: Number, unitCost: Number, total: Number }],
   totalAmount: { type: Number, default: 0 },
   paidAmount: { type: Number, default: 0 },
   status: { type: String, enum: ['unpaid', 'partial', 'paid', 'overdue'], default: 'unpaid' },
   attachmentUrl: { type: String, default: '' },
   payments: [{ amount: Number, method: String, reference: String, paidAt: { type: Date, default: Date.now }, actor: String }]
}, { timestamps: true });

const customerSegmentSchema = new mongoose.Schema({
   name: { type: String, required: true },
   description: { type: String, default: '' },
   matchType: { type: String, enum: ['all', 'any'], default: 'all' },
   rules: [{ field: String, operator: String, value: String }]
}, { timestamps: true });

const abandonedCheckoutSchema = new mongoose.Schema({
   email: { type: String, required: true },
   customerName: { type: String, default: '' },
   phone: { type: String, default: '' },
   city: { type: String, default: '' },
   items: [mongoose.Schema.Types.Mixed],
   cartValue: { type: Number, default: 0 },
   marketingConsent: { type: Boolean, default: false },
   recoveryStatus: { type: String, enum: ['not_sent', 'sent', 'recovered', 'archived'], default: 'not_sent' },
   recoveryUrl: { type: String, default: '' },
   lastSentAt: Date
}, { timestamps: true });

const giftCardSchema = new mongoose.Schema({
   code: { type: String, required: true, unique: true },
   initialValue: { type: Number, required: true },
   balance: { type: Number, required: true },
   customerEmail: { type: String, default: '' },
   customerName: { type: String, default: '' },
   expiresAt: Date,
   status: { type: String, enum: ['active', 'disabled', 'depleted', 'expired'], default: 'active' },
   note: { type: String, default: '' }
}, { timestamps: true });

const returnRequestSchema = new mongoose.Schema({
   returnNumber: { type: String, required: true },
   orderId: { type: String, required: true },
   orderNumber: { type: String, default: '' },
   customerName: { type: String, default: '' },
   customerEmail: { type: String, default: '' },
   customerPhone: { type: String, default: '' },
   type: { type: String, enum: ['refund', 'exchange'], default: 'refund' },
   status: {
      type: String,
      enum: [
         'requested', 'under_review', 'approved', 'rejected',
         'awaiting_collection', 'in_transit', 'received', 'inspecting',
         'refund_pending', 'refunded', 'exchange_pending', 'completed'
      ],
      default: 'requested'
   },
   reason: { type: String, required: true },
   description: { type: String, default: '' },
   photos: { type: [String], default: [] },
   returnMethod: { type: String, default: 'Fadar Reverse Pickup' },
   assignedStaff: { type: String, default: '' },
   inspectionOutcome: { type: String, enum: ['pending', 'saleable', 'damaged'], default: 'pending' },
   items: [{ productId: String, name: String, size: String, color: String, qty: Number, price: Number }],
   exchangeReplacement: {
      productId: String,
      name: String,
      size: String,
      color: String,
      price: Number,
      priceDifference: { type: Number, default: 0 },
      linkedOrderId: { type: String, default: '' },
      linkedOrderNumber: { type: String, default: '' }
   },
   refundAmount: { type: Number, default: 0 }
}, { timestamps: true });

const refundRecordSchema = new mongoose.Schema({
   refundNumber: { type: String, required: true },
   orderId: { type: String, required: true },
   orderNumber: { type: String, default: '' },
   amount: { type: Number, required: true },
   type: { type: String, enum: ['full', 'partial', 'item', 'shipping'], default: 'full' },
   method: { type: String, enum: ['Manual Cash/Bank', 'PayHere Gateway', 'Koko Gateway', 'Store Credit'], default: 'Manual Cash/Bank' },
   reference: { type: String, default: '' },
   reason: { type: String, default: '' },
   status: { type: String, enum: ['pending_gateway', 'confirmed', 'failed'], default: 'confirmed' },
   actor: { type: String, default: 'Admin' }
}, { timestamps: true });

const codSettlementSchema = new mongoose.Schema({
   settlementNumber: { type: String, required: true },
   courier: { type: String, default: 'Fadar Express' },
   reference: { type: String, default: '' },
   settlementDate: { type: Date, default: Date.now },
   orderIds: { type: [String], default: [] },
   orderNumbers: { type: [String], default: [] },
   expectedCod: { type: Number, default: 0 },
   collectedCod: { type: Number, default: 0 },
   courierCharges: { type: Number, default: 0 },
   netExpectedRemittance: { type: Number, default: 0 },
   actualRemittance: { type: Number, default: 0 },
   difference: { type: Number, default: 0 },
   status: { type: String, enum: ['pending', 'partially_settled', 'settled', 'discrepancy'], default: 'settled' },
   notes: { type: String, default: '' }
}, { timestamps: true });

const shippingRuleSchema = new mongoose.Schema({
   name: { type: String, required: true },
   zone: { type: String, default: 'Islandwide' },
   district: { type: String, default: '' },
   city: { type: String, default: '' },
   methodType: { type: String, enum: ['flat', 'free', 'district', 'city', 'weight', 'courier', 'custom'], default: 'flat' },
   rate: { type: Number, default: 450 },
   minOrderValue: { type: Number, default: 0 },
   freeShippingThreshold: { type: Number, default: 10000 },
   maxWeightKg: { type: Number, default: 0 },
   codAvailable: { type: Boolean, default: true },
   estimatedDays: { type: String, default: '1–3 business days' },
   active: { type: Boolean, default: true },
   sortOrder: { type: Number, default: 0 }
}, { timestamps: true });

const fadarBookingLogSchema = new mongoose.Schema({
   orderId: { type: String, required: true },
   orderNumber: { type: String, default: '' },
   waybill: { type: String, default: '' },
   mode: { type: String, enum: ['live', 'sandbox'], default: 'sandbox' },
   status: { type: String, enum: ['booked', 'failed', 'cancelled'], default: 'booked' },
   requestPayload: mongoose.Schema.Types.Mixed,
   responsePayload: mongoose.Schema.Types.Mixed,
   errorMessage: { type: String, default: '' },
   actor: { type: String, default: 'Admin' }
}, { timestamps: true });

const expenseSchema = new mongoose.Schema({
   title: { type: String, required: true },
   category: { type: String, enum: ['Marketing', 'Rent & Utilities', 'Courier & Packaging', 'Salaries', 'Inventory Purchase', 'Software & Tools', 'Other'], default: 'Other' },
   amount: { type: Number, required: true },
   date: { type: Date, default: Date.now },
   paymentMethod: { type: String, default: 'Bank Transfer' },
   payee: { type: String, default: '' },
   description: { type: String, default: '' },
   receiptUrl: { type: String, default: '' },
   actor: { type: String, default: 'Admin' }
}, { timestamps: true });

const paymentTransactionSchema = new mongoose.Schema({
   transactionNumber: { type: String, required: true },
   orderId: { type: String, default: '' },
   orderNumber: { type: String, default: '' },
   customerName: { type: String, default: '' },
   customerEmail: { type: String, default: '' },
   amount: { type: Number, required: true },
   paymentMethod: { type: String, default: 'COD' },
   type: { type: String, enum: ['sale', 'capture', 'refund', 'expense', 'supplier_payment', 'cod_settlement'], default: 'sale' },
   status: { type: String, enum: ['pending', 'completed', 'failed', 'voided'], default: 'completed' },
   reference: { type: String, default: '' }
}, { timestamps: true });

const marketingCampaignSchema = new mongoose.Schema({
   name: { type: String, required: true },
   type: { type: String, enum: ['promotional', 'new_arrival', 'sale', 're_engagement', 'abandoned_cart'], default: 'promotional' },
   channel: { type: String, enum: ['Email', 'SMS', 'WhatsApp'], default: 'Email' },
   segmentId: { type: String, default: 'all' },
   segmentName: { type: String, default: 'All Consented Subscribers' },
   subject: { type: String, default: '' },
   body: { type: String, default: '' },
   status: { type: String, enum: ['draft', 'scheduled', 'sent', 'paused', 'cancelled'], default: 'draft' },
   scheduledAt: Date,
   sentAt: Date,
   metrics: {
      recipients: { type: Number, default: 0 },
      delivered: { type: Number, default: 0 },
      opens: { type: Number, default: 0 },
      clicks: { type: Number, default: 0 },
      conversions: { type: Number, default: 0 },
      revenue: { type: Number, default: 0 }
   }
}, { timestamps: true });

const automationRuleSchema = new mongoose.Schema({
   name: { type: String, required: true },
   trigger: { type: String, required: true },
   conditions: [{ field: String, operator: String, value: String }],
   delayMinutes: { type: Number, default: 0 },
   actions: [{ type: { type: String }, config: mongoose.Schema.Types.Mixed }],
   enabled: { type: Boolean, default: true },
   executions: [
      {
         status: String,
         summary: String,
         executedAt: { type: Date, default: Date.now }
      }
   ]
}, { timestamps: true });

const storeThemeSchema = new mongoose.Schema({
   name: { type: String, required: true },
   presetKey: { type: String, default: 'white' },
   isPublished: { type: Boolean, default: false },
   accentColor: { type: String, default: '#E53935' },
   heroMotto: { type: String, default: 'Make it yours.' },
   announcementText: { type: String, default: 'Free Island-Wide Shipping Above LKR 10,000' },
   version: { type: String, default: 'v2.4' }
}, { timestamps: true });

const cmsPageSchema = new mongoose.Schema({
   title: { type: String, required: true },
   slug: { type: String, required: true, unique: true },
   content: { type: String, default: '' },
   seoTitle: { type: String, default: '' },
   seoDescription: { type: String, default: '' },
   isPublished: { type: Boolean, default: true }
}, { timestamps: true });

const navMenuSchema = new mongoose.Schema({
   handle: { type: String, required: true },
   title: { type: String, required: true },
   items: [
      {
         label: String,
         url: String,
         linkType: { type: String, default: 'custom' },
         children: [{ label: String, url: String }]
      }
   ]
}, { timestamps: true });

const blogPostSchema = new mongoose.Schema({
   title: { type: String, required: true },
   slug: { type: String, required: true },
   excerpt: { type: String, default: '' },
   body: { type: String, default: '' },
   coverImage: { type: String, default: '' },
   author: { type: String, default: 'Editorial Team' },
   tags: { type: [String], default: [] },
   status: { type: String, enum: ['draft', 'scheduled', 'published'], default: 'published' },
   publishedAt: Date
}, { timestamps: true });

const mediaFileSchema = new mongoose.Schema({
   filename: { type: String, required: true },
   url: { type: String, required: true },
   mimeType: { type: String, default: 'image/jpeg' },
   sizeBytes: { type: Number, default: 0 },
   altText: { type: String, default: '' }
}, { timestamps: true });

const urlRedirectSchema = new mongoose.Schema({
   fromPath: { type: String, required: true },
   toPath: { type: String, required: true },
   hits: { type: Number, default: 0 }
}, { timestamps: true });

const domainRecordSchema = new mongoose.Schema({
   domain: { type: String, required: true },
   isPrimary: { type: Boolean, default: false },
   verified: { type: Boolean, default: false },
   sslStatus: { type: String, default: 'Pending DNS' },
   redirectToPrimary: { type: Boolean, default: false }
}, { timestamps: true });

const savedViewSchema = new mongoose.Schema({
   module: { type: String, required: true },
   name: { type: String, required: true },
   filters: mongoose.Schema.Types.Mixed,
   columns: [String]
}, { timestamps: true });

const savedReportSchema = new mongoose.Schema({
   name: { type: String, required: true },
   category: { type: String, default: 'Sales' },
   filters: mongoose.Schema.Types.Mixed
}, { timestamps: true });

const notificationTemplateSchema = new mongoose.Schema({
   key: { type: String, required: true },
   name: { type: String, required: true },
   channel: { type: String, enum: ['Email', 'SMS', 'WhatsApp'], default: 'Email' },
   subject: { type: String, default: '' },
   body: { type: String, required: true },
   enabled: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = {
   Role: mongoose.model('Role', roleSchema),
   ActivityLog: mongoose.model('ActivityLog', activityLogSchema),
   InventoryMovement: mongoose.model('InventoryMovement', inventoryMovementSchema),
   InventoryReservation: mongoose.model('InventoryReservation', inventoryReservationSchema),
   Supplier: mongoose.model('Supplier', supplierSchema),
   PurchaseOrder: mongoose.model('PurchaseOrder', purchaseOrderSchema),
   SupplierBill: mongoose.model('SupplierBill', supplierBillSchema),
   CustomerSegment: mongoose.model('CustomerSegment', customerSegmentSchema),
   AbandonedCheckout: mongoose.model('AbandonedCheckout', abandonedCheckoutSchema),
   GiftCard: mongoose.model('GiftCard', giftCardSchema),
   ReturnRequest: mongoose.model('ReturnRequest', returnRequestSchema),
   RefundRecord: mongoose.model('RefundRecord', refundRecordSchema),
   CodSettlement: mongoose.model('CodSettlement', codSettlementSchema),
   ShippingRule: mongoose.model('ShippingRule', shippingRuleSchema),
   FadarBookingLog: mongoose.model('FadarBookingLog', fadarBookingLogSchema),
   Expense: mongoose.model('Expense', expenseSchema),
   PaymentTransaction: mongoose.model('PaymentTransaction', paymentTransactionSchema),
   MarketingCampaign: mongoose.model('MarketingCampaign', marketingCampaignSchema),
   AutomationRule: mongoose.model('AutomationRule', automationRuleSchema),
   StoreTheme: mongoose.model('StoreTheme', storeThemeSchema),
   CmsPage: mongoose.model('CmsPage', cmsPageSchema),
   NavMenu: mongoose.model('NavMenu', navMenuSchema),
   BlogPost: mongoose.model('BlogPost', blogPostSchema),
   MediaFile: mongoose.model('MediaFile', mediaFileSchema),
   UrlRedirect: mongoose.model('UrlRedirect', urlRedirectSchema),
   DomainRecord: mongoose.model('DomainRecord', domainRecordSchema),
   SavedView: mongoose.model('SavedView', savedViewSchema),
   SavedReport: mongoose.model('SavedReport', savedReportSchema),
   NotificationTemplate: mongoose.model('NotificationTemplate', notificationTemplateSchema)
};
