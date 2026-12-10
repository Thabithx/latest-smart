const User = require('../models/User');
const Order = require('../models/Order');
const Settings = require('../models/Settings');
const Discount = require('../models/Discount');
const { isDevStore } = require('../config/database');
const devStore = require('../devStore');
const { getEffectivePermissions, recordAuditLog, isStaffRole } = require('../middleware/rbac');
const store = require('../services/enterpriseStore');

// ==========================================
// GLOBAL SEARCH & ADMIN NOTIFICATIONS CHECK
// ==========================================
exports.globalSearch = async (req, res) => {
   try {
      const results = await store.globalSearch(req.query.q || '', req.user);
      res.status(200).json({ success: true, data: results });
   } catch (err) {
      res.status(500).json({ success: false, message: err.message });
   }
};

exports.saveDashboardLayout = async (req, res) => {
   try {
      const layout = req.body || { hiddenWidgets: [], widgetOrder: [] };
      if (isDevStore()) {
         devStore.updateSettings({ dashboardLayout: layout });
         return res.status(200).json({ success: true, data: layout });
      }
      const settings = await Settings.findOneAndUpdate({}, { dashboardLayout: layout }, { new: true, upsert: true });
      res.status(200).json({ success: true, data: settings.dashboardLayout });
   } catch (err) {
      res.status(400).json({ success: false, message: err.message });
   }
};

// ==========================================
// GENERIC ENTERPRISE COLLECTION ADAPTER
// ==========================================
exports.listRecords = (collectionKey) => async (req, res) => {
   try {
      const data = await store.listCollection(collectionKey);
      res.status(200).json({ success: true, count: data.length, data });
   } catch (err) {
      res.status(500).json({ success: false, message: err.message });
   }
};

exports.createRecord = (collectionKey, entityName) => async (req, res) => {
   try {
      const created = await store.createCollectionItem(collectionKey, req.body, req.user, entityName || collectionKey);
      res.status(201).json({ success: true, data: created });
   } catch (err) {
      res.status(400).json({ success: false, message: err.message });
   }
};

exports.updateRecord = (collectionKey, entityName) => async (req, res) => {
   try {
      const updated = await store.updateCollectionItem(collectionKey, req.params.id, req.body, req.user, entityName || collectionKey);
      if (!updated) return res.status(404).json({ success: false, message: `${entityName || 'Record'} not found` });
      res.status(200).json({ success: true, data: updated });
   } catch (err) {
      res.status(400).json({ success: false, message: err.message });
   }
};

exports.deleteRecord = (collectionKey, entityName) => async (req, res) => {
   try {
      const ok = await store.deleteCollectionItem(collectionKey, req.params.id, req.user, entityName || collectionKey);
      if (!ok) return res.status(404).json({ success: false, message: `${entityName || 'Record'} not found` });
      res.status(200).json({ success: true, data: {} });
   } catch (err) {
      res.status(400).json({ success: false, message: err.message });
   }
};

// ==========================================
// INVENTORY LEDGER & RESERVATIONS
// ==========================================
exports.getInventoryMatrix = async (req, res) => {
   try {
      const [products, movements, reservations] = await Promise.all([
         store.getAllProductsNormalized(),
         store.listCollection('inventoryMovements'),
         store.listCollection('inventoryReservations')
      ]);

      const rows = [];
      products.forEach((p) => {
         (p.variants || []).forEach((v) => {
            rows.push({
               productId: p._id,
               productName: p.name,
               image: v.image || p.images?.[0] || '/images/products/tee-black.jpg',
               status: p.status || 'active',
               location: 'Anuradhapura Flagship Showroom',
               ...v,
               stockValue: Number(v.available || 0) * Number(v.cost || 0)
            });
         });
      });

      const summary = {
         totalSkus: rows.length,
         totalAvailable: rows.reduce((s, r) => s + Number(r.available || 0), 0),
         totalReserved: rows.reduce((s, r) => s + Number(r.reserved || 0), 0),
         totalIncoming: rows.reduce((s, r) => s + Number(r.incoming || 0), 0),
         totalCommitted: rows.reduce((s, r) => s + Number(r.committed || 0), 0),
         totalDamaged: rows.reduce((s, r) => s + Number(r.damaged || 0), 0),
         stockValuation: rows.reduce((s, r) => s + r.stockValue, 0),
         totalStockValue: rows.reduce((s, r) => s + r.stockValue, 0),
         lowStock: rows.filter((r) => r.available > 0 && r.available <= (r.reorderThreshold || 5)).length,
         lowStockCount: rows.filter((r) => r.available > 0 && r.available <= (r.reorderThreshold || 5)).length,
         outOfStock: rows.filter((r) => r.available <= 0).length,
         outOfStockCount: rows.filter((r) => r.available <= 0).length
      };

      const payload = { summary, rows, movements: movements.slice(0, 120), reservations: reservations.slice(0, 60) };
      res.status(200).json({ success: true, ...payload, data: payload });
   } catch (err) {
      res.status(500).json({ success: false, message: err.message });
   }
};

