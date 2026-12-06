import React, { useEffect, useState } from 'react';
import { Plus, Shield, ShieldCheck, Users } from 'lucide-react';
import api from '../../services/api';
import {
   ActionDeleteButton,
   ConfirmDialog,
   DataTableToolbar,
   ShopifyBadge,
   ShopifyCard,
   ShopifyModal,
   ShopifyPageHeader,
   ShopifyStatCard
} from '../../components/admin/EnterprisePrimitives';
import { downloadCsv, formatDate } from '../../utils/adminFormatters';

const MODULE_LIST = [
   'dashboard', 'orders', 'drafts', 'abandoned',
   'products', 'collections', 'inventory', 'suppliers', 'purchase_orders', 'gift_cards',
   'customers', 'segments', 'packing', 'shipments', 'fadar', 'tracking',
   'returns', 'refunds', 'cod', 'discounts', 'marketing', 'automations',
   'analytics', 'reports', 'finance', 'storefront', 'staff', 'roles', 'logs', 'notifications', 'settings'
];

export default function AdminManagement({ mode = 'staff' }) {
   const [staff, setStaff] = useState([]);
   const [roles, setRoles] = useState([]);
   const [logs, setLogs] = useState([]);
   const [loading, setLoading] = useState(true);
   const [search, setSearch] = useState('');
   const [staffModal, setStaffModal] = useState({ open: false, data: { name: '', email: '', password: '', role: 'order_manager', phone: '', status: 'active' } });
   const [roleModal, setRoleModal] = useState({ open: false, role: null });
   const [deleteTarget, setDeleteTarget] = useState(null);

   const loadAll = async () => {
      setLoading(true);
      try {
         const [sRes, rRes, lRes] = await Promise.all([
            api.get('/enterprise/staff').catch(() => ({ data: { data: [] } })),
            api.get('/enterprise/roles').catch(() => ({ data: { data: [] } })),
            api.get('/enterprise/activity-logs').catch(() => ({ data: { data: [] } }))
         ]);
         setStaff(sRes.data?.data || []);
         setRoles(rRes.data?.data || []);
         setLogs(lRes.data?.data || []);
      } catch (err) {
         console.error('Management load error:', err);
      } finally {
         setLoading(false);
      }
   };

   useEffect(() => { loadAll(); }, [mode]);

   const handleSaveStaff = async (e) => {
      e.preventDefault();
      const d = staffModal.data;
      try {
         if (d._id) {
            await api.put(`/enterprise/staff/${d._id}`, d);
         } else {
            await api.post('/enterprise/staff', d);
         }
         setStaffModal({ open: false, data: { name: '', email: '', password: '', role: 'order_manager', phone: '', status: 'active' } });
         loadAll();
      } catch (err) {
         alert('Save staff failed: ' + (err.response?.data?.message || err.message));
      }
   };

   const handleSaveRole = async () => {
      const r = roleModal.role;
      if (!r) return;
      try {
         if (r._id) {
            await api.put(`/enterprise/roles/${r._id}`, r);
         } else {
            await api.post('/enterprise/roles', r);
         }
         setRoleModal({ open: false, role: null });
         loadAll();
      } catch (err) {
         alert('Save role failed: ' + (err.response?.data?.message || err.message));
      }
   };

   const titles = {
      staff: { title: 'Staff Accounts', subtitle: 'Invite store managers, packers, customer care reps, and accountants.' },
      roles: { title: 'Roles & Permissions', subtitle: 'Fine-grained module-level CRUD and sensitive permission matrix enforced server-side.' },
      logs: { title: 'Activity Audit Logs', subtitle: 'Immutable record of staff logins, refunds, inventory adjustments, PO receipts, and setting updates.' }
   }[mode] || { title: 'Management', subtitle: '' };

   return (
      <div className="space-y-5 pb-16">
         <ShopifyPageHeader
            title={titles.title}
            subtitle={titles.subtitle}
            actions={mode === 'staff' ? (
               <button type="button" onClick={() => setStaffModal({ open: true, data: { name: '', email: '', password: 'password123', role: 'order_manager', phone: '', status: 'active' } })} className="px-3.5 py-2 rounded-lg bg-[#008060] text-white text-xs font-semibold inline-flex items-center gap-1.5">
                  <Plus size={14} /> Add Staff Member
               </button>
            ) : mode === 'roles' ? (
               <button
                  type="button"
                  onClick={() => {
                     const modules = {};
                     MODULE_LIST.forEach((m) => { modules[m] = { view: true, create: false, edit: false, delete: false }; });
                     setRoleModal({ open: true, role: { name: '', slug: '', description: '', permissions: { modules, sensitive: {} } } });
                  }}
                  className="px-3.5 py-2 rounded-lg bg-[#008060] text-white text-xs font-semibold inline-flex items-center gap-1.5"
               >
                  <Plus size={14} /> Create Custom Role
               </button>
            ) : null}
         />

         {mode === 'staff' && (
            <>
               <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <ShopifyStatCard label="Total Staff Accounts" value={staff.length} icon={Users} />
                  <ShopifyStatCard label="Active Accounts" value={staff.filter((s) => s.status !== 'suspended').length} />
                  <ShopifyStatCard label="Defined Roles" value={roles.length} icon={Shield} />
               </div>
               <ShopifyCard bodyClassName="p-0 overflow-hidden">
                  <div className="overflow-x-auto">
                     <table className="w-full text-left text-xs min-w-[740px]">
                        <thead className="bg-[#FAFAFA] text-[#616161] border-b border-[#EFEFEF]">
                           <tr>
                              <th className="px-4 py-3">Staff Name</th>
                              <th className="px-3 py-3">Email & Phone</th>
                              <th className="px-3 py-3">Assigned Role</th>
                              <th className="px-3 py-3">Status</th>
                              <th className="px-3 py-3">Last Login</th>
                              <th className="px-4 py-3 text-right">Actions</th>
                           </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F0F0F0]">
                           {loading ? (
                              <tr><td colSpan="6" className="py-8 text-center text-[#616161]">Loading staff directory...</td></tr>
                           ) : staff.map((st) => (
                              <tr key={st._id}>
                                 <td className="px-4 py-3 font-semibold text-[#1A1A1A]">{st.name}</td>
                                 <td className="px-3 py-3 text-[#616161]">{st.email} {st.phone ? `· ${st.phone}` : ''}</td>
                                 <td className="px-3 py-3 capitalize font-medium">{String(st.role || '').replace(/_/g, ' ')}</td>
                                 <td className="px-3 py-3"><ShopifyBadge tone={st.status === 'suspended' ? 'critical' : 'success'}>{st.status || 'active'}</ShopifyBadge></td>
                                 <td className="px-3 py-3 text-[#616161]">{formatDate(st.lastLoginAt, true)}</td>
                                 <td className="px-4 py-3 text-right">
                                    <div className="inline-flex items-center gap-1">
                                       <button type="button" onClick={() => setStaffModal({ open: true, data: { ...st } })} className="px-2.5 py-1 rounded border text-[11px] hover:bg-[#F5F5F5]">Edit</button>
                                       {st.role !== 'owner' && <ActionDeleteButton onClick={() => setDeleteTarget(st)} />}
                                    </div>
                                 </td>
                              </tr>
                           ))}
                        </tbody>
                     </table>
                  </div>
               </ShopifyCard>
            </>
         )}

         {mode === 'roles' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               {roles.map((r) => (
                  <ShopifyCard
                     key={r._id || r.slug}
                     title={r.name}
                     subtitle={r.description}
                     actions={(
                        <button type="button" onClick={() => setRoleModal({ open: true, role: JSON.parse(JSON.stringify(r)) })} className="px-3 py-1 rounded border text-xs font-medium hover:bg-[#F5F5F5]">
                           Configure Matrix
                        </button>
                     )}
                  >
                     <div className="flex flex-wrap gap-1.5 text-[11px]">
                        <ShopifyBadge tone="info">Slug: {r.slug}</ShopifyBadge>
                        {r.isSystem && <ShopifyBadge tone="neutral">System Preset</ShopifyBadge>}
                        {Object.entries(r.permissions?.sensitive || {}).filter(([, val]) => val).map(([k]) => (
                           <ShopifyBadge key={k} tone="warning">{k.replace(/_/g, ' ')}</ShopifyBadge>
                        ))}
                     </div>
                  </ShopifyCard>
               ))}
            </div>
         )}

         {mode === 'logs' && (
            <ShopifyCard bodyClassName="p-0 overflow-hidden">
               <DataTableToolbar
                  searchValue={search}
                  onSearchChange={setSearch}
                  searchPlaceholder="Search staff member, action, entity..."
                  onRefresh={loadAll}
                  onExportCsv={() => downloadCsv('activity-logs.csv', ['Time', 'User', 'Role', 'Action', 'Entity', 'Ref', 'Result'], logs.map((l) => [formatDate(l.createdAt, true), l.userName, l.userRole, l.action, l.entity, l.entityId, l.result]))}
               />
               <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[780px]">
                     <thead className="bg-[#FAFAFA] text-[#616161] border-b border-[#EFEFEF]">
                        <tr>
                           <th className="px-4 py-3">Timestamp</th>
                           <th className="px-3 py-3">Staff Member</th>
                           <th className="px-3 py-3">Action</th>
                           <th className="px-3 py-3">Entity & Reference</th>
                           <th className="px-4 py-3">Outcome</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-[#F0F0F0]">
                        {logs.filter((l) => !search || (l.userName || '').toLowerCase().includes(search.toLowerCase()) || (l.action || '').toLowerCase().includes(search.toLowerCase())).map((l) => (
                           <tr key={l._id}>
                              <td className="px-4 py-2.5 text-[#616161]">{formatDate(l.createdAt, true)}</td>
                              <td className="px-3 py-2.5 font-medium">{l.userName} <span className="text-[#737373] capitalize">({String(l.userRole || '').replace(/_/g, ' ')})</span></td>
                              <td className="px-3 py-2.5 font-mono text-[11px]">{l.action}</td>
                              <td className="px-3 py-2.5">{l.entity} · <span className="text-[#616161]">{l.entityId}</span></td>
                              <td className="px-4 py-2.5"><ShopifyBadge tone={l.result === 'denied' ? 'critical' : 'success'}>{l.result || 'success'}</ShopifyBadge></td>
                           </tr>
                        ))}
                     </tbody>
                  </table>
               </div>
            </ShopifyCard>
         )}

         <ShopifyModal open={staffModal.open} onClose={() => setStaffModal({ open: false, data: { name: '', email: '', password: '', role: 'order_manager', phone: '', status: 'active' } })} title={staffModal.data?._id ? 'Edit Staff Member' : 'Invite Staff Member'} footer={(
            <>
               <button type="button" onClick={() => setStaffModal({ open: false, data: { name: '', email: '', password: '', role: 'order_manager', phone: '', status: 'active' } })} className="px-3.5 py-2 rounded-lg border text-xs">Cancel</button>
               <button type="button" onClick={handleSaveStaff} className="px-4 py-2 rounded-lg bg-[#008060] text-white text-xs font-semibold">Save Account</button>
            </>
         )}>
            <div className="space-y-3">
               <div><label className="block text-xs font-medium mb-1">Full Name</label><input type="text" value={staffModal.data.name} onChange={(e) => setStaffModal({ ...staffModal, data: { ...staffModal.data, name: e.target.value } })} className="w-full px-3 py-2 border rounded-lg" /></div>
               <div className="grid grid-cols-2 gap-3">
                  <div><label className="block text-xs font-medium mb-1">Email</label><input type="email" value={staffModal.data.email} onChange={(e) => setStaffModal({ ...staffModal, data: { ...staffModal.data, email: e.target.value } })} className="w-full px-3 py-2 border rounded-lg" /></div>
                  <div><label className="block text-xs font-medium mb-1">Phone</label><input type="text" value={staffModal.data.phone} onChange={(e) => setStaffModal({ ...staffModal, data: { ...staffModal.data, phone: e.target.value } })} className="w-full px-3 py-2 border rounded-lg" /></div>
               </div>
               {!staffModal.data._id && (
                  <div><label className="block text-xs font-medium mb-1">Temporary Password</label><input type="password" value={staffModal.data.password} onChange={(e) => setStaffModal({ ...staffModal, data: { ...staffModal.data, password: e.target.value } })} className="w-full px-3 py-2 border rounded-lg" /></div>
               )}
               <div className="grid grid-cols-2 gap-3">
                  <div>
                     <label className="block text-xs font-medium mb-1">Assigned Role</label>
                     <select value={staffModal.data.role} onChange={(e) => setStaffModal({ ...staffModal, data: { ...staffModal.data, role: e.target.value } })} className="w-full px-3 py-2 border rounded-lg">
                        <option value="owner">Owner</option>
                        <option value="admin">Administrator</option>
                        <option value="store_manager">Store Manager</option>
                        <option value="order_manager">Order Manager</option>
                        <option value="packing_staff">Packing Staff</option>
                        <option value="customer_care">Customer Care</option>
                        <option value="accountant">Accountant</option>
                        <option value="marketing_staff">Marketing Staff</option>
                     </select>
                  </div>
                  <div>
                     <label className="block text-xs font-medium mb-1">Account Status</label>
                     <select value={staffModal.data.status || 'active'} onChange={(e) => setStaffModal({ ...staffModal, data: { ...staffModal.data, status: e.target.value } })} className="w-full px-3 py-2 border rounded-lg">
                        <option value="active">Active</option>
                        <option value="suspended">Suspended</option>
                     </select>
                  </div>
               </div>
            </div>
         </ShopifyModal>

         <ShopifyModal open={roleModal.open} onClose={() => setRoleModal({ open: false, role: null })} title={`Permissions Matrix · ${roleModal.role?.name || 'New Role'}`} maxWidth="max-w-3xl" footer={(
            <>
               <button type="button" onClick={() => setRoleModal({ open: false, role: null })} className="px-3.5 py-2 rounded-lg border text-xs">Cancel</button>
               <button type="button" onClick={handleSaveRole} className="px-4 py-2 rounded-lg bg-[#008060] text-white text-xs font-semibold inline-flex items-center gap-1"><ShieldCheck size={14} /> Save Permissions</button>
            </>
         )}>
            {roleModal.role && (
               <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                     <div><label className="block text-xs font-medium mb-1">Role Name</label><input type="text" value={roleModal.role.name} onChange={(e) => setRoleModal({ ...roleModal, role: { ...roleModal.role, name: e.target.value } })} className="w-full px-3 py-1.5 border rounded-lg" /></div>
                     <div><label className="block text-xs font-medium mb-1">Description</label><input type="text" value={roleModal.role.description || ''} onChange={(e) => setRoleModal({ ...roleModal, role: { ...roleModal.role, description: e.target.value } })} className="w-full px-3 py-1.5 border rounded-lg" /></div>
                  </div>
                  <div className="max-h-64 overflow-y-auto border rounded-lg">
                     <table className="w-full text-left text-xs">
                        <thead className="bg-[#FAFAFA] border-b sticky top-0">
                           <tr>
                              <th className="py-2 px-3">Module</th>
                              {['view', 'create', 'edit', 'delete'].map((act) => <th key={act} className="py-2 px-2 text-center capitalize">{act}</th>)}
                           </tr>
                        </thead>
                        <tbody className="divide-y">
                           {MODULE_LIST.map((mod) => {
                              const mPerms = roleModal.role.permissions?.modules?.[mod] || { view: false, create: false, edit: false, delete: false };
                              return (
                                 <tr key={mod}>
                                    <td className="py-1.5 px-3 font-medium capitalize">{mod.replace(/_/g, ' ')}</td>
                                    {['view', 'create', 'edit', 'delete'].map((act) => (
                                       <td key={act} className="py-1.5 px-2 text-center">
                                          <input
                                             type="checkbox"
                                             checked={Boolean(mPerms[act])}
                                             onChange={(e) => {
                                                const next = JSON.parse(JSON.stringify(roleModal.role));
                                                next.permissions.modules[mod] = { ...(next.permissions.modules[mod] || {}), [act]: e.target.checked };
                                                setRoleModal({ ...roleModal, role: next });
                                             }}
                                          />
                                       </td>
                                    ))}
                                 </tr>
                              );
                           })}
                        </tbody>
                     </table>
                  </div>
               </div>
            )}
         </ShopifyModal>

         <ConfirmDialog
            open={Boolean(deleteTarget)}
            onClose={() => setDeleteTarget(null)}
            onConfirm={async () => {
               await api.delete(`/enterprise/staff/${deleteTarget._id}`);
               setDeleteTarget(null);
               loadAll();
            }}
            title="Remove Staff Member"
            message={`Revoke admin portal access for ${deleteTarget?.name}?`}
         />
      </div>
   );
}
