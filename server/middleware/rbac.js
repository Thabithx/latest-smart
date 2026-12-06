const { ActivityLog } = require('../models/EnterpriseModels');
const { isDevStore } = require('../config/database');

const ALL_MODULES = [
   'dashboard', 'orders', 'drafts', 'abandoned',
   'products', 'collections', 'inventory', 'suppliers', 'purchase_orders', 'gift_cards',
   'customers', 'segments',
   'packing', 'shipments', 'fadar', 'tracking', 'returns', 'refunds', 'cod',
   'discounts', 'marketing', 'automations',
   'analytics', 'reports', 'finance', 'storefront',
   'staff', 'roles', 'logs', 'notifications', 'settings'
];

const SENSITIVE_ACTIONS = [
   'refund', 'cancel_order', 'change_price', 'adjust_inventory',
   'export_customers', 'view_profit', 'manage_integrations', 'manage_staff'
];

function fullAccessMap(allow = true) {
   const modules = {};
   ALL_MODULES.forEach((m) => {
      modules[m] = { view: allow, create: allow, edit: allow, delete: allow };
   });
   const sensitive = {};
   SENSITIVE_ACTIONS.forEach((s) => { sensitive[s] = allow; });
   return { modules, sensitive };
}

function buildRolePreset(allowedView = [], allowedEdit = [], allowedSensitive = []) {
   const base = fullAccessMap(false);
   allowedView.forEach((m) => {
      if (base.modules[m]) base.modules[m].view = true;
   });
   allowedEdit.forEach((m) => {
      if (base.modules[m]) {
         base.modules[m].view = true;
         base.modules[m].create = true;
         base.modules[m].edit = true;
      }
   });
   allowedSensitive.forEach((s) => {
      base.sensitive[s] = true;
   });
   return base;
}

const DEFAULT_ROLES = [
   {
      _id: 'role-owner',
      name: 'Owner',
      slug: 'owner',
      description: 'Unrestricted store ownership, financials, security, and staff controls.',
      isSystem: true,
      permissions: fullAccessMap(true)
   },
   {
      _id: 'role-admin',
      name: 'Administrator',
      slug: 'admin',
      description: 'Full operational access across catalog, sales, fulfilment, finance, and integrations.',
      isSystem: true,
      permissions: fullAccessMap(true)
   },
   {
      _id: 'role-store-manager',
      name: 'Store Manager',
      slug: 'store_manager',
      description: 'Manages daily store catalogue, orders, inventory, returns, and marketing.',
      isSystem: true,
      permissions: buildRolePreset(
         ALL_MODULES.filter((m) => !['staff', 'roles', 'security'].includes(m)),
         ['orders', 'drafts', 'abandoned', 'products', 'collections', 'inventory', 'suppliers', 'purchase_orders', 'gift_cards', 'customers', 'segments', 'packing', 'shipments', 'fadar', 'tracking', 'returns', 'refunds', 'discounts', 'marketing', 'automations', 'notifications'],
         ['refund', 'cancel_order', 'change_price', 'adjust_inventory', 'view_profit']
      )
   },
   {
      _id: 'role-order-manager',
      name: 'Order Manager',
      slug: 'order_manager',
      description: 'Processes customer orders, draft invoices, Fadar dispatch, and returns.',
      isSystem: true,
      permissions: buildRolePreset(
         ['dashboard', 'orders', 'drafts', 'abandoned', 'customers', 'packing', 'shipments', 'fadar', 'tracking', 'returns', 'refunds', 'notifications'],
         ['orders', 'drafts', 'packing', 'shipments', 'fadar', 'tracking', 'returns'],
         ['cancel_order']
      )
   },
   {
      _id: 'role-packing-staff',
      name: 'Packing Staff',
      slug: 'packing_staff',
      description: 'Handles picking, packing queue, slips, and shipping label preparation.',
      isSystem: true,
      permissions: buildRolePreset(
         ['orders', 'inventory', 'packing', 'shipments', 'fadar', 'tracking', 'notifications'],
         ['packing', 'shipments'],
         []
      )
   },
   {
      _id: 'role-customer-care',
      name: 'Customer Care',
      slug: 'customer_care',
      description: 'Supports customers, returns/exchanges, abandoned checkouts, and tracking updates.',
      isSystem: true,
      permissions: buildRolePreset(
         ['orders', 'drafts', 'abandoned', 'customers', 'segments', 'tracking', 'returns', 'refunds', 'gift_cards', 'notifications'],
         ['customers', 'abandoned', 'returns'],
         ['refund']
      )
   },
   {
      _id: 'role-accountant',
      name: 'Accountant',
      slug: 'accountant',
      description: 'Manages finance ledger, P&L, expenses, COD settlements, and supplier bills.',
      isSystem: true,
      permissions: buildRolePreset(
         ['dashboard', 'orders', 'analytics', 'reports', 'finance', 'cod', 'suppliers', 'purchase_orders', 'refunds', 'notifications'],
         ['finance', 'cod', 'reports'],
         ['view_profit', 'export_customers']
      )
   },
   {
      _id: 'role-marketing-staff',
      name: 'Marketing Staff',
      slug: 'marketing_staff',
      description: 'Manages discounts, campaigns, segments, storefront CMS, blog, and SEO.',
      isSystem: true,
      permissions: buildRolePreset(
         ['dashboard', 'products', 'collections', 'customers', 'segments', 'abandoned', 'discounts', 'marketing', 'automations', 'analytics', 'storefront', 'notifications'],
         ['discounts', 'marketing', 'automations', 'segments', 'storefront'],
         []
      )
   }
];

