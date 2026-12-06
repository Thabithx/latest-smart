const express = require('express');
const { protect, admin } = require('../middleware/authMiddleware');
const { requirePermission } = require('../middleware/rbac');
const { loadDevState } = require('../services/enterpriseStore');
const ctrl = require('../controllers/enterpriseController');

const router = express.Router();
const guard = (mod, act = 'view') => requirePermission(mod, act, loadDevState);

// Public Storefront CMS & Active Shipping Rules / Automatic Discounts
router.get('/public/cms', ctrl.getPublicStorefrontCms);

// Protected Admin Enterprise Routes
router.use(protect, admin);

router.get('/search', ctrl.globalSearch);
router.get('/me/permissions', ctrl.getPermissionsMeta);
router.put('/dashboard/layout', guard('dashboard', 'edit'), ctrl.saveDashboardLayout);

// Inventory Ledger & Matrix
router.get('/inventory/matrix', guard('inventory', 'view'), ctrl.getInventoryMatrix);
router.post('/inventory/adjust', guard('sensitive_inventory'), ctrl.adjustInventoryLedger);

// Purchasing & Suppliers
router.get('/suppliers', guard('suppliers', 'view'), ctrl.listRecords('suppliers'));
router.post('/suppliers', guard('suppliers', 'create'), ctrl.createRecord('suppliers', 'Supplier'));
router.put('/suppliers/:id', guard('suppliers', 'edit'), ctrl.updateRecord('suppliers', 'Supplier'));
router.delete('/suppliers/:id', guard('suppliers', 'delete'), ctrl.deleteRecord('suppliers', 'Supplier'));

router.get('/purchase-orders', guard('purchase_orders', 'view'), ctrl.listRecords('purchaseOrders'));
router.post('/purchase-orders', guard('purchase_orders', 'create'), ctrl.createRecord('purchaseOrders', 'PurchaseOrder'));
router.put('/purchase-orders/:id', guard('purchase_orders', 'edit'), ctrl.updateRecord('purchaseOrders', 'PurchaseOrder'));
router.post('/purchase-orders/:id/receive', guard('purchase_orders', 'edit'), ctrl.receivePurchaseOrder);
router.delete('/purchase-orders/:id', guard('purchase_orders', 'delete'), ctrl.deleteRecord('purchaseOrders', 'PurchaseOrder'));

router.get('/supplier-bills', guard('finance', 'view'), ctrl.listRecords('supplierBills'));
router.post('/supplier-bills', guard('finance', 'create'), ctrl.createRecord('supplierBills', 'SupplierBill'));
router.post('/supplier-bills/:id/pay', guard('finance', 'edit'), ctrl.paySupplierBill);
router.delete('/supplier-bills/:id', guard('finance', 'delete'), ctrl.deleteRecord('supplierBills', 'SupplierBill'));

// Sales: Draft Delete, Abandoned Checkouts, Gift Cards, Saved Views
router.delete('/orders/:id', guard('orders', 'delete'), ctrl.deleteDraftOrder);
router.put('/orders/:id/packing', guard('packing', 'edit'), ctrl.updateOrderPacking);
router.put('/orders/:id/tracking-audit', guard('tracking', 'edit'), ctrl.updateManualTrackingAudit);

router.get('/abandoned-checkouts', guard('abandoned', 'view'), ctrl.listRecords('abandonedCheckouts'));
router.post('/abandoned-checkouts', guard('abandoned', 'create'), ctrl.createRecord('abandonedCheckouts', 'AbandonedCheckout'));
router.put('/abandoned-checkouts/:id', guard('abandoned', 'edit'), ctrl.updateRecord('abandonedCheckouts', 'AbandonedCheckout'));
router.delete('/abandoned-checkouts/:id', guard('abandoned', 'delete'), ctrl.deleteRecord('abandonedCheckouts', 'AbandonedCheckout'));

