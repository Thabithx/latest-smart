import React, { useEffect, useState } from 'react';
import { Check, Copy, Edit3, Percent, Plus, Sparkles } from 'lucide-react';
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
import { downloadCsv } from '../../utils/adminFormatters';

export default function AdminDiscounts() {
   const [discounts, setDiscounts] = useState([]);
   const [categories, setCategories] = useState([]);
   const [loading, setLoading] = useState(true);
   const [tab, setTab] = useState('all');
   const [search, setSearch] = useState('');
   const [modalOpen, setModalOpen] = useState(false);
   const [editing, setEditing] = useState(null);
   const [copiedId, setCopiedId] = useState('');
   const [deleteTarget, setDeleteTarget] = useState(null);
   const [form, setForm] = useState({
      code: '',
      title: '',
      type: 'percentage',
      value: 10,
      minOrderAmount: 0,
      minQuantity: 0,
      buyQty: 2,
      getQty: 1,
      usageLimit: 0,
      isAutomatic: false,
      combinable: false,
      eligibleCollectionIds: []
   });

   const fetchAll = async () => {
      setLoading(true);
      try {
         const [dRes, cRes] = await Promise.all([
            api.get('/discounts'),
            api.get('/categories').catch(() => ({ data: { data: [] } }))
         ]);
         setDiscounts(dRes.data?.data || []);
         setCategories(cRes.data?.data || []);
      } catch (err) {
         console.error('Failed loading discounts:', err);
      } finally {
         setLoading(false);
      }
   };

   useEffect(() => { fetchAll(); }, []);

   const openCreate = () => {
      setEditing(null);
      setForm({
         code: '', title: '', type: 'percentage', value: 10,
         minOrderAmount: 0, minQuantity: 0, buyQty: 2, getQty: 1,
         usageLimit: 0, isAutomatic: false, combinable: false, eligibleCollectionIds: []
      });
      setModalOpen(true);
   };

   const openEdit = (d) => {
      setEditing(d);
      setForm({
         code: d.code || '',
         title: d.title || '',
         type: d.type || 'percentage',
         value: d.value || 0,
         minOrderAmount: d.minOrderAmount || 0,
         minQuantity: d.minQuantity || 0,
         buyQty: d.buyQty || 2,
         getQty: d.getQty || 1,
         usageLimit: d.usageLimit || 0,
         isAutomatic: Boolean(d.isAutomatic),
         combinable: Boolean(d.combinable),
         eligibleCollectionIds: d.eligibleCollectionIds || []
      });
      setModalOpen(true);
   };

   const handleSave = async (e) => {
      e.preventDefault();
      const payload = {
         ...form,
         code: form.code.trim().toUpperCase() || `AUTO${Date.now().toString().slice(-4)}`,
         value: Number(form.value || 0),
         minOrderAmount: Number(form.minOrderAmount || 0),
         minQuantity: Number(form.minQuantity || 0),
         buyQty: Number(form.buyQty || 1),
         getQty: Number(form.getQty || 1),
         usageLimit: Number(form.usageLimit || 0),
         appliesTo: form.eligibleCollectionIds?.length ? `${form.eligibleCollectionIds.length} collection(s)` : 'Entire store'
      };
      try {
         if (editing) {
            await api.put(`/discounts/${editing._id}`, payload);
         } else {
            await api.post('/discounts', payload);
         }
         setModalOpen(false);
         fetchAll();
      } catch (err) {
         alert('Save discount failed: ' + (err.response?.data?.message || err.message));
      }
   };

   const toggleStatus = async (disc) => {
      const next = disc.status === 'active' ? 'disabled' : 'active';
      try {
         await api.put(`/discounts/${disc._id}`, { status: next });
         setDiscounts((p) => p.map((d) => (d._id === disc._id ? { ...d, status: next } : d)));
      } catch (err) {
         console.error(err);
      }
   };

   const filtered = discounts.filter((d) => {
      if (tab === 'active' && d.status !== 'active') return false;
      if (tab === 'automatic' && !d.isAutomatic) return false;
      if (tab === 'disabled' && d.status !== 'disabled') return false;
      const q = search.toLowerCase();
      return !q || (d.code || '').toLowerCase().includes(q) || (d.title || '').toLowerCase().includes(q);
   });

   return (
      <div className="space-y-5 pb-16">
         <ShopifyPageHeader
            title="Discounts"
            subtitle="Create promo codes, automatic cart promotions, free shipping thresholds, and Buy X Get Y offers."
            actions={(
               <button type="button" onClick={openCreate} className="px-3.5 py-2 rounded-lg bg-[#008060] hover:bg-[#006E52] text-white text-xs font-semibold inline-flex items-center gap-1.5">
                  <Plus size={14} /> Create discount
               </button>
            )}
         />

         <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <ShopifyStatCard label="Active Promotions" value={discounts.filter((d) => d.status === 'active').length} icon={Percent} />
            <ShopifyStatCard label="Automatic Cart Rules" value={discounts.filter((d) => d.isAutomatic).length} icon={Sparkles} />
            <ShopifyStatCard label="Total Redemptions" value={discounts.reduce((s, d) => s + Number(d.usageCount || 0), 0)} />
         </div>

         <ShopifyCard bodyClassName="p-0 overflow-hidden">
            <DataTableToolbar
               tabs={[
                  { id: 'all', label: 'All Discounts', count: discounts.length },
                  { id: 'active', label: 'Active', count: discounts.filter((d) => d.status === 'active').length },
                  { id: 'automatic', label: 'Automatic', count: discounts.filter((d) => d.isAutomatic).length },
                  { id: 'disabled', label: 'Disabled', count: discounts.filter((d) => d.status === 'disabled').length }
               ]}
               activeTab={tab}
               onTabChange={setTab}
               searchValue={search}
               onSearchChange={setSearch}
               searchPlaceholder="Search discount code or campaign title..."
               onRefresh={fetchAll}
               onExportCsv={() => downloadCsv('discounts.csv', ['Code', 'Title', 'Type', 'Value', 'Used', 'Status'], filtered.map((d) => [d.code, d.title, d.type, d.value, d.usageCount || 0, d.status]))}
            />

            {loading ? (
               <p className="p-6 text-xs text-[#616161]">Loading discounts...</p>
            ) : filtered.length === 0 ? (
               <ShopifyEmptyState title="No discounts configured" />
            ) : (
               <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[780px]">
                     <thead className="bg-[#FAFAFA] text-[#616161] border-b border-[#EFEFEF]">
                        <tr>
                           <th className="px-4 py-3 font-medium">Title & Code</th>
                           <th className="px-3 py-3 font-medium">Method</th>
                           <th className="px-3 py-3 font-medium">Offer Summary</th>
                           <th className="px-3 py-3 font-medium">Eligibility</th>
                           <th className="px-3 py-3 font-medium">Used</th>
                           <th className="px-3 py-3 font-medium">Status</th>
                           <th className="px-4 py-3 font-medium text-right">Actions</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-[#F0F0F0]">
                        {filtered.map((d) => (
                           <tr key={d._id} className="hover:bg-[#FAFAFA]">
                              <td className="px-4 py-3">
                                 <div className="flex items-center gap-2">
                                    <span className="font-mono font-bold text-[#1A1A1A] bg-[#F3F4F6] px-2 py-0.5 rounded">{d.code}</span>
                                    <button
                                       type="button"
                                       onClick={() => { navigator.clipboard?.writeText(d.code); setCopiedId(d._id); setTimeout(() => setCopiedId(''), 1200); }}
                                       className="text-[#737373] hover:text-[#1A1A1A]"
                                    >
                                       {copiedId === d._id ? <Check size={12} className="text-[#008060]" /> : <Copy size={12} />}
                                    </button>
                                 </div>
                                 <p className="text-[11px] text-[#616161] mt-0.5">{d.title}</p>
                              </td>
                              <td className="px-3 py-3">
                                 <ShopifyBadge tone={d.isAutomatic ? 'info' : 'neutral'}>{d.isAutomatic ? 'Automatic' : 'Promo Code'}</ShopifyBadge>
                              </td>
                              <td className="px-3 py-3 font-medium text-[#1A1A1A]">
                                 {d.type === 'percentage' && `${d.value}% off`}
                                 {d.type === 'fixed_amount' && `LKR ${Number(d.value || 0).toLocaleString()} off`}
                                 {d.type === 'free_shipping' && 'Free Express Courier'}
                                 {d.type === 'buy_x_get_y' && `Buy ${d.buyQty || 2} Get ${d.getQty || 1} Free`}
                              </td>
                              <td className="px-3 py-3 text-[#616161]">{d.appliesTo || 'Entire order'}{d.minOrderAmount > 0 ? ` · Min ${Number(d.minOrderAmount).toLocaleString()}` : ''}</td>
                              <td className="px-3 py-3">{d.usageCount || 0}{d.usageLimit > 0 ? ` / ${d.usageLimit}` : ''}</td>
                              <td className="px-3 py-3">
                                 <button type="button" onClick={() => toggleStatus(d)}>
                                    <ShopifyBadge tone={d.status === 'active' ? 'success' : 'neutral'}>{d.status}</ShopifyBadge>
                                 </button>
                              </td>
                              <td className="px-4 py-3 text-right">
                                 <div className="inline-flex items-center gap-1">
                                    <button type="button" onClick={() => openEdit(d)} className="p-1.5 rounded border border-[#DCDCDC] hover:bg-[#F5F5F5]"><Edit3 size={12} /></button>
                                    <ActionDeleteButton onClick={() => setDeleteTarget(d)} />
                                 </div>
                              </td>
                           </tr>
                        ))}
                     </tbody>
                  </table>
               </div>
            )}
         </ShopifyCard>

         <ShopifyModal
            open={modalOpen}
            onClose={() => setModalOpen(false)}
            title={editing ? `Edit Discount · ${editing.code}` : 'Create Discount'}
            footer={(
               <>
                  <button type="button" onClick={() => setModalOpen(false)} className="px-3.5 py-2 rounded-lg border text-[12px]">Cancel</button>
                  <button type="button" onClick={handleSave} className="px-4 py-2 rounded-lg bg-[#008060] text-white text-[12px] font-semibold">Save Discount</button>
               </>
            )}
         >
            <form onSubmit={handleSave} className="space-y-3">
               <div className="grid grid-cols-2 gap-3">
                  <div>
                     <label className="block text-[12px] font-medium mb-1">Code</label>
                     <input type="text" required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="BUY2GET1" className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg font-mono" />
                  </div>
                  <div>
                     <label className="block text-[12px] font-medium mb-1">Campaign Title</label>
                     <input type="text" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Drop Launch Bundle" className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg" />
                  </div>
               </div>

               <div className="grid grid-cols-2 gap-3">
                  <div>
                     <label className="block text-[12px] font-medium mb-1">Discount Type</label>
                     <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg">
                        <option value="percentage">Percentage Off (%)</option>
                        <option value="fixed_amount">Fixed Amount Off (LKR)</option>
                        <option value="free_shipping">Free Shipping</option>
                        <option value="buy_x_get_y">Buy X Get Y Free</option>
                     </select>
                  </div>
                  {form.type === 'buy_x_get_y' ? (
                     <div className="grid grid-cols-2 gap-2">
                        <div>
                           <label className="block text-[12px] font-medium mb-1">Buy Qty</label>
                           <input type="number" min={1} value={form.buyQty} onChange={(e) => setForm({ ...form, buyQty: e.target.value })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg" />
                        </div>
                        <div>
                           <label className="block text-[12px] font-medium mb-1">Get Free</label>
                           <input type="number" min={1} value={form.getQty} onChange={(e) => setForm({ ...form, getQty: e.target.value })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg" />
                        </div>
                     </div>
                  ) : (
                     <div>
                        <label className="block text-[12px] font-medium mb-1">Discount Value</label>
                        <input type="number" min={0} disabled={form.type === 'free_shipping'} value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg" />
                     </div>
                  )}
               </div>

               <div className="grid grid-cols-2 gap-3">
                  <div>
                     <label className="block text-[12px] font-medium mb-1">Min Order Spend (LKR)</label>
                     <input type="number" min={0} value={form.minOrderAmount} onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg" />
                  </div>
                  <div>
                     <label className="block text-[12px] font-medium mb-1">Usage Limit (0 = Unlimited)</label>
                     <input type="number" min={0} value={form.usageLimit} onChange={(e) => setForm({ ...form, usageLimit: e.target.value })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg" />
                  </div>
               </div>

               {categories.length > 0 && (
                  <div>
                     <label className="block text-[12px] font-medium mb-1">Limit to Specific Collections (optional)</label>
                     <div className="flex flex-wrap gap-1.5">
                        {categories.map((c) => {
                           const sel = (form.eligibleCollectionIds || []).includes(c._id);
                           return (
                              <button
                                 key={c._id}
                                 type="button"
                                 onClick={() => setForm((p) => ({
                                    ...p,
                                    eligibleCollectionIds: sel ? p.eligibleCollectionIds.filter((x) => x !== c._id) : [...(p.eligibleCollectionIds || []), c._id]
                                 }))}
                                 className={`px-2 py-1 rounded border text-[11px] ${sel ? 'bg-[#1A1A1A] text-white border-[#1A1A1A]' : 'bg-white border-[#D4D4D4]'}`}
                              >
                                 {c.name}
                              </button>
                           );
                        })}
                     </div>
                  </div>
               )}

               <div className="flex flex-wrap gap-4 pt-1">
                  <label className="inline-flex items-center gap-2 text-[12px] font-medium cursor-pointer">
                     <input type="checkbox" checked={form.isAutomatic} onChange={(e) => setForm({ ...form, isAutomatic: e.target.checked })} />
                     Apply Automatically at Checkout
                  </label>
                  <label className="inline-flex items-center gap-2 text-[12px] font-medium cursor-pointer">
                     <input type="checkbox" checked={form.combinable} onChange={(e) => setForm({ ...form, combinable: e.target.checked })} />
                     Combinable with other discounts
                  </label>
               </div>
            </form>
         </ShopifyModal>

         <ConfirmDialog
            open={Boolean(deleteTarget)}
            onClose={() => setDeleteTarget(null)}
            onConfirm={async () => {
               await api.delete(`/discounts/${deleteTarget._id}`);
               setDiscounts((p) => p.filter((x) => x._id !== deleteTarget._id));
               setDeleteTarget(null);
            }}
            title="Delete Discount"
            message={`Remove promo code "${deleteTarget?.code}"?`}
         />
      </div>
   );
}
