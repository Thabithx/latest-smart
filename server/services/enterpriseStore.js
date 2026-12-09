const fs = require('fs');
const path = require('path');
const { isDevStore } = require('../config/database');
const devStore = require('../devStore');
const Product = require('../models/Product');
const Order = require('../models/Order');
const User = require('../models/User');
const Settings = require('../models/Settings');
const Discount = require('../models/Discount');
const Category = require('../models/Category');
const Models = require('../models/EnterpriseModels');
const { DEFAULT_ROLES, getEffectivePermissions, recordAuditLog } = require('../middleware/rbac');

const BASE_DIR = typeof __dirname !== 'undefined' ? __dirname : '.';
const DATA_DIR = path.join(BASE_DIR, '..', 'data');
const STATE_FILE = path.join(DATA_DIR, 'enterprise-state.json');

const MODEL_MAP = {
   roles: Models.Role,
   activityLogs: Models.ActivityLog,
   inventoryMovements: Models.InventoryMovement,
   inventoryReservations: Models.InventoryReservation,
   suppliers: Models.Supplier,
   purchaseOrders: Models.PurchaseOrder,
   supplierBills: Models.SupplierBill,
   customerSegments: Models.CustomerSegment,
   abandonedCheckouts: Models.AbandonedCheckout,
   giftCards: Models.GiftCard,
   returnRequests: Models.ReturnRequest,
   refundRecords: Models.RefundRecord,
   codSettlements: Models.CodSettlement,
   shippingRules: Models.ShippingRule,
   fadarLogs: Models.FadarBookingLog,
   expenses: Models.Expense,
   transactions: Models.PaymentTransaction,
   campaigns: Models.MarketingCampaign,
   automations: Models.AutomationRule,
   themes: Models.StoreTheme,
   cmsPages: Models.CmsPage,
   navMenus: Models.NavMenu,
   blogPosts: Models.BlogPost,
   mediaFiles: Models.MediaFile,
   redirects: Models.UrlRedirect,
   domains: Models.DomainRecord,
   savedViews: Models.SavedView,
   savedReports: Models.SavedReport,
   notificationTemplates: Models.NotificationTemplate
};

function daysAgo(days) {
   return new Date(Date.now() - days * 86400000).toISOString();
}