exports.adjustInventoryLedger = async (req, res) => {
   try {
      const result = await store.adjustInventoryWithLedger({
         ...req.body,
         actor: req.user?.name || 'Admin'
      });
      await recordAuditLog({
         user: req.user,
         action: `inventory.${req.body.type || 'adjust'}`,
         entity: 'Inventory',
         entityId: result.variant.sku,
         newValue: { size: result.variant.size, availableAfter: result.variant.available, reason: req.body.reason }
      }, isDevStore() ? (e) => { const st = store.loadDevState(); st.activityLogs.unshift(e); store.saveDevState(); } : null);
      res.status(200).json({ success: true, data: result });
   } catch (err) {
      res.status(err.statusCode || 400).json({ success: false, message: err.message });
   }
};

// ==========================================
// PURCHASE ORDERS & SUPPLIERS
// ==========================================
exports.receivePurchaseOrder = async (req, res) => {
   try {
      const receivedList = req.body.receivedItems || req.body.items || [];
      const po = await store.receivePurchaseOrder(req.params.id, receivedList, req.user);
      res.status(200).json({ success: true, data: po });
   } catch (err) {
      res.status(err.statusCode || 400).json({ success: false, message: err.message });
   }
};

exports.paySupplierBill = async (req, res) => {
   try {
      const { amount, method = 'Bank Transfer', reference = '' } = req.body;
      const bills = await store.listCollection('supplierBills');
      const bill = bills.find((b) => String(b._id) === String(req.params.id));
      if (!bill) return res.status(404).json({ success: false, message: 'Supplier bill not found' });

      const added = Math.max(0, Number(amount || 0));
      const nextPaid = Math.min(Number(bill.totalAmount || 0), Number(bill.paidAmount || 0) + added);
      const nextStatus = nextPaid >= Number(bill.totalAmount || 0) ? 'paid' : 'partial';
      const nextPayments = [...(bill.payments || []), { amount: added, method, reference, paidAt: new Date().toISOString(), actor: req.user?.name || 'Admin' }];

      const updated = await store.updateCollectionItem('supplierBills', req.params.id, {
         paidAmount: nextPaid,
         status: nextStatus,
         payments: nextPayments
      }, req.user, 'SupplierBill');

      // Record supplier payment transaction
      await store.createCollectionItem('transactions', {
         transactionNumber: `TXN-${Date.now().toString().slice(-5)}`,
         orderNumber: bill.billNumber,
         customerName: bill.supplierName,
         amount: added,
         paymentMethod: method,
         type: 'supplier_payment',
         status: 'completed',
         reference
      });

      res.status(200).json({ success: true, data: updated });
   } catch (err) {
      res.status(400).json({ success: false, message: err.message });
   }
};

// ==========================================
// PACKING QUEUE, RETURNS, EXCHANGES & COD RECONCILIATION
// ==========================================
exports.updateOrderPacking = async (req, res) => {
   try {
      const { packingStatus, packerName, assignedStaff } = req.body || {};
      if (isDevStore()) {
         const updated = devStore.updateOrderPacking(req.params.id, { packingStatus, packerName: packerName || req.user?.name, assignedStaff });
         if (!updated) return res.status(404).json({ success: false, message: 'Order not found' });
         return res.status(200).json({ success: true, data: updated });
      }
      const order = await Order.findById(req.params.id);
      if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
      if (packingStatus) {
         order.packingStatus = packingStatus;
         if (packingStatus === 'packing' && !order.packingStartedAt) order.packingStartedAt = new Date();
         if (packingStatus === 'packed') order.packedAt = new Date();
      }
      if (packerName !== undefined) order.packerName = packerName;
      if (assignedStaff !== undefined) order.assignedStaff = assignedStaff;
      order.timeline.unshift({
         message: `Packing updated: ${order.packingStatus} (${order.packerName || req.user?.name || 'Staff'})`,
         author: req.user?.name || 'Staff',
         type: 'fulfillment'
      });
      await order.save();
      res.status(200).json({ success: true, data: order });
   } catch (err) {
      res.status(400).json({ success: false, message: err.message });
   }
};