const STAFF_ROLE_SLUGS = new Set(DEFAULT_ROLES.map((r) => r.slug));

function isStaffRole(role) {
   return STAFF_ROLE_SLUGS.has(role);
}

function getEffectivePermissions(user, customRoles = DEFAULT_ROLES) {
   if (!user) return fullAccessMap(false);
   if (user.role === 'owner' || user.role === 'admin') return fullAccessMap(true);
   const matchedRole = customRoles.find((r) => r.slug === user.role) || DEFAULT_ROLES[0];
   const base = JSON.parse(JSON.stringify(matchedRole.permissions || fullAccessMap(false)));
   if (user.customPermissions?.modules) {
      Object.assign(base.modules, user.customPermissions.modules);
   }
   if (user.customPermissions?.sensitive) {
      Object.assign(base.sensitive, user.customPermissions.sensitive);
   }
   return base;
}

function hasPermission(user, moduleName, action = 'view', customRoles = DEFAULT_ROLES) {
   if (!user || user.status === 'suspended') return false;
   if (user.role === 'owner' || user.role === 'admin') return true;
   const perms = getEffectivePermissions(user, customRoles);
   if (SENSITIVE_ACTIONS.includes(moduleName)) {
      return Boolean(perms.sensitive?.[moduleName]);
   }
   return Boolean(perms.modules?.[moduleName]?.[action]);
}

async function recordAuditLog({ user, action, entity, entityId = '', previousValue = null, newValue = null, result = 'success', ip = '' }, devPushFn = null) {
   const entry = {
      _id: `log-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      userId: user?._id || user?.id || 'system',
      userName: user?.name || user?.email || 'System',
      userRole: user?.role || 'system',
      action,
      entity,
      entityId: String(entityId || ''),
      previousValue,
      newValue,
      result,
      ip,
      createdAt: new Date().toISOString()
   };
   if (isDevStore()) {
      if (typeof devPushFn === 'function') devPushFn(entry);
      return entry;
   }
   try {
      return await ActivityLog.create(entry);
   } catch (err) {
      console.error('[AUDIT LOG WRITE FAILED]:', err.message);
      return entry;
   }
}

/** Express middleware guarding routes by module + action or sensitive key. */
function requirePermission(moduleName, action = 'view', devStateGetter = null) {
   return async (req, res, next) => {
      const roles = devStateGetter ? devStateGetter().roles : DEFAULT_ROLES;
      if (hasPermission(req.user, moduleName, action, roles)) {
         return next();
      }
      await recordAuditLog({
         user: req.user,
         action: `${moduleName}.${action}`,
         entity: moduleName,
         entityId: req.params?.id || '',
         result: 'denied',
         ip: req.ip || ''
      }, devStateGetter ? (entry) => devStateGetter().activityLogs.unshift(entry) : null);

      return res.status(403).json({
         success: false,
         message: `Permission denied: requires ${moduleName} (${action})`
      });
   };
}

module.exports = {
   ALL_MODULES,
   SENSITIVE_ACTIONS,
   DEFAULT_ROLES,
   STAFF_ROLE_SLUGS,
   isStaffRole,
   getEffectivePermissions,
   hasPermission,
   recordAuditLog,
   requirePermission
};