function buildDefaultState() {
   return {
      roles: JSON.parse(JSON.stringify(DEFAULT_ROLES)),
      activityLogs: [
         {
            _id: 'log-init-1',
            userId: 'dev-admin-1',
            userName: 'Latest Smart Admin',
            userRole: 'owner',
            action: 'system.initialized',
            entity: 'Settings',
            entityId: 'store-default',
            result: 'success',
            createdAt: daysAgo(1)
         }
      ],
      inventoryMovements: [
         {
            _id: 'mov-init-1',
            productId: 'dev-prod-tank-flow',
            productName: 'Let With The Flow Acid-Wash Tank',
            sku: 'LS-TNK-001-L',
            size: 'L',
            color: 'Charcoal',
            location: 'Anuradhapura Flagship Showroom',
            type: 'po_receive',
            delta: 12,
            availableAfter: 12,
            referenceType: 'PO',
            referenceId: 'PO-1001',
            reason: 'Initial showroom stock receipt',
            actor: 'Latest Smart Admin',
            createdAt: daysAgo(5)
         }
      ],
      inventoryReservations: [],
      suppliers: [
         {
            _id: 'sup-1',
            name: 'Ceylon Loom Knits',
            company: 'Ceylon Loom Textiles (Pvt) Ltd',
            contactPerson: 'Ruwan Bandara',
            phone: '0112889900',
            email: 'supply@ceylonloom.lk',
            address: 'Biagama Export Zone, Gampaha',
            paymentTerms: 'Net 30',
            notes: '300-320GSM heavyweight jersey & fleece mill.',
            outstandingBalance: 48500,
            createdAt: daysAgo(20)
         },
         {
            _id: 'sup-2',
            name: 'Kandy Atelier Tailoring',
            company: 'Kandy Heritage Garments',
            contactPerson: 'Malith Wijesinghe',
            phone: '0812334455',
            email: 'orders@kandyatelier.lk',
            address: 'Peradeniya Rd, Kandy',
            paymentTerms: 'Net 14',
            notes: 'Woven overshirts, chinos, and metal hardware jackets.',
            outstandingBalance: 0,
            createdAt: daysAgo(15)
         }
      ],
      purchaseOrders: [
         {
            _id: 'po-1001',
            poNumber: 'PO-1001',
            supplierId: 'sup-1',
            supplierName: 'Ceylon Loom Knits',
            status: 'ordered',
            expectedDate: new Date(Date.now() + 4 * 86400000).toISOString(),
            shippingCost: 2500,
            totalCost: 98500,
            paidAmount: 50000,
            notes: 'Restock 320GSM tees in sizes M & L.',
            items: [
               { productId: 'dev-prod-tee-obsidian', productName: 'Obsidian 320GSM Boxy Tee', size: 'M', color: 'Obsidian', sku: 'LS-TEE-002-M', orderedQty: 20, receivedQty: 0, unitCost: 2400 },
               { productId: 'dev-prod-tee-obsidian', productName: 'Obsidian 320GSM Boxy Tee', size: 'L', color: 'Obsidian', sku: 'LS-TEE-002-L', orderedQty: 20, receivedQty: 0, unitCost: 2400 }
            ],
            createdAt: daysAgo(3)
         }
      ],
      supplierBills: [
         {
            _id: 'bill-1001',
            billNumber: 'BILL-1001',
            supplierId: 'sup-1',
            supplierName: 'Ceylon Loom Knits',
            poId: 'po-1001',
            poNumber: 'PO-1001',
            dueDate: new Date(Date.now() + 14 * 86400000).toISOString(),
            items: [{ description: 'Obsidian 320GSM Boxy Tee Batch (40 units + freight)', qty: 40, unitCost: 2462.5, total: 98500 }],
            totalAmount: 98500,
            paidAmount: 50000,
            status: 'partial',
            payments: [{ amount: 50000, method: 'Bank Transfer', reference: 'HNB-99214', paidAt: daysAgo(2), actor: 'Latest Smart Admin' }],
            createdAt: daysAgo(3)
         }
      ],
      customerSegments: [
         {
            _id: 'seg-vip',
            name: 'High-Value Spenders (LKR 25k+)',
            description: 'Customers with lifetime spend exceeding LKR 25,000',
            matchType: 'all',
            rules: [{ field: 'totalSpent', operator: 'gt', value: '25000' }],
            createdAt: daysAgo(12)
         },
         {
            _id: 'seg-colombo',
            name: 'Colombo Metro Shoppers',
            description: 'Active customers residing in Colombo districts',
            matchType: 'all',
            rules: [{ field: 'city', operator: 'contains', value: 'Colombo' }],
            createdAt: daysAgo(10)
         },
         {
            _id: 'seg-repeat',
            name: 'Repeat Buyers (2+ Orders)',
            description: 'Customers with multiple completed purchases',
            matchType: 'all',
            rules: [{ field: 'ordersCount', operator: 'gte', value: '2' }],
            createdAt: daysAgo(8)
         }
      ],
      abandonedCheckouts: [
         {
            _id: 'abn-101',
            email: 'kasun.r@gmail.com',
            customerName: 'Kasun Rajapaksa',
            phone: '0779988776',
            city: 'Colombo 05',
            items: [{ name: 'Stealth Technical Bomber Jacket', size: 'L', color: 'Obsidian', qty: 1, price: 18500 }],
            cartValue: 18500,
            marketingConsent: true,
            recoveryStatus: 'not_sent',
            recoveryUrl: '/checkout?recover=abn-101',
            createdAt: daysAgo(0)
         },
         {
            _id: 'abn-102',
            email: 'thilini.m@gmail.com',
            customerName: 'Thilini Mendis',
            phone: '0715544998',
            city: 'Anuradhapura',
            items: [{ name: 'Obsidian 320GSM Boxy Tee', size: 'M', color: 'Obsidian', qty: 2, price: 5800 }],
            cartValue: 11600,
            marketingConsent: true,
            recoveryStatus: 'sent',
            recoveryUrl: '/checkout?recover=abn-102',
            lastSentAt: daysAgo(1),
            createdAt: daysAgo(2)
         }
      ],
      giftCards: [
         {
            _id: 'gc-1001',
            code: 'LS-GIFT-8824',
            initialValue: 15000,
            balance: 15000,
            customerEmail: 'kaveesha.p@gmail.com',
            customerName: 'Kaveesha Perera',
            expiresAt: new Date(Date.now() + 180 * 86400000).toISOString(),
            status: 'active',
            note: 'VIP Seasonal Appreciation Card',
            createdAt: daysAgo(7)
         }
      ],
      returnRequests: [
         {
            _id: 'ret-1001',
            returnNumber: 'RMA-1001',
            orderId: '6751a0000000000000001003',
            orderNumber: '#LS-1003',
            customerName: 'Dilantha Silva',
            customerEmail: 'dilantha.s@gmail.com',
            customerPhone: '0781423168',
            type: 'exchange',
            status: 'requested',
            reason: 'Size fit preference',
            description: 'Customer requested size swap from M to L.',
            photos: [],
            returnMethod: 'Fadar Reverse Pickup',
            assignedStaff: 'Latest Smart Admin',
            inspectionOutcome: 'pending',
            items: [{ productId: 'dev-prod-shirt-bone', name: 'Atelier Camp-Collar Overshirt', size: 'M', color: 'Bone', qty: 1, price: 8400 }],
            exchangeReplacement: { productId: 'dev-prod-shirt-bone', name: 'Atelier Camp-Collar Overshirt', size: 'L', color: 'Bone', price: 8400, priceDifference: 0 },
            refundAmount: 0,
            createdAt: daysAgo(0)
         }
      ],
      refundRecords: [],
      codSettlements: [
         {
            _id: 'cod-set-1001',
            settlementNumber: 'COD-SET-1001',
            courier: 'Fadar Express',
            reference: 'FADAR-BATCH-DEC01',
            settlementDate: daysAgo(1),
            orderIds: ['6751a0000000000000001003'],
            orderNumbers: ['#LS-1003'],
            expectedCod: 8850,
            collectedCod: 8850,
            courierCharges: 450,
            netExpectedRemittance: 8400,
            actualRemittance: 8400,
            difference: 0,
            status: 'settled',
            notes: 'Verified against Fadar bank credit.',
            createdAt: daysAgo(1)
         }
      ],
      shippingRules: [
         {
            _id: 'ship-1',
            name: 'Free Island-Wide Express (Above LKR 10,000)',
            zone: 'Islandwide',
            district: 'All Districts',
            city: '',
            methodType: 'free',
            rate: 0,
            minOrderValue: 10000,
            freeShippingThreshold: 10000,
            maxWeightKg: 10,
            codAvailable: true,
            estimatedDays: '1–3 business days',
            active: true,
            sortOrder: 1
         },
         {
            _id: 'ship-2',
            name: 'Fadar Express Standard Domestic',
            zone: 'Islandwide',
            district: 'All Districts',
            city: '',
            methodType: 'courier',
            rate: 450,
            minOrderValue: 0,
            freeShippingThreshold: 10000,
            maxWeightKg: 5,
            codAvailable: true,
            estimatedDays: '1–3 business days',
            active: true,
            sortOrder: 2
         },
         {
            _id: 'ship-3',
            name: 'Colombo Metro Express Rider',
            zone: 'Western Province',
            district: 'Colombo',
            city: 'Colombo',
            methodType: 'district',
            rate: 350,
            minOrderValue: 0,
            freeShippingThreshold: 10000,
            maxWeightKg: 5,
            codAvailable: true,
            estimatedDays: 'Same day / Next morning',
            active: true,
            sortOrder: 3
         }
      ],
      fadarLogs: [],
      expenses: [
         {
            _id: 'exp-101',
            title: 'Meta Instagram Carousel Ads - Dec Drop',
            category: 'Marketing',
            amount: 18500,
            date: daysAgo(3),
            paymentMethod: 'Commercial Bank Card',
            payee: 'Meta Platforms',
            description: 'Targeted awareness & conversion campaign across Western & North Central provinces.',
            actor: 'Latest Smart Admin',
            createdAt: daysAgo(3)
         },
         {
            _id: 'exp-102',
            title: 'Custom Kraft Mailer Polybags & Hangtags',
            category: 'Courier & Packaging',
            amount: 9400,
            date: daysAgo(6),
            paymentMethod: 'Cash',
            payee: 'Lanka Print Packaging',
            description: '1,000 custom matte black garment mailers + satin neck tags.',
            actor: 'Latest Smart Admin',
            createdAt: daysAgo(6)
         }
      ],
      transactions: [
         {
            _id: 'txn-1005',
            transactionNumber: 'TXN-1005',
            orderId: '6751a0000000000000001005',
            orderNumber: '#LS-1005',
            customerName: 'Kaveesha Perera',
            customerEmail: 'kaveesha.p@gmail.com',
            amount: 10700,
            paymentMethod: 'Koko',
            type: 'sale',
            status: 'completed',
            reference: 'KOKO-992104',
            createdAt: daysAgo(0)
         },
         {
            _id: 'txn-1004',
            transactionNumber: 'TXN-1004',
            orderId: '6751a0000000000000001004',
            orderNumber: '#LS-1004',
            customerName: 'Aryan Fernando',
            customerEmail: 'aryan.f@yahoo.com',
            amount: 10900,
            paymentMethod: 'PayHere',
            type: 'sale',
            status: 'completed',
            reference: 'PH-481209',
            createdAt: daysAgo(1)
         }
      ],
      campaigns: [
         {
            _id: 'cmp-101',
            name: 'Holiday Editorial Drop Launch',
            type: 'new_arrival',
            channel: 'Email',
            segmentId: 'seg-vip',
            segmentName: 'High-Value Spenders (LKR 25k+)',
            subject: 'Introducing the 320GSM Mineral Archive - Early Access',
            body: 'Hi {{customer_name}}, explore our latest heavyweight silhouettes before general release.',
            status: 'sent',
            sentAt: daysAgo(2),
            metrics: { recipients: 142, delivered: 139, opens: 86, clicks: 31, conversions: 7, revenue: 64200 },
            createdAt: daysAgo(3)
         }
      ],
      automations: [
         {
            _id: 'auto-1',
            name: 'Auto-Tag High-Value COD Orders',
            trigger: 'new_order',
            conditions: [{ field: 'totalPrice', operator: 'gte', value: '15000' }],
            delayMinutes: 0,
            actions: [{ type: 'add_tag', config: { tag: 'VIP-Priority' } }, { type: 'notify_staff', config: { message: 'High-value order received - confirm sizing before dispatch.' } }],
            enabled: true,
            executions: [{ status: 'success', summary: 'Tagged #LS-1002 as VIP-Priority', executedAt: daysAgo(2) }],
            createdAt: daysAgo(14)
         },
         {
            _id: 'auto-2',
            name: 'Low Stock Alert to Replenishment Team',
            trigger: 'low_stock',
            conditions: [{ field: 'available', operator: 'lte', value: '5' }],
            delayMinutes: 0,
            actions: [{ type: 'create_task', config: { title: 'Prepare Supplier Purchase Order' } }],
            enabled: true,
            executions: [],
            createdAt: daysAgo(10)
         }
      ],
      themes: [
         {
            _id: 'theme-white',
            name: 'Latest Smart White Wave (Live)',
            presetKey: 'white',
            isPublished: true,
            accentColor: '#E53935',
            heroMotto: 'Make it yours.',
            announcementText: 'Free Island-Wide Shipping Above LKR 10,000',
            version: 'v3.2',
            createdAt: daysAgo(10)
         },
         {
            _id: 'theme-crimson',
            name: 'Latest Smart Signature Crimson Wave',
            presetKey: 'crimson',
            isPublished: false,
            accentColor: '#4E0002',
            heroMotto: 'Make it yours.',
            announcementText: 'Free Island-Wide Shipping Above LKR 10,000',
            version: 'v3.2',
            createdAt: daysAgo(10)
         }
      ],
      cmsPages: [
         {
            _id: 'page-about',
            title: 'Anuradhapura Flagship',
            slug: 'about-us',
            content: 'Founded in Anuradhapura near New Bus Stand, Latest Smart brings heavyweight architectural tailoring and interactive 3D shopping island-wide.',
            seoTitle: 'About Latest Smart | Make It Yours',
            seoDescription: 'Contemporary menswear showroom in Anuradhapura & online store across Sri Lanka.',
            isPublished: true,
            createdAt: daysAgo(30)
         }
      ],
      navMenus: [
         {
            _id: 'menu-main',
            handle: 'main-menu',
            title: 'Header Navigation',
            items: [
               { label: 'New Arrivals', url: '/products?category=new-arrivals', linkType: 'collection', children: [] },
               { label: 'Best Sellers', url: '/products?category=best-sellers', linkType: 'collection', children: [] },
               { label: 'T-Shirts', url: '/products?category=t-shirts', linkType: 'collection', children: [] },
               { label: 'Shirts', url: '/products?category=shirts', linkType: 'collection', children: [] },
               { label: 'Showroom', url: '/#showroom', linkType: 'custom', children: [] }
            ]
         },
         {
            _id: 'menu-footer',
            handle: 'footer-menu',
            title: 'Footer Policies',
            items: [
               { label: 'Shipping Policy', url: '/shipping-policy', linkType: 'page', children: [] },
               { label: 'Exchange Policy', url: '/exchange-policy', linkType: 'page', children: [] },
               { label: 'Privacy Policy', url: '/privacy-policy', linkType: 'page', children: [] }
            ]
         }
      ],
      blogPosts: [
         {
            _id: 'post-1',
            title: 'Inside Our 320GSM Heavyweight Jersey Craft',
            slug: '320gsm-heavyweight-jersey-craft',
            excerpt: 'Why yarn density and blind-stitched collars define our signature boxy drape.',
            body: 'Every Latest Smart boxy tee starts with high-twist combed cotton knitted to 320 grams per square meter so the collar locks crisp through decades of wear.',
            coverImage: '/images/products/tee-black.jpg',
            author: 'Design Studio',
            tags: ['Craft', 'Fabrics'],
            status: 'published',
            publishedAt: daysAgo(5),
            createdAt: daysAgo(5)
         }
      ],
      mediaFiles: [
         { _id: 'media-1', filename: 'tee-black.jpg', url: '/images/products/tee-black.jpg', mimeType: 'image/jpeg', sizeBytes: 84200, altText: 'Obsidian 320GSM Boxy Tee' },
         { _id: 'media-2', filename: 'hoodie-crimson.jpg', url: '/images/products/hoodie-crimson.jpg', mimeType: 'image/jpeg', sizeBytes: 91400, altText: 'Crimson Signature Hoodie' }
      ],
      redirects: [
         { _id: 'red-1', fromPath: '/collections/all', toPath: '/products', hits: 42 }
      ],
      domains: [
         { _id: 'dom-1', domain: 'latestsmartclothing.com', isPrimary: true, verified: true, sslStatus: 'SSL Active', redirectToPrimary: false },
         { _id: 'dom-2', domain: 'www.latestsmartclothing.com', isPrimary: false, verified: true, sslStatus: 'SSL Active', redirectToPrimary: true }
      ],
      savedViews: [],
      savedReports: [
         { _id: 'rep-1', name: 'Monthly Net Profit & COGS', category: 'Finance', filters: { range: 'month' }, createdAt: daysAgo(4) },
         { _id: 'rep-2', name: 'Fadar District Delivery Success', category: 'Shipping', filters: { range: 'month', courier: 'Fadar Express' }, createdAt: daysAgo(3) }
      ],
      notificationTemplates: [
         {
            _id: 'tpl-order-confirm',
            key: 'order_confirmation',
            name: 'Order Confirmation',
            channel: 'Email',
            subject: 'Order {{order_number}} Confirmed - Latest Smart',
            body: 'Hi {{customer_name}}, your order {{order_number}} totaling {{total_amount}} is confirmed for delivery to {{delivery_address}}.',
            enabled: true
         },
         {
            _id: 'tpl-dispatch',
            key: 'dispatch_tracking',
            name: 'Fadar Dispatch & Tracking Alert',
            channel: 'WhatsApp',
            subject: 'Parcel Dispatched',
            body: 'Hi {{customer_name}}, order {{order_number}} has shipped via Fadar Express. Tracking: {{tracking_number}} ({{tracking_url}}).',
            enabled: true
         },
         {
            _id: 'tpl-return',
            key: 'return_approval',
            name: 'Return / Exchange Approved',
            channel: 'SMS',
            subject: 'Return Approved',
            body: 'Latest Smart: Your return/exchange for {{order_number}} is approved. Courier pickup scheduled.',
            enabled: true
         }
      ]
   };
}