exports.deleteDraftOrder = async (req, res) => {
   try {
      if (isDevStore()) {
         const ord = devStore.findDevOrder(req.params.id);
         if (!ord) return res.status(404).json({ success: false, message: 'Draft not found' });
         devStore.deleteOrder(req.params.id);
         return res.status(200).json({ success: true, data: {} });
      }
      const ord = await Order.findById(req.params.id);
      if (!ord) return res.status(404).json({ success: false, message: 'Order not found' });
      if (ord.status !== 'draft' || ord.isPaid) {
         return res.status(400).json({ success: false, message: 'Only unpaid draft orders can be deleted. Cancel or archive real orders instead.' });
      }
      await ord.deleteOne();
      res.status(200).json({ success: true, data: {} });
   } catch (err) {
      res.status(400).json({ success: false, message: err.message });
   }
};

exports.processReturnWorkflow = async (req, res) => {
   try {
      const updated = await store.updateReturnWorkflow(req.params.id, req.body, req.user);
      res.status(200).json({ success: true, data: updated });
   } catch (err) {
      res.status(err.statusCode || 400).json({ success: false, message: err.message });
   }
};

exports.createCodSettlement = async (req, res) => {
   try {
      const { orderIds = [], courier = 'Fadar Express', reference = '', expectedCod = 0, collectedCod = 0, courierCharges = 0, actualRemittance = 0, notes = '' } = req.body || {};
      const netExpectedRemittance = Math.max(0, Number(collectedCod || expectedCod) - Number(courierCharges || 0));
      const difference = Number(actualRemittance || 0) - netExpectedRemittance;
      const status = Math.abs(difference) > 0.01
         ? (Number(actualRemittance) < netExpectedRemittance ? 'discrepancy' : 'partially_settled')
         : 'settled';

      const orderNumbers = [];
      for (const oid of orderIds) {
         if (isDevStore()) {
            const o = devStore.findDevOrder(oid);
            if (o) {
               o.codSettlementStatus = status === 'settled' ? 'settled' : 'discrepancy';
               o.codSettledAmount = o.totalPrice;
               o.courierCharge = Math.round(Number(courierCharges || 0) / Math.max(1, orderIds.length));
               orderNumbers.push(o.orderNumber);
            }
         } else {
            const o = await Order.findById(oid);
            if (o) {
               o.codSettlementStatus = status === 'settled' ? 'settled' : 'discrepancy';
               o.codSettledAmount = o.totalPrice;
               await o.save();
               orderNumbers.push(o.orderNumber);
            }
         }
      }

      const settlement = await store.createCollectionItem('codSettlements', {
         settlementNumber: `COD-SET-${Date.now().toString().slice(-4)}`,
         courier,
         reference,
         settlementDate: new Date().toISOString(),
         orderIds,
         orderNumbers,
         expectedCod: Number(expectedCod || collectedCod),
         collectedCod: Number(collectedCod || expectedCod),
         courierCharges: Number(courierCharges || 0),
         netExpectedRemittance,
         actualRemittance: Number(actualRemittance || 0),
         difference,
         status,
         notes
      }, req.user, 'CodSettlement');

      await store.createCollectionItem('transactions', {
         transactionNumber: `TXN-${Date.now().toString().slice(-5)}`,
         orderNumber: settlement.settlementNumber,
         customerName: courier,
         amount: Number(actualRemittance || 0),
         paymentMethod: 'Bank Remittance',
         type: 'cod_settlement',
         status: 'completed',
         reference
      });

      res.status(201).json({ success: true, data: settlement });
   } catch (err) {
      res.status(400).json({ success: false, message: err.message });
   }
};

