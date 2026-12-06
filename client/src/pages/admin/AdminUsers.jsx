import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Edit3, Mail, MapPin, Plus, Shield, Upload, X } from 'lucide-react';
import api from '../../services/api';
import {
   ActionDeleteButton,
   ConfirmDialog,
   DataTableToolbar,
   ShopifyBadge,
   ShopifyCard,
   ShopifyEmptyState,
   ShopifyModal,
   ShopifyPageHeader,
   ShopifyStatCard
} from '../../components/admin/EnterprisePrimitives';
import { downloadCsv, formatDate, formatLkr, parseCsvText } from '../../utils/adminFormatters';

export default function AdminUsers() {
   const navigate = useNavigate();
   const [searchParams] = useSearchParams();
   const [customers, setCustomers] = useState([]);
   const [loading, setLoading] = useState(true);
   const [searchTerm, setSearchTerm] = useState(searchParams.get('q') || '');
   const [tab, setTab] = useState('all');
   const [selectedCustomer, setSelectedCustomer] = useState(null);
   const [editModal, setEditModal] = useState({ open: false, data: null });
   const [deleteTarget, setDeleteTarget] = useState(null);

   const fetchCustomers = async () => {
      setLoading(true);
      try {
         const res = await api.get('/users');
         setCustomers(res.data?.data || []);
      } catch (err) {
         console.error('Error fetching customers:', err);
      } finally {
         setLoading(false);
      }
   };

   useEffect(() => { fetchCustomers(); }, []);

   const openCreate = () => {
      setEditModal({
         open: true,
         data: { name: '', email: '', phone: '', city: 'Colombo', address: '', tags: [], marketingConsent: true, note: '' }
      });
   };

   const openEdit = (c) => {
      setEditModal({
         open: true,
         data: {
            _id: c._id,
            name: c.name || '',
            email: c.email || '',
            phone: c.phone || c.shippingAddress?.phone || '',
            city: c.city || c.shippingAddress?.city || 'Colombo',
            address: c.shippingAddress?.address || c.addresses?.[0]?.address || '',
            tags: c.tags || [],
            tagsText: (c.tags || []).join(', '),
            marketingConsent: Boolean(c.marketingConsent),
            note: c.notes?.[0]?.message || ''
         }
      });
   };

   const handleSaveCustomer = async (e) => {
      e.preventDefault();
      const d = editModal.data;
      const tags = String(d.tagsText ?? (d.tags || []).join(',')).split(',').map((t) => t.trim()).filter(Boolean);
      const payload = {
         name: d.name,
         email: d.email,
         phone: d.phone,
         city: d.city,
         address: d.address,
         tags,
         marketingConsent: d.marketingConsent,
         note: d.note
      };
      try {
         if (d._id) {
            const res = await api.put(`/users/${d._id}`, payload);
            setCustomers((prev) => prev.map((c) => (c._id === d._id ? { ...c, ...res.data.data } : c)));
            if (selectedCustomer?._id === d._id) setSelectedCustomer({ ...selectedCustomer, ...res.data.data });
         } else {
            const res = await api.post('/users', payload);
            setCustomers((prev) => [res.data.data, ...prev]);
         }
         setEditModal({ open: false, data: null });
      } catch (err) {
         alert('Save customer failed: ' + (err.response?.data?.message || err.message));
      }
   };

   const handleCsvImport = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const text = await file.text();
      const parsed = parseCsvText(text);
      for (const row of parsed.slice(0, 50)) {
         if (!row.Email && !row.email) continue;
         try {
            await api.post('/users', {
               name: row.Name || row.name || 'Imported Client',
               email: row.Email || row.email,
               phone: row.Phone || row.phone || '',
               city: row.City || row.city || 'Colombo',
               marketingConsent: true
            });
         } catch (err) {
            console.error(err);
         }
      }
      fetchCustomers();
   };

   const filtered = customers.filter((c) => {
      if (tab === 'repeat' && Number(c.ordersCount || 0) < 2) return false;
      if (tab === 'subscribed' && !c.marketingConsent) return false;
      if (tab === 'vip' && Number(c.totalSpent || 0) < 15000) return false;
      const q = searchTerm.toLowerCase();
      return (
         !q ||
         (c.name || '').toLowerCase().includes(q) ||
         (c.email || '').toLowerCase().includes(q) ||
         (c.phone || '').toLowerCase().includes(q) ||
         (c.city || '').toLowerCase().includes(q)
      );
   });

   return (
      <div className="space-y-5 pb-16">
         <ShopifyPageHeader
            title="Customers"
            subtitle="Manage client directories, saved delivery addresses, tags, marketing opt-ins, and lifetime spend."
            actions={(
               <>
                  <label className="px-3 py-1.5 rounded-lg border border-[#DCDCDC] bg-white text-[12px] font-medium hover:bg-[#F5F5F5] cursor-pointer inline-flex items-center gap-1.5">
                     <Upload size={13} /> Import CSV
                     <input type="file" accept=".csv" className="hidden" onChange={handleCsvImport} />
                  </label>
                  <button type="button" onClick={openCreate} className="px-3.5 py-2 rounded-lg bg-[#008060] hover:bg-[#006E52] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5">
                     <Plus size={14} /> Add customer
                  </button>
               </>
            )}
         />

         <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
            <ShopifyStatCard label="Total Customers" value={customers.length} />
            <ShopifyStatCard label="Repeat Buyers" value={customers.filter((c) => (c.ordersCount || 0) > 1).length} />
            <ShopifyStatCard label="Marketing Subscribed" value={customers.filter((c) => c.marketingConsent).length} />
            <ShopifyStatCard label="VIP (>15k LKR)" value={customers.filter((c) => (c.totalSpent || 0) >= 15000).length} />
         </div>

         <ShopifyCard bodyClassName="p-0 overflow-hidden">
            <DataTableToolbar
               tabs={[
                  { id: 'all', label: 'All Customers', count: customers.length },
                  { id: 'repeat', label: 'Repeat Buyers', count: customers.filter((c) => (c.ordersCount || 0) > 1).length },
                  { id: 'subscribed', label: 'Email/SMS Opt-In', count: customers.filter((c) => c.marketingConsent).length },
                  { id: 'vip', label: 'VIP Clients', count: customers.filter((c) => (c.totalSpent || 0) >= 15000).length }
               ]}
               activeTab={tab}
               onTabChange={setTab}
               searchValue={searchTerm}
               onSearchChange={setSearchTerm}
               searchPlaceholder="Search name, email, phone, or city..."
               onRefresh={fetchCustomers}
               onExportCsv={() => downloadCsv(
                  'customers.csv',
                  ['Name', 'Email', 'Phone', 'City', 'Orders', 'Spent (LKR)', 'Consent', 'Tags'],
                  filtered.map((c) => [c.name, c.email, c.phone || '', c.city || '', c.ordersCount || 0, c.totalSpent || 0, c.marketingConsent ? 'Yes' : 'No', (c.tags || []).join('|')])
               )}
            />

            {loading ? (
               <p className="p-6 text-[12.5px] text-[#616161]">Loading customers...</p>
            ) : filtered.length === 0 ? (
               <ShopifyEmptyState title="No matching customers" description="Add a customer or import a CSV directory." />
            ) : (
               <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[780px]">
                     <thead className="bg-[#FAFAFA] text-[#616161] border-b border-[#EFEFEF]">
                        <tr>
                           <th className="px-4 py-3 font-medium">Customer</th>
                           <th className="px-3 py-3 font-medium">Contact</th>
                           <th className="px-3 py-3 font-medium">Location</th>
                           <th className="px-3 py-3 font-medium">Consent</th>
                           <th className="px-3 py-3 font-medium">Orders</th>
                           <th className="px-3 py-3 font-medium text-right">Amount spent</th>
                           <th className="px-4 py-3 font-medium text-right">Actions</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-[#F0F0F0]">
                        {filtered.map((c) => (
                           <tr key={c._id} onClick={() => setSelectedCustomer(c)} className="hover:bg-[#FAFAFA] cursor-pointer">
                              <td className="px-4 py-3">
                                 <p className="font-semibold text-[#1A1A1A]">{c.name}</p>
                                 {(c.tags || []).length > 0 && (
                                    <div className="flex flex-wrap gap-1 mt-1">
                                       {c.tags.slice(0, 3).map((t) => <ShopifyBadge key={t} dot={false} tone="neutral">{t}</ShopifyBadge>)}
                                    </div>
                                 )}
                              </td>
                              <td className="px-3 py-3 text-[#616161]">
                                 <p>{c.email}</p>
                                 {c.phone && <p className="text-[11px]">{c.phone}</p>}
                              </td>
                              <td className="px-3 py-3 text-[#616161]">{c.city || c.shippingAddress?.city || 'Sri Lanka'}</td>
                              <td className="px-3 py-3">
                                 <ShopifyBadge tone={c.marketingConsent ? 'success' : 'neutral'}>{c.marketingConsent ? 'Subscribed' : 'Unsubscribed'}</ShopifyBadge>
                              </td>
                              <td className="px-3 py-3 font-medium text-[#1A1A1A]">{c.ordersCount || 0}</td>
                              <td className="px-3 py-3 text-right font-semibold text-[#1A1A1A]">{formatLkr(c.totalSpent || 0)}</td>
                              <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                                 <div className="inline-flex items-center gap-1">
                                    <button type="button" onClick={() => openEdit(c)} className="p-1.5 rounded-lg border border-[#DCDCDC] hover:bg-[#F5F5F5]" title="Edit">
                                       <Edit3 size={13} />
                                    </button>
                                    <ActionDeleteButton onClick={() => setDeleteTarget(c)} />
                                 </div>
                              </td>
                           </tr>
                        ))}
                     </tbody>
                  </table>
               </div>
            )}
         </ShopifyCard>

         {selectedCustomer && (
            <div className="fixed inset-0 z-[110] flex justify-end">
               <div className="absolute inset-0 bg-black/40" onClick={() => setSelectedCustomer(null)} />
               <div className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl flex flex-col">
                  <div className="px-5 py-4 border-b border-[#E5E5E5] flex items-center justify-between">
                     <div>
                        <h3 className="text-base font-bold text-[#1A1A1A]">{selectedCustomer.name}</h3>
                        <p className="text-xs text-[#616161]">Customer since {formatDate(selectedCustomer.createdAt)}</p>
                     </div>
                     <button type="button" onClick={() => setSelectedCustomer(null)} className="p-1.5 rounded-lg hover:bg-[#F3F4F6]"><X size={16} /></button>
                  </div>
                  <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
                     <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-[#F7F7F7] border border-[#E5E5E5]">
                        <div>
                           <p className="text-[#616161]">Lifetime Spend</p>
                           <p className="text-base font-bold text-[#1A1A1A] mt-0.5">{formatLkr(selectedCustomer.totalSpent || 0)}</p>
                        </div>
                        <div>
                           <p className="text-[#616161]">Orders Placed</p>
                           <p className="text-base font-bold text-[#1A1A1A] mt-0.5">{selectedCustomer.ordersCount || 0}</p>
                        </div>
                     </div>
                     <div className="space-y-2 border border-[#E5E5E5] rounded-xl p-4">
                        <p className="font-semibold text-[#1A1A1A] flex items-center gap-1.5"><Mail size={14} /> Contact Information</p>
                        <p className="text-[#404040]">{selectedCustomer.email}</p>
                        <p className="text-[#404040]">{selectedCustomer.phone || selectedCustomer.shippingAddress?.phone || 'No phone on file'}</p>
                     </div>
                     <div className="space-y-2 border border-[#E5E5E5] rounded-xl p-4">
                        <p className="font-semibold text-[#1A1A1A] flex items-center gap-1.5"><MapPin size={14} /> Primary Address</p>
                        <p className="text-[#404040]">{selectedCustomer.shippingAddress?.address || selectedCustomer.addresses?.[0]?.address || 'No street saved'}</p>
                        <p className="text-[#404040]">{selectedCustomer.city || selectedCustomer.shippingAddress?.city || 'Sri Lanka'}</p>
                     </div>
                     <div className="space-y-2 border border-[#E5E5E5] rounded-xl p-4">
                        <p className="font-semibold text-[#1A1A1A] flex items-center gap-1.5"><Shield size={14} /> Staff Notes & Tags</p>
                        <p className="text-[#616161]">{selectedCustomer.notes?.[0]?.message || 'No internal staff note recorded.'}</p>
                        <div className="flex flex-wrap gap-1 pt-1">
                           {(selectedCustomer.tags || []).map((t) => <ShopifyBadge key={t} dot={false}>{t}</ShopifyBadge>)}
                        </div>
                     </div>
                  </div>
                  <div className="p-4 border-t border-[#E5E5E5] bg-[#FAFAFA] flex gap-2">
                     <button type="button" onClick={() => openEdit(selectedCustomer)} className="flex-1 py-2 rounded-lg border border-[#DCDCDC] bg-white font-semibold text-xs hover:bg-[#F5F5F5]">Edit Profile</button>
                     <button type="button" onClick={() => navigate(`/admin/orders?q=${encodeURIComponent(selectedCustomer.email)}`)} className="flex-1 py-2 rounded-lg bg-[#1A1A1A] text-white font-semibold text-xs hover:bg-[#333333]">View Orders</button>
                  </div>
               </div>
            </div>
         )}

         <ShopifyModal
            open={editModal.open}
            onClose={() => setEditModal({ open: false, data: null })}
            title={editModal.data?._id ? 'Edit Customer Profile' : 'Add New Customer'}
            footer={(
               <>
                  <button type="button" onClick={() => setEditModal({ open: false, data: null })} className="px-3.5 py-2 rounded-lg border border-[#D4D4D4] text-[12px]">Cancel</button>
                  <button type="button" onClick={handleSaveCustomer} className="px-4 py-2 rounded-lg bg-[#008060] text-white text-[12px] font-semibold">Save Customer</button>
               </>
            )}
         >
            {editModal.data && (
               <form onSubmit={handleSaveCustomer} className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                     <div>
                        <label className="block text-[12px] font-medium mb-1">Full Name</label>
                        <input type="text" value={editModal.data.name} onChange={(e) => setEditModal({ ...editModal, data: { ...editModal.data, name: e.target.value } })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg text-[12.5px]" required />
                     </div>
                     <div>
                        <label className="block text-[12px] font-medium mb-1">Email</label>
                        <input type="email" value={editModal.data.email} onChange={(e) => setEditModal({ ...editModal, data: { ...editModal.data, email: e.target.value } })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg text-[12.5px]" required />
                     </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                     <div>
                        <label className="block text-[12px] font-medium mb-1">Phone</label>
                        <input type="text" value={editModal.data.phone} onChange={(e) => setEditModal({ ...editModal, data: { ...editModal.data, phone: e.target.value } })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg text-[12.5px]" />
                     </div>
                     <div>
                        <label className="block text-[12px] font-medium mb-1">City / District</label>
                        <input type="text" value={editModal.data.city} onChange={(e) => setEditModal({ ...editModal, data: { ...editModal.data, city: e.target.value } })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg text-[12.5px]" />
                     </div>
                  </div>
                  <div>
                     <label className="block text-[12px] font-medium mb-1">Street Address</label>
                     <input type="text" value={editModal.data.address} onChange={(e) => setEditModal({ ...editModal, data: { ...editModal.data, address: e.target.value } })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg text-[12.5px]" />
                  </div>
                  <div>
                     <label className="block text-[12px] font-medium mb-1">Tags (comma separated)</label>
                     <input type="text" value={editModal.data.tagsText ?? ''} onChange={(e) => setEditModal({ ...editModal, data: { ...editModal.data, tagsText: e.target.value } })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg text-[12.5px]" placeholder="VIP, Colombo-Priority" />
                  </div>
                  <div>
                     <label className="block text-[12px] font-medium mb-1">Internal Staff Note</label>
                     <input type="text" value={editModal.data.note} onChange={(e) => setEditModal({ ...editModal, data: { ...editModal.data, note: e.target.value } })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg text-[12.5px]" />
                  </div>
                  <label className="inline-flex items-center gap-2 text-[12.5px] font-medium cursor-pointer">
                     <input type="checkbox" checked={editModal.data.marketingConsent} onChange={(e) => setEditModal({ ...editModal, data: { ...editModal.data, marketingConsent: e.target.checked } })} />
                     Customer agreed to receive email/WhatsApp marketing updates
                  </label>
               </form>
            )}
         </ShopifyModal>

         <ConfirmDialog
            open={Boolean(deleteTarget)}
            onClose={() => setDeleteTarget(null)}
            onConfirm={async () => {
               await api.delete(`/users/${deleteTarget._id}`);
               setCustomers((prev) => prev.filter((c) => c._id !== deleteTarget._id));
               if (selectedCustomer?._id === deleteTarget._id) setSelectedCustomer(null);
               setDeleteTarget(null);
            }}
            title="Remove Customer"
            message={`Permanently delete ${deleteTarget?.name} (${deleteTarget?.email}) from customer registry?`}
         />
      </div>
   );
}