router.get('/gift-cards', guard('gift_cards', 'view'), ctrl.listRecords('giftCards'));
router.post('/gift-cards', guard('gift_cards', 'create'), ctrl.createRecord('giftCards', 'GiftCard'));
router.put('/gift-cards/:id', guard('gift_cards', 'edit'), ctrl.updateRecord('giftCards', 'GiftCard'));
router.delete('/gift-cards/:id', guard('gift_cards', 'delete'), ctrl.deleteRecord('giftCards', 'GiftCard'));

router.get('/saved-views', guard('orders', 'view'), ctrl.listRecords('savedViews'));
router.post('/saved-views', guard('orders', 'create'), ctrl.createRecord('savedViews', 'SavedView'));
router.put('/saved-views/:id', guard('orders', 'edit'), ctrl.updateRecord('savedViews', 'SavedView'));
router.delete('/saved-views/:id', guard('orders', 'delete'), ctrl.deleteRecord('savedViews', 'SavedView'));

// Customer Segments
router.get('/segments', guard('segments', 'view'), ctrl.listRecords('customerSegments'));
router.post('/segments', guard('segments', 'create'), ctrl.createRecord('customerSegments', 'CustomerSegment'));
router.put('/segments/:id', guard('segments', 'edit'), ctrl.updateRecord('customerSegments', 'CustomerSegment'));
router.delete('/segments/:id', guard('segments', 'delete'), ctrl.deleteRecord('customerSegments', 'CustomerSegment'));
router.get('/segments/:id/members', guard('segments', 'view'), ctrl.evaluateSegmentMembers);

// Fulfilment: Returns, Exchanges, Refunds, COD Reconciliation, Shipping Rules, Fadar Logs
router.get('/returns', guard('returns', 'view'), ctrl.listRecords('returnRequests'));
router.post('/returns', guard('returns', 'create'), ctrl.createRecord('returnRequests', 'ReturnRequest'));
router.put('/returns/:id/workflow', guard('returns', 'edit'), ctrl.processReturnWorkflow);
router.delete('/returns/:id', guard('returns', 'delete'), ctrl.deleteRecord('returnRequests', 'ReturnRequest'));

router.get('/refunds', guard('refunds', 'view'), ctrl.listRecords('refundRecords'));
router.post('/refunds', guard('sensitive_refund'), ctrl.createRecord('refundRecords', 'RefundRecord'));

router.get('/cod-settlements', guard('cod', 'view'), ctrl.listRecords('codSettlements'));
router.post('/cod-settlements', guard('cod', 'create'), ctrl.createCodSettlement);
router.put('/cod-settlements/:id', guard('cod', 'edit'), ctrl.updateRecord('codSettlements', 'CodSettlement'));

router.get('/shipping-rules', guard('settings', 'view'), ctrl.listRecords('shippingRules'));
router.post('/shipping-rules', guard('settings', 'edit'), ctrl.createRecord('shippingRules', 'ShippingRule'));
router.put('/shipping-rules/:id', guard('settings', 'edit'), ctrl.updateRecord('shippingRules', 'ShippingRule'));
router.delete('/shipping-rules/:id', guard('settings', 'delete'), ctrl.deleteRecord('shippingRules', 'ShippingRule'));

router.get('/fadar/logs', guard('fadar', 'view'), ctrl.listRecords('fadarLogs'));

// Growth: Marketing Campaigns & Visual Automations
router.get('/campaigns', guard('marketing', 'view'), ctrl.listRecords('campaigns'));
router.post('/campaigns', guard('marketing', 'create'), ctrl.createRecord('campaigns', 'MarketingCampaign'));
router.put('/campaigns/:id', guard('marketing', 'edit'), ctrl.updateRecord('campaigns', 'MarketingCampaign'));
router.post('/campaigns/:id/send', guard('marketing', 'edit'), ctrl.sendCampaign);
router.delete('/campaigns/:id', guard('marketing', 'delete'), ctrl.deleteRecord('campaigns', 'MarketingCampaign'));