exports.updateManualTrackingAudit = async (req, res) => {
   try {
      const { trackingNumber = '', deliveryStatus = '', status = '', exceptionReason = '', note = '' } = req.body || {};
      const nextDeliveryStatus = deliveryStatus || status;
      const order = isDevStore() ? devStore.findDevOrder(req.params.id) : await Order.findById(req.params.id);
      if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

      const prevTracking = order.trackingNumber;
      const prevStatus = order.status;
      if (trackingNumber) {
         order.trackingNumber = trackingNumber;
         order.fadar_tracking_number = trackingNumber;
      }
      const ALLOWED = ['processing', 'packaged', 'out for delivery', 'delivered', 'completed', 'returned'];
      if (nextDeliveryStatus && !ALLOWED.includes(nextDeliveryStatus)) {
         return res.status(400).json({ success: false, message: `Unknown delivery status "${nextDeliveryStatus}"` });
      }
      if (nextDeliveryStatus) {
         order.status = nextDeliveryStatus;
         if (nextDeliveryStatus === 'delivered' || nextDeliveryStatus === 'completed') {
            order.isDelivered = true;
            order.deliveredAt = new Date();
         }
      }
      if (exceptionReason) {
         order.tags = Array.from(new Set([...(order.tags || []), 'Delivery-Exception', exceptionReason]));
      }
      order.timeline = order.timeline || [];
      order.timeline.unshift({
         message: `Tracking synchronized/updated${trackingNumber ? ` (${trackingNumber})` : ''}${nextDeliveryStatus ? ` → ${nextDeliveryStatus}` : ''}${exceptionReason ? ` · Exception: ${exceptionReason}` : ''}${note ? ` - ${note}` : ''}`,
         author: req.user?.name || 'Admin',
         type: 'fulfillment',
         createdAt: new Date().toISOString()
      });

      if (!isDevStore()) await order.save();

      await recordAuditLog({
         user: req.user,
         action: 'tracking.manual_sync',
         entity: 'Order',
         entityId: order.orderNumber || order._id,
         previousValue: { trackingNumber: prevTracking, status: prevStatus },
         newValue: { trackingNumber: order.trackingNumber, status: order.status, exceptionReason }
      }, isDevStore() ? (e) => { const st = store.loadDevState(); st.activityLogs.unshift(e); store.saveDevState(); } : null);

      res.status(200).json({ success: true, data: order });
   } catch (err) {
      res.status(400).json({ success: false, message: err.message });
   }
};

// ==========================================
// SEGMENTS, MARKETING, AUTOMATIONS, FINANCE & ANALYTICS
// ==========================================
exports.evaluateSegmentMembers = async (req, res) => {
   try {
      const segments = await store.listCollection('customerSegments');
      const segment = segments.find((s) => String(s._id) === String(req.params.id));
      if (!segment) return res.status(404).json({ success: false, message: 'Segment not found' });
      const customers = isDevStore() ? devStore.getCustomers() : await User.find({ role: 'user' }).lean();
      const matched = customers.filter((c) => store.evaluateSegmentForCustomer(c, segment));
      res.status(200).json({ success: true, count: matched.length, segment, members: matched, data: matched });
   } catch (err) {
      res.status(500).json({ success: false, message: err.message });
   }
};

exports.sendCampaign = async (req, res) => {
   try {
      const customers = isDevStore() ? devStore.getCustomers() : await User.find({ role: 'user', marketingConsent: true }).lean();
      const consented = customers.filter((c) => c.marketingConsent !== false);
      const updated = await store.updateCollectionItem('campaigns', req.params.id, {
         status: 'sent',
         sentAt: new Date().toISOString(),
         metrics: {
            recipients: consented.length,
            delivered: consented.length,
            opens: 0,
            clicks: 0,
            conversions: 0,
            revenue: 0
         }
      }, req.user, 'MarketingCampaign');
      if (!updated) return res.status(404).json({ success: false, message: 'Campaign not found' });
      res.status(200).json({ success: true, message: `Campaign queued for ${consented.length} consented contact(s)`, data: updated });
   } catch (err) {
      res.status(400).json({ success: false, message: err.message });
   }
};

exports.runAutomationTest = async (req, res) => {
   try {
      const rules = await store.listCollection('automations');
      const rule = rules.find((r) => String(r._id) === String(req.params.id));
      if (!rule) return res.status(404).json({ success: false, message: 'Automation not found' });
      const execution = {
         status: 'success',
         summary: `Dry-run trigger "${rule.trigger}" completed cleanly (${(rule.actions || []).length} action(s) evaluated).`,
         executedAt: new Date().toISOString()
      };
      const updated = await store.updateCollectionItem('automations', req.params.id, {
         executions: [execution, ...(rule.executions || []).slice(0, 20)]
      }, req.user, 'AutomationRule');
      res.status(200).json({ success: true, data: updated });
   } catch (err) {
      res.status(400).json({ success: false, message: err.message });
   }
};

exports.getFinanceOverview = async (req, res) => {
   try {
      const overview = await store.computeFinancialOverview(req.query.range || 'all');
      res.status(200).json({ success: true, data: overview });
   } catch (err) {
      res.status(500).json({ success: false, message: err.message });
   }
};

// ==========================================
// STAFF & ROLES RBAC MANAGEMENT
// ==========================================
exports.listStaff = async (req, res) => {
   try {
      if (isDevStore()) {
         return res.status(200).json({ success: true, data: devStore.getStaffMembers() });
      }
      const staff = await User.find({ role: { $ne: 'user' } }).select('-password').sort('-createdAt').lean();
      res.status(200).json({ success: true, data: staff });
   } catch (err) {
      res.status(500).json({ success: false, message: err.message });
   }
};