let cachedDevState = null;

function loadDevState() {
   if (cachedDevState) return cachedDevState;
   try {
      if (fs.existsSync(STATE_FILE)) {
         const raw = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
         cachedDevState = { ...buildDefaultState(), ...raw };
         return cachedDevState;
      }
   } catch (err) {
      console.warn('[ENTERPRISE DEV STORE] Could not parse state file, reinitializing:', err.message);
   }
   cachedDevState = buildDefaultState();
   saveDevState();
   return cachedDevState;
}

function saveDevState() {
   try {
      if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(STATE_FILE, JSON.stringify(cachedDevState, null, 2));
   } catch (err) {
      console.warn('[ENTERPRISE DEV STORE] Persist deferred:', err.message);
   }
}

async function listCollection(key, filter = {}) {
   if (isDevStore()) {
      const state = loadDevState();
      const list = Array.isArray(state[key]) ? [...state[key]] : [];
      return list;
   }
   const Model = MODEL_MAP[key];
   if (!Model) return [];
   return await Model.find(filter).sort('-createdAt').lean();
}

async function createCollectionItem(key, payload, user = null, auditEntity = key) {
   if (isDevStore()) {
      const state = loadDevState();
      const created = {
         ...payload,
         _id: payload._id || `${key.slice(0, 4)}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
         createdAt: payload.createdAt || new Date().toISOString()
      };
      state[key] = state[key] || [];
      state[key].unshift(created);
      saveDevState();
      if (user) {
         await recordAuditLog({ user, action: `${auditEntity}.create`, entity: auditEntity, entityId: created._id, newValue: created }, (e) => {
            state.activityLogs.unshift(e);
            saveDevState();
         });
      }
      return created;
   }
   const Model = MODEL_MAP[key];
   const created = await Model.create(payload);
   if (user) {
      await recordAuditLog({ user, action: `${auditEntity}.create`, entity: auditEntity, entityId: created._id, newValue: payload });
   }
   return created;
}

async function updateCollectionItem(key, id, patch, user = null, auditEntity = key) {
   if (isDevStore()) {
      const state = loadDevState();
      const list = state[key] || [];
      const idx = list.findIndex((item) => item._id === id);
      if (idx === -1) return null;
      const prev = { ...list[idx] };
      list[idx] = { ...list[idx], ...patch, updatedAt: new Date().toISOString() };
      saveDevState();
      if (user) {
         await recordAuditLog({ user, action: `${auditEntity}.update`, entity: auditEntity, entityId: id, previousValue: prev, newValue: list[idx] }, (e) => {
            state.activityLogs.unshift(e);
            saveDevState();
         });
      }
      return list[idx];
   }
   const Model = MODEL_MAP[key];
   const prev = await Model.findById(id).lean();
   if (!prev) return null;
   const updated = await Model.findByIdAndUpdate(id, patch, { new: true, runValidators: true });
   if (user) {
      await recordAuditLog({ user, action: `${auditEntity}.update`, entity: auditEntity, entityId: id, previousValue: prev, newValue: patch });
   }
   return updated;
}

async function deleteCollectionItem(key, id, user = null, auditEntity = key) {
   if (isDevStore()) {
      const state = loadDevState();
      const list = state[key] || [];
      const idx = list.findIndex((item) => item._id === id);
      if (idx === -1) return false;
      const [removed] = list.splice(idx, 1);
      saveDevState();
      if (user) {
         await recordAuditLog({ user, action: `${auditEntity}.delete`, entity: auditEntity, entityId: id, previousValue: removed }, (e) => {
            state.activityLogs.unshift(e);
            saveDevState();
         });
      }
      return true;
   }
   const Model = MODEL_MAP[key];
   const doc = await Model.findById(id);
   if (!doc) return false;
   await doc.deleteOne();
   if (user) {
      await recordAuditLog({ user, action: `${auditEntity}.delete`, entity: auditEntity, entityId: id, previousValue: doc.toObject() });
   }
   return true;
}

/** Ensures every product variant exposes normalized Enterprise apparel fields. */
function normalizeProductVariants(prod) {
   const basePrice = prod.salePrice > 0 ? prod.salePrice : prod.price || 0;
   const baseCost = prod.costPerItem || Math.round(basePrice * 0.45);
   const rawVariants = prod.variants?.length
      ? prod.variants
      : (prod.sizes || ['M']).map((s) => ({ size: s, stock: prod.stock || 0 }));

   return rawVariants.map((v, idx) => {
      const available = Number(v.available !== undefined ? v.available : v.stock || 0);
      return {
         variantId: v.variantId || `${prod._id}-${(v.size || 'OS').toLowerCase()}-${idx + 1}`,
         size: v.size || 'One Size',
         color: v.color || prod.colors?.[0] || 'Default',
         style: v.style || '',
         fit: v.fit || '',
         material: v.material || prod.material || '',
         sku: v.sku || `${prod.sku || String(prod._id).slice(-6).toUpperCase()}-${(v.size || 'OS').toUpperCase()}`,
         barcode: v.barcode || `890${String(prod._id).slice(-5).replace(/[^0-9]/g, '1')}${idx + 10}`,
         price: Number(v.price > 0 ? v.price : basePrice),
         cost: Number(v.cost > 0 ? v.cost : baseCost),
         weight: Number(v.weight || prod.weight || 0.4),
         image: v.image || prod.images?.[0] || '',
         stock: available,
         available,
         reserved: Number(v.reserved || 0),
         committed: Number(v.committed || 0),
         incoming: Number(v.incoming || 0),
         damaged: Number(v.damaged || 0),
         reorderThreshold: Number(v.reorderThreshold !== undefined ? v.reorderThreshold : (prod.reorderThreshold || 5)),
         active: v.active !== false
      };
   });
}

async function getAllProductsNormalized() {
   const prods = isDevStore() ? devStore.getProducts({ status: 'all' }) : await Product.find({}).lean();
   return prods.map((p) => ({
      ...p,
      variants: normalizeProductVariants(p)
   }));
}

async function adjustInventoryWithLedger({ productId, size, variantId, mode = 'adjust', delta = 0, value = 0, reason = 'Manual adjustment', location = 'Anuradhapura Flagship Showroom', type = 'adjustment', referenceType = '', referenceId = '', actor = 'Admin' }) {
   let prod;
   if (isDevStore()) {
      prod = devStore.getProduct(productId);
      if (!prod) throw Object.assign(new Error('Product not found'), { statusCode: 404 });
   } else {
      prod = await Product.findById(productId);
      if (!prod) throw Object.assign(new Error('Product not found'), { statusCode: 404 });
   }

   const variants = normalizeProductVariants(prod);
   const vIdx = variants.findIndex((v) => (variantId && v.variantId === variantId) || (size && v.size === size));
   const target = vIdx !== -1 ? variants[vIdx] : variants[0];
   if (!target) throw Object.assign(new Error('Variant not found'), { statusCode: 404 });

   let actualDelta = Number(delta || 0);
   if (type === 'damaged') {
      const qtyDmg = Math.max(1, Math.abs(actualDelta || Number(value || 1)));
      actualDelta = -Math.min(target.available, qtyDmg);
      target.damaged = Number(target.damaged || 0) + Math.abs(actualDelta);
      target.available = Math.max(0, target.available + actualDelta);
      target.stock = target.available;
   } else if (type === 'sale_reserve' || type === 'exchange_reserve') {
      const qtyRes = Math.max(1, Math.abs(actualDelta || Number(value || 1)));
      if (qtyRes > target.available && !prod.continueSellingOutOfStock) {
         throw Object.assign(new Error(`Insufficient stock for ${prod.name} (${target.size}): ${target.available} available`), { statusCode: 409 });
      }
      actualDelta = -qtyRes;
      target.available = Math.max(0, target.available - qtyRes);
      target.stock = target.available;
      target.reserved = Number(target.reserved || 0) + qtyRes;
   } else if (type === 'sale_release') {
      const qtyRel = Math.max(1, Math.abs(actualDelta || Number(value || 1)));
      actualDelta = qtyRel;
      target.reserved = Math.max(0, Number(target.reserved || 0) - qtyRel);
      target.available = Number(target.available || 0) + qtyRel;
      target.stock = target.available;
   } else if (mode === 'set') {
      const newQty = Math.max(0, Number(value || 0));
      actualDelta = newQty - target.available;
      target.available = newQty;
      target.stock = newQty;
   } else {
      const nextAvail = Math.max(0, target.available + actualDelta);
      actualDelta = nextAvail - target.available;
      target.available = nextAvail;
      target.stock = nextAvail;
   }

   const totalStock = variants.reduce((s, v) => s + Number(v.available || 0), 0);

   if (isDevStore()) {
      devStore.updateProduct(productId, { variants, stock: totalStock });
   } else {
      prod.variants = variants;
      prod.stock = totalStock;
      await prod.save();
   }

   const movement = await createCollectionItem('inventoryMovements', {
      productId: String(productId),
      productName: prod.name,
      variantId: target.variantId,
      sku: target.sku,
      size: target.size,
      color: target.color,
      location,
      type,
      delta: actualDelta,
      availableAfter: target.available,
      referenceType,
      referenceId,
      reason,
      actor
   });

   return { product: isDevStore() ? devStore.getProduct(productId) : prod, variant: target, movement };
}

/** Receive Purchase Order items into inventory; stock ONLY increments here on receipt. */
async function receivePurchaseOrder(poId, receivedItems = [], user = null) {
   const state = isDevStore() ? loadDevState() : null;
   const po = isDevStore()
      ? (state.purchaseOrders || []).find((p) => p._id === poId)
      : await Models.PurchaseOrder.findById(poId);

   if (!po) throw Object.assign(new Error('Purchase order not found'), { statusCode: 404 });
   if (po.status === 'cancelled' || po.status === 'closed') {
      throw Object.assign(new Error(`Cannot receive stock for ${po.status} PO`), { statusCode: 400 });
   }

   for (const rec of receivedItems) {
      const qtyToAdd = Math.max(0, Number(rec.qty || 0));
      if (!qtyToAdd) continue;
      const line = (po.items || []).find((i) => i.productId === rec.productId && i.size === rec.size);
      if (!line) continue;

      const maxReceivable = Math.max(0, Number(line.orderedQty || 0) - Number(line.receivedQty || 0));
      const applied = Math.min(qtyToAdd, maxReceivable);
      if (applied <= 0) continue;

      line.receivedQty = Number(line.receivedQty || 0) + applied;
      await adjustInventoryWithLedger({
         productId: line.productId,
         size: line.size,
         variantId: line.variantId,
         mode: 'adjust',
         delta: applied,
         type: 'po_receive',
         referenceType: 'PO',
         referenceId: po.poNumber,
         reason: `Received from ${po.supplierName} (${po.poNumber})`,
         actor: user?.name || 'Admin'
      });
   }

   const allReceived = (po.items || []).length > 0 && (po.items || []).every((i) => Number(i.receivedQty || 0) >= Number(i.orderedQty || 0));
   const anyReceived = (po.items || []).some((i) => Number(i.receivedQty || 0) > 0);
   po.status = allReceived ? 'received' : (anyReceived ? 'partial' : po.status);

   if (isDevStore()) {
      saveDevState();
   } else {
      await po.save();
   }

   await recordAuditLog({
      user,
      action: 'purchase_order.receive',
      entity: 'PurchaseOrder',
      entityId: po.poNumber,
      newValue: { status: po.status, receivedItems }
   }, state ? (e) => { state.activityLogs.unshift(e); saveDevState(); } : null);

   return po;
}

/** Process linked exchange or refund inspection outcome for a ReturnRequest cleanly. */
async function updateReturnWorkflow(returnId, payload = {}, user = null) {
   const state = isDevStore() ? loadDevState() : null;
   const ret = isDevStore()
      ? (state.returnRequests || []).find((r) => r._id === returnId)
      : await Models.ReturnRequest.findById(returnId);
   if (!ret) throw Object.assign(new Error('Return request not found'), { statusCode: 404 });

   const prevStatus = ret.status;
   if (payload.status) ret.status = payload.status;
   if (payload.assignedStaff !== undefined) ret.assignedStaff = payload.assignedStaff;
   if (payload.description !== undefined) ret.description = payload.description;

   const outcome = payload.inspectionOutcome || (payload.disposition === 'restock' ? 'saleable' : payload.disposition);
   if (outcome && outcome !== ret.inspectionOutcome) {
      ret.inspectionOutcome = outcome;
      ret.disposition = payload.disposition || outcome;
      for (const it of ret.items || []) {
         if (it.productId) {
            await adjustInventoryWithLedger({
               productId: it.productId,
               size: it.size,
               mode: 'adjust',
               delta: outcome === 'saleable' ? Number(it.qty || 1) : 0,
               type: outcome === 'saleable' ? 'return_restock' : 'damaged',
               value: Number(it.qty || 1),
               referenceType: 'Return',
               referenceId: ret.returnNumber,
               reason: `Inspection (${outcome}) for ${ret.returnNumber}`,
               actor: user?.name || 'Admin'
            }).catch(() => {});
         }
      }
   }

   // Create linked exchange order when creating replacement dispatch
   if (payload.createExchangeOrder && !ret.linkedExchangeOrderNumber && !ret.exchangeReplacement?.linkedOrderId) {
      const first = (ret.items || [])[0] || {};
      if (!ret.exchangeReplacement?.productId && first.productId) {
         ret.exchangeReplacement = {
            productId: first.productId,
            name: first.name,
            size: first.exchangeSize || first.size || 'L',
            color: first.exchangeColor || first.color || 'Default',
            price: Number(first.price || 0),
            priceDifference: 0
         };
      }
      const repl = ret.exchangeReplacement;
      if (repl?.productId) {
         const diff = Number(repl.priceDifference || 0);
         await adjustInventoryWithLedger({
            productId: repl.productId,
            size: repl.size || 'M',
            type: 'exchange_reserve',
            delta: -1,
            referenceType: 'Return',
            referenceId: ret.returnNumber,
            reason: `Reserved replacement for ${ret.returnNumber}`,
            actor: user?.name || 'Admin'
         });

         let sourceOrder = null;
         if (isDevStore()) sourceOrder = devStore.findDevOrder(ret.orderId);
         else sourceOrder = await Order.findById(ret.orderId).lean();

         const exchangeOrderPayload = {
            email: ret.customerEmail || sourceOrder?.email || 'exchange@latestsmartclothing.com',
            orderItems: [{ product: repl.productId, name: repl.name, qty: 1, price: Number(repl.price || 0), size: repl.size || 'M', color: repl.color || 'Default' }],
            shippingAddress: sourceOrder?.shippingAddress || { firstName: ret.customerName, address: 'On file', city: 'Colombo', phone: ret.customerPhone || '0764800541' },
            paymentMethod: diff > 0 ? 'COD' : 'Exchange Replacement',
            itemsPrice: Number(repl.price || 0),
            shippingPrice: 0,
            totalPrice: Math.max(0, diff),
            isPaid: diff <= 0,
            isDraft: false,
            channel: 'Exchange Order',
            staffNote: `Linked exchange for ${ret.orderNumber} (${ret.returnNumber})`,
            tags: ['Exchange']
         };

         const createdExchange = isDevStore()
            ? devStore.createAdminOrder(exchangeOrderPayload)
            : await Order.create({ ...exchangeOrderPayload, status: diff <= 0 ? 'paid' : 'pending', financialStatus: diff <= 0 ? 'paid' : 'pending', fulfillmentStatus: 'unfulfilled', returnedFromOrderId: ret.orderId });

         ret.exchangeReplacement.linkedOrderId = createdExchange._id;
         ret.exchangeReplacement.linkedOrderNumber = createdExchange.orderNumber;
         ret.linkedExchangeOrderId = createdExchange._id;
         ret.linkedExchangeOrderNumber = createdExchange.orderNumber;
         ret.status = 'exchange_pending';
      }
   }

   if (isDevStore()) saveDevState();
   else await ret.save();

   await recordAuditLog({
      user,
      action: 'return.update',
      entity: 'ReturnRequest',
      entityId: ret.returnNumber,
      previousValue: { status: prevStatus },
      newValue: { status: ret.status, inspectionOutcome: ret.inspectionOutcome }
   }, state ? (e) => { state.activityLogs.unshift(e); saveDevState(); } : null);

   return ret;
}

function evaluateSegmentForCustomer(cust, segment) {
   const rules = segment.rules || [];
   if (!rules.length) return true;
   const matcher = (rule) => {
      const rawVal = cust[rule.field];
      const target = String(rule.value || '').toLowerCase();
      if (rule.operator === 'gt') return Number(rawVal || 0) > Number(rule.value || 0);
      if (rule.operator === 'gte') return Number(rawVal || 0) >= Number(rule.value || 0);
      if (rule.operator === 'lt') return Number(rawVal || 0) < Number(rule.value || 0);
      if (rule.operator === 'contains') return String(rawVal || '').toLowerCase().includes(target);
      return String(rawVal || '').toLowerCase() === target;
   };
   return segment.matchType === 'any' ? rules.some(matcher) : rules.every(matcher);
}

/** Real financial P&L calculator driven strictly by non-cancelled order transactions + expenses + COGS. */
async function computeFinancialOverview(range = 'all') {
   const orders = isDevStore() ? devStore.getOrders({}) : await Order.find({ status: { $ne: 'draft' } }).lean();
   const expenses = await listCollection('expenses');
   const bills = await listCollection('supplierBills');
   const settlements = await listCollection('codSettlements');
   const products = await getAllProductsNormalized();

   let startMs = 0;
   const now = Date.now();
   if (range === 'today') startMs = new Date().setHours(0, 0, 0, 0);
   else if (range === 'yesterday') startMs = new Date().setHours(0, 0, 0, 0) - 86400000;
   else if (range === 'week') startMs = now - 7 * 86400000;
   else if (range === 'month') startMs = now - 30 * 86400000;

   const validOrders = orders.filter((o) => o.status !== 'draft' && o.status !== 'cancelled' && new Date(o.createdAt).getTime() >= startMs);
   const paidOrders = validOrders.filter((o) => o.isPaid);
   const grossRevenue = paidOrders.reduce((s, o) => s + Number(o.totalPrice || 0), 0);
   const discounts = paidOrders.reduce((s, o) => s + Number(o.discountAmount || 0), 0);
   const refunds = validOrders.reduce((s, o) => s + Number(o.refundedAmount || 0), 0);
   const shippingRevenue = paidOrders.reduce((s, o) => s + Number(o.shippingPrice || 0), 0);
   const taxTotal = paidOrders.reduce((s, o) => s + Number(o.taxPrice || 0), 0);
   const netRevenue = Math.max(0, grossRevenue - refunds);

   // Compute COGS from product variant cost records
   const costMap = new Map();
   products.forEach((p) => {
      const fallbackCost = p.costPerItem > 0 ? p.costPerItem : Math.round((p.salePrice > 0 ? p.salePrice : p.price) * 0.45);
      costMap.set(String(p._id), fallbackCost);
      (p.variants || []).forEach((v) => costMap.set(`${p._id}::${v.size}`, v.cost || fallbackCost));
   });

   let cogs = 0;
   paidOrders.forEach((o) => {
      (o.orderItems || []).forEach((it) => {
         const unitCost = costMap.get(`${it.product}::${it.size}`) || costMap.get(String(it.product)) || Math.round(Number(it.price || 0) * 0.45);
         cogs += unitCost * Number(it.qty || 1);
      });
   });

   const rangeExpenses = expenses.filter((e) => new Date(e.date || e.createdAt).getTime() >= startMs);
   const operatingExpenses = rangeExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);
   const grossProfit = netRevenue - cogs;
   const netProfit = grossProfit - operatingExpenses;

   const outstandingSupplierPayables = bills
      .filter((b) => b.status !== 'paid')
      .reduce((s, b) => s + Math.max(0, Number(b.totalAmount || 0) - Number(b.paidAmount || 0)), 0);

   const codUnsettledOrders = validOrders.filter(
      (o) => (o.paymentMethod === 'COD' || o.paymentMethod === 'Cash on Delivery') && o.codSettlementStatus !== 'settled'
   );
   const codReceivables = codUnsettledOrders.reduce((s, o) => s + Number(o.totalPrice || 0), 0);
   const codSettledTotal = settlements.reduce((s, st) => s + Number(st.actualRemittance || 0), 0);

   return {
      grossRevenue,
      netRevenue,
      discounts,
      refunds,
      shippingRevenue,
      taxTotal,
      cogs,
      grossProfit,
      operatingExpenses,
      netProfit,
      outstandingSupplierPayables,
      codReceivables,
      codSettledTotal,
      expensesByCategory: rangeExpenses.reduce((acc, e) => {
         acc[e.category] = (acc[e.category] || 0) + Number(e.amount || 0);
         return acc;
      }, {})
   };
}

/** Comprehensive KPI + Widget telemetry backing Section 4 Home Dashboard & Section 18 Reports. */
async function computeExtendedDashboard(range = 'all') {
   const base = isDevStore() ? devStore.getDashboardStats(range) : {};
   const orders = isDevStore() ? devStore.getOrders({}) : await Order.find({}).lean();
   const products = await getAllProductsNormalized();
   const customers = isDevStore() ? devStore.getCustomers() : await User.find({ role: 'user' }).lean();
   const state = isDevStore() ? loadDevState() : null;
   const returns = state ? state.returnRequests : await Models.ReturnRequest.find({}).lean();
   const abandoned = state ? state.abandonedCheckouts : await Models.AbandonedCheckout.find({}).lean();
   const settlements = state ? state.codSettlements : await Models.CodSettlement.find({}).lean();
   const finance = await computeFinancialOverview(range);

   const nonDraft = orders.filter((o) => o.status !== 'draft');
   const activeOrders = nonDraft.filter((o) => o.status !== 'cancelled' && o.status !== 'returned');
   const pendingOrdersCount = activeOrders.filter((o) => !o.isPaid && o.status === 'pending').length;
   const awaitingPackingCount = activeOrders.filter((o) => o.fulfillmentStatus !== 'fulfilled' && o.packingStatus !== 'packed').length;
   const awaitingDispatchCount = activeOrders.filter((o) => o.packingStatus === 'packed' && o.fulfillmentStatus !== 'fulfilled').length;
   const inTransitCount = activeOrders.filter((o) => o.status === 'out for delivery').length;
   const deliveredCount = activeOrders.filter((o) => o.isDelivered || o.status === 'delivered' || o.status === 'completed').length;
   const failedDeliveryCount = activeOrders.filter((o) => (o.tags || []).includes('Delivery-Failed')).length;
   const returnsAwaitingApproval = returns.filter((r) => r.status === 'requested' || r.status === 'under_review').length;
   const outOfStockCount = products.filter((p) => Number(p.stock || 0) <= 0).length;

   const repeatCustomers = customers.filter((c) => Number(c.ordersCount || 0) > 1).length;
   const returningCustomerRate = customers.length > 0 ? Number(((repeatCustomers / customers.length) * 100).toFixed(1)) : 0;

   // Group sales by payment method & collection
   const byPaymentMethod = {};
   activeOrders.forEach((o) => {
      const m = o.paymentMethod || 'COD';
      byPaymentMethod[m] = (byPaymentMethod[m] || 0) + Number(o.totalPrice || 0);
   });

   const byDiscountMap = {};
   activeOrders.filter((o) => o.discountCode).forEach((o) => {
      byDiscountMap[o.discountCode] = (byDiscountMap[o.discountCode] || 0) + Number(o.totalPrice || 0);
   });

   // Variant performance + low performing products
   const soldVariantMap = new Map();
   activeOrders.forEach((o) => {
      (o.orderItems || []).forEach((it) => {
         const vk = `${it.name} (${it.size || 'One Size'})`;
         const cur = soldVariantMap.get(vk) || { variant: vk, units: 0, revenue: 0 };
         cur.units += Number(it.qty || 1);
         cur.revenue += Number(it.price || 0) * Number(it.qty || 1);
         soldVariantMap.set(vk, cur);
      });
   });

   // District-level courier performance
   const districtPerf = {};
   nonDraft.forEach((o) => {
      const city = o.shippingAddress?.city || 'Colombo';
      if (!districtPerf[city]) districtPerf[city] = { city, total: 0, delivered: 0, codValue: 0 };
      districtPerf[city].total += 1;
      if (o.isDelivered || o.status === 'delivered' || o.status === 'completed') districtPerf[city].delivered += 1;
      if (o.paymentMethod === 'COD') districtPerf[city].codValue += Number(o.totalPrice || 0);
   });

   const settings = isDevStore() ? devStore.getSettings() : ((await Settings.findOne()) || {});

   return {
      ...base,
      totalSales: finance.grossRevenue,
      grossRevenue: finance.grossRevenue,
      netSales: finance.netRevenue,
      totalDiscounts: finance.discounts,
      refundAmount: finance.refunds,
      cogs: finance.cogs,
      netProfit: finance.netProfit,
      returningCustomerRate,
      pendingOrdersCount,
      awaitingPackingCount,
      awaitingDispatchCount,
      inTransitCount,
      deliveredCount,
      failedDeliveryCount,
      returnsAwaitingApproval,
      outOfStockCount,
      codAwaitingSettlement: finance.codReceivables,
      codSettledTotal: finance.codSettledTotal,
      salesByPaymentMethod: Object.entries(byPaymentMethod).map(([method, amount]) => ({ method, amount })),
      salesByDiscount: Object.entries(byDiscountMap).map(([code, amount]) => ({ code, amount })),
      salesByVariant: Array.from(soldVariantMap.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 6),
      lowPerformingProducts: [...products].sort((a, b) => (a.salesCount || 0) - (b.salesCount || 0)).slice(0, 5),
      recentCustomers: customers.slice(0, 5),
      abandonedCheckouts: abandoned.slice(0, 5),
      recentReturns: returns.slice(0, 5),
      courierDistrictPerformance: Object.values(districtPerf),
      recentActivity: (state ? state.activityLogs : await Models.ActivityLog.find({}).sort('-createdAt').limit(10).lean()).slice(0, 8),
      codSettlements: settlements.slice(0, 5),
      dashboardLayout: settings.dashboardLayout || { hiddenWidgets: [], widgetOrder: [] }
   };
}

/** Unified Global Command Search across Orders, Products, SKUs, Barcodes, Customers, Suppliers, Returns, POs, Tracking, Transactions. */
async function globalSearch(queryStr = '', user = null) {
   const q = String(queryStr || '').trim().toLowerCase();
   if (!q) return [];
   const perms = getEffectivePermissions(user, loadDevState().roles);
   const results = [];

   const orders = isDevStore() ? devStore.getOrders({}) : await Order.find({}).limit(200).lean();
   if (perms.modules?.orders?.view) {
      orders
         .filter((o) =>
            (o.orderNumber || '').toLowerCase().includes(q) ||
            (o.email || '').toLowerCase().includes(q) ||
            (o.trackingNumber || '').toLowerCase().includes(q) ||
            (o.fadar_order_id || '').toLowerCase().includes(q) ||
            (o.shippingAddress?.phone || '').toLowerCase().includes(q) ||
            `${o.shippingAddress?.firstName || ''} ${o.shippingAddress?.lastName || ''}`.toLowerCase().includes(q)
         )
         .slice(0, 6)
         .forEach((o) => results.push({
            category: o.status === 'draft' ? 'Draft Order' : 'Order',
            id: o._id,
            title: `${o.orderNumber} · ${o.shippingAddress?.firstName || o.email}`,
            subtitle: `LKR ${Number(o.totalPrice || 0).toLocaleString()} · ${o.trackingNumber || o.fulfillmentStatus}`,
            to: o.status === 'draft' ? '/admin/orders/drafts' : `/admin/orders?open=${o._id}`
         }));
   }

   const prods = await getAllProductsNormalized();
   if (perms.modules?.products?.view) {
      prods
         .filter((p) =>
            (p.name || '').toLowerCase().includes(q) ||
            (p.sku || '').toLowerCase().includes(q) ||
            (p.barcode || '').toLowerCase().includes(q) ||
            (p.variants || []).some((v) => (v.sku || '').toLowerCase().includes(q) || (v.barcode || '').toLowerCase().includes(q))
         )
         .slice(0, 6)
         .forEach((p) => results.push({
            category: 'Product / SKU',
            id: p._id,
            title: p.name,
            subtitle: `SKU: ${p.sku || p.variants?.[0]?.sku || 'N/A'} · ${p.stock || 0} in stock`,
            to: `/admin/products?q=${encodeURIComponent(p.name)}`
         }));
   }

   const custs = isDevStore() ? devStore.getCustomers() : await User.find({ role: 'user' }).limit(100).lean();
   if (perms.modules?.customers?.view) {
      custs
         .filter((c) => (c.name || '').toLowerCase().includes(q) || (c.email || '').toLowerCase().includes(q) || (c.city || '').toLowerCase().includes(q))
         .slice(0, 4)
         .forEach((c) => results.push({
            category: 'Customer',
            id: c._id,
            title: c.name,
            subtitle: `${c.email} · ${c.city || 'Sri Lanka'}`,
            to: `/admin/users?q=${encodeURIComponent(c.email)}`
         }));
   }

   const [suppliers, pos, returns, txns] = await Promise.all([
      listCollection('suppliers'),
      listCollection('purchaseOrders'),
      listCollection('returnRequests'),
      listCollection('transactions')
   ]);

   suppliers.filter((s) => (s.name || '').toLowerCase().includes(q) || (s.company || '').toLowerCase().includes(q)).slice(0, 3)
      .forEach((s) => results.push({ category: 'Supplier', id: s._id, title: s.name, subtitle: s.company || s.email, to: '/admin/suppliers' }));
   pos.filter((p) => (p.poNumber || '').toLowerCase().includes(q) || (p.supplierName || '').toLowerCase().includes(q)).slice(0, 3)
      .forEach((p) => results.push({ category: 'Purchase Order', id: p._id, title: p.poNumber, subtitle: `${p.supplierName} · ${p.status}`, to: '/admin/purchase-orders' }));
   returns.filter((r) => (r.returnNumber || '').toLowerCase().includes(q) || (r.orderNumber || '').toLowerCase().includes(q)).slice(0, 3)
      .forEach((r) => results.push({ category: 'Return', id: r._id, title: r.returnNumber, subtitle: `${r.orderNumber} · ${r.status}`, to: '/admin/fulfilment/returns' }));
   txns.filter((t) => (t.transactionNumber || '').toLowerCase().includes(q) || (t.orderNumber || '').toLowerCase().includes(q)).slice(0, 3)
      .forEach((t) => results.push({ category: 'Transaction', id: t._id, title: t.transactionNumber, subtitle: `LKR ${Number(t.amount || 0).toLocaleString()} · ${t.paymentMethod}`, to: '/admin/finance/transactions' }));

   return results;
}

module.exports = {
   loadDevState,
   saveDevState,
   listCollection,
   createCollectionItem,
   updateCollectionItem,
   deleteCollectionItem,
   normalizeProductVariants,
   getAllProductsNormalized,
   adjustInventoryWithLedger,
   receivePurchaseOrder,
   updateReturnWorkflow,
   evaluateSegmentForCustomer,
   computeFinancialOverview,
   computeExtendedDashboard,
   globalSearch
};
