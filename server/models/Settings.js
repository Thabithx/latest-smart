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
      default: '072 090 2629'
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
      default: 'Mon – Sat: 9:30 AM – 7:30 PM'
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
   storeDetails: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({ timezone: 'Asia/Colombo', language: 'en', logoUrl: '' })
   },
   productDefaults: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({ defaultWeightUnit: 'kg', autoGenerateSku: true, skuPrefix: 'LS-', barcodePrefix: '890' })
   },
   inventoryPolicy: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({ reserveOnOrderCreate: true, defaultReorderThreshold: 5, allowOversellByDefault: false })
   },
   checkoutPrefs: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({ allowGuestCheckout: true, requirePhone: true, requireCity: true, abandonedThresholdMinutes: 30 })
   },
   taxConfig: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({ taxIncludedInPrices: true, defaultTaxRate: 0, vatNumber: '' })
   },
   customerAccountPrefs: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({ allowSelfRegistration: true, allowPasswordReset: true })
   },
   notificationConfig: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({ emailEnabled: true, smsEnabled: false, whatsappEnabled: false, smsProvider: 'Unconfigured', whatsappProvider: 'Unconfigured' })
   },
   marketConfig: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({ primaryMarket: 'Sri Lanka (LKR)', regions: ['Western', 'North Central', 'Central', 'Southern', 'North Western'] })
   },
   integrationConfig: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({ fadarEnabled: true, fadarUrl: 'https://www.fdedomestic.com/api/parcel/new_api_v1.php', payhereMode: 'sandbox', kokoMode: 'sandbox', shopifySyncEnabled: false })
   },
   securityConfig: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({ minPasswordLength: 8, sessionTimeoutHours: 24, require2faForOwners: false, webhookSecretConfigured: false })
   },
   dashboardLayout: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({ hiddenWidgets: [], widgetOrder: [] })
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
   },
   metaPixelId: {
      type: String,
      default: '1388521279443283'
   },
   ga4MeasurementId: {
      type: String,
      default: ''
   },
   metaCapiEnabled: {
      type: Boolean,
      default: true
   },
   metaCapiTestEventCode: {
      type: String,
      default: ''
   }
}, { timestamps: true });

module.exports = mongoose.model('Settings', settingsSchema);