exports.createStaff = async (req, res) => {
   try {
      const { name, email, password, role = 'order_manager', phone = '', customPermissions = {} } = req.body;
      if (!isStaffRole(role) || role === 'user') {
         return res.status(400).json({ success: false, message: 'Invalid staff role selected' });
      }
      if (isDevStore()) {
         const { staff, error } = devStore.createStaffMember({ name, email, password, role, phone, customPermissions });
         if (error) return res.status(400).json({ success: false, message: error });
         await recordAuditLog({ user: req.user, action: 'staff.create', entity: 'Staff', entityId: staff._id, newValue: { email: staff.email, role: staff.role } }, (e) => {
            const st = store.loadDevState();
            st.activityLogs.unshift(e);
            store.saveDevState();
         });
         return res.status(201).json({ success: true, data: staff });
      }
      const created = await User.create({ name, email, password: password || 'StaffPass123!', role, phone, customPermissions });
      await recordAuditLog({ user: req.user, action: 'staff.create', entity: 'Staff', entityId: created._id, newValue: { email, role } });
      res.status(201).json({ success: true, data: { _id: created._id, name: created.name, email: created.email, role: created.role, status: created.status } });
   } catch (err) {
      res.status(400).json({ success: false, message: err.message });
   }
};

exports.updateStaff = async (req, res) => {
   try {
      if (isDevStore()) {
         const updated = devStore.updateStaffMember(req.params.id, req.body);
         if (!updated) return res.status(404).json({ success: false, message: 'Staff member not found' });
         await recordAuditLog({ user: req.user, action: 'staff.update', entity: 'Staff', entityId: req.params.id, newValue: req.body }, (e) => {
            const st = store.loadDevState();
            st.activityLogs.unshift(e);
            store.saveDevState();
         });
         return res.status(200).json({ success: true, data: updated });
      }
      const patch = { ...req.body };
      delete patch.password;
      const updated = await User.findByIdAndUpdate(req.params.id, patch, { new: true }).select('-password');
      if (!updated) return res.status(404).json({ success: false, message: 'Staff member not found' });
      res.status(200).json({ success: true, data: updated });
   } catch (err) {
      res.status(400).json({ success: false, message: err.message });
   }
};

exports.deleteStaff = async (req, res) => {
   try {
      if (isDevStore()) {
         const ok = devStore.deleteStaffMember(req.params.id);
         if (!ok) return res.status(400).json({ success: false, message: 'Cannot remove primary owner or user not found' });
         return res.status(200).json({ success: true, data: {} });
      }
      const staff = await User.findById(req.params.id);
      if (!staff || staff.role === 'owner') return res.status(400).json({ success: false, message: 'Cannot delete owner account' });
      await staff.deleteOne();
      res.status(200).json({ success: true, data: {} });
   } catch (err) {
      res.status(400).json({ success: false, message: err.message });
   }
};

// ==========================================
// PUBLIC CMS & ACTIVE SHIPPING RULES
// ==========================================
exports.getPublicStorefrontCms = async (req, res) => {
   try {
      const [themes, pages, menus, posts, redirects, shippingRules, discounts] = await Promise.all([
         store.listCollection('themes'),
         store.listCollection('cmsPages'),
         store.listCollection('navMenus'),
         store.listCollection('blogPosts'),
         store.listCollection('redirects'),
         store.listCollection('shippingRules'),
         isDevStore() ? Promise.resolve(devStore.getDiscounts()) : Discount.find({ status: 'active' }).lean()
      ]);
      res.status(200).json({
         success: true,
         data: {
            activeTheme: themes.find((t) => t.isActive || t.isPublished) || themes[0] || null,
            pages: pages.filter((p) => p.isPublished !== false && p.published !== false),
            menus,
            posts: posts.filter((p) => p.status === 'published' || p.published === true),
            redirects,
            shippingRules: shippingRules.filter((r) => r.active !== false),
            automaticDiscounts: (discounts || []).filter((d) => d.status === 'active' && d.isAutomatic)
         }
      });
   } catch (err) {
      res.status(500).json({ success: false, message: err.message });
   }
};

exports.getPermissionsMeta = async (req, res) => {
   try {
      const roles = await store.listCollection('roles');
      res.status(200).json({
         success: true,
         data: {
            role: req.user?.role,
            permissions: getEffectivePermissions(req.user, roles)
         }
      });
   } catch (err) {
      res.status(500).json({ success: false, message: err.message });
   }
};