router.get('/automations', guard('automations', 'view'), ctrl.listRecords('automations'));
router.post('/automations', guard('automations', 'create'), ctrl.createRecord('automations', 'AutomationRule'));
router.put('/automations/:id', guard('automations', 'edit'), ctrl.updateRecord('automations', 'AutomationRule'));
router.post('/automations/:id/run', guard('automations', 'edit'), ctrl.runAutomationTest);
router.delete('/automations/:id', guard('automations', 'delete'), ctrl.deleteRecord('automations', 'AutomationRule'));

// Finance & Reports
router.get('/finance/overview', guard('finance', 'view'), ctrl.getFinanceOverview);
router.get('/expenses', guard('finance', 'view'), ctrl.listRecords('expenses'));
router.post('/expenses', guard('finance', 'create'), ctrl.createRecord('expenses', 'Expense'));
router.put('/expenses/:id', guard('finance', 'edit'), ctrl.updateRecord('expenses', 'Expense'));
router.delete('/expenses/:id', guard('finance', 'delete'), ctrl.deleteRecord('expenses', 'Expense'));

router.get('/transactions', guard('finance', 'view'), ctrl.listRecords('transactions'));
router.post('/transactions', guard('finance', 'create'), ctrl.createRecord('transactions', 'PaymentTransaction'));

router.get('/reports', guard('reports', 'view'), ctrl.listRecords('savedReports'));
router.post('/reports', guard('reports', 'create'), ctrl.createRecord('savedReports', 'SavedReport'));
router.delete('/reports/:id', guard('reports', 'delete'), ctrl.deleteRecord('savedReports', 'SavedReport'));

// Online Store CMS: Themes, Pages, Navigation, Blog, Files, Redirects, Domains
const cmsCollections = [
   ['themes', 'StoreTheme'],
   ['cms-pages', 'CmsPage', 'cmsPages'],
   ['nav-menus', 'NavMenu', 'navMenus'],
   ['blog-posts', 'BlogPost', 'blogPosts'],
   ['media-files', 'MediaFile', 'mediaFiles'],
   ['redirects', 'UrlRedirect', 'redirects'],
   ['domains', 'DomainRecord', 'domains']
];

cmsCollections.forEach(([routeSlug, entityName, keyOverride]) => {
   const collKey = keyOverride || routeSlug;
   router.get(`/${routeSlug}`, guard('storefront', 'view'), ctrl.listRecords(collKey));
   router.post(`/${routeSlug}`, guard('storefront', 'create'), ctrl.createRecord(collKey, entityName));
   router.put(`/${routeSlug}/:id`, guard('storefront', 'edit'), ctrl.updateRecord(collKey, entityName));
   router.delete(`/${routeSlug}/:id`, guard('storefront', 'delete'), ctrl.deleteRecord(collKey, entityName));
});

// Notification Templates
router.get('/notification-templates', guard('notifications', 'view'), ctrl.listRecords('notificationTemplates'));
router.post('/notification-templates', guard('notifications', 'create'), ctrl.createRecord('notificationTemplates', 'NotificationTemplate'));
router.put('/notification-templates/:id', guard('notifications', 'edit'), ctrl.updateRecord('notificationTemplates', 'NotificationTemplate'));

// Management: Staff, Roles & Permissions, Audit Logs
router.get('/staff', guard('staff', 'view'), ctrl.listStaff);
router.post('/staff', guard('sensitive_staff'), ctrl.createStaff);
router.put('/staff/:id', guard('sensitive_staff'), ctrl.updateStaff);
router.delete('/staff/:id', guard('sensitive_staff'), ctrl.deleteStaff);

router.get('/roles', guard('roles', 'view'), ctrl.listRecords('roles'));
router.post('/roles', guard('roles', 'create'), ctrl.createRecord('roles', 'Role'));
router.put('/roles/:id', guard('roles', 'edit'), ctrl.updateRecord('roles', 'Role'));
router.delete('/roles/:id', guard('roles', 'delete'), ctrl.deleteRecord('roles', 'Role'));

router.get('/activity-logs', guard('logs', 'view'), ctrl.listRecords('activityLogs'));

module.exports = router;
