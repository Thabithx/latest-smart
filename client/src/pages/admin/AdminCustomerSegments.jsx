import React, { useEffect, useState } from 'react';
import { Download, Eye, Plus, Sparkles, Users } from 'lucide-react';
import api from '../../services/api';
import {
   ActionDeleteButton,
   ConfirmDialog,
   ShopifyBadge,
   ShopifyCard,
   ShopifyEmptyState,
   ShopifyModal,
   ShopifyPageHeader,
   ShopifyStatCard
} from '../../components/admin/EnterprisePrimitives';
import { downloadCsv, formatLkr } from '../../utils/adminFormatters';

const RULE_FIELDS = [
   { key: 'totalSpent', label: 'Total Spend (LKR)' },
   { key: 'ordersCount', label: 'Number of Orders' },
   { key: 'city', label: 'Customer City / District' },
   { key: 'marketingConsent', label: 'Marketing Subscribed' }
];

export default function AdminCustomerSegments() {
   const [segments, setSegments] = useState([]);
   const [loading, setLoading] = useState(true);
   const [modalOpen, setModalOpen] = useState(false);
   const [editing, setEditing] = useState(null);
   const [membersModal, setMembersModal] = useState({ open: false, segment: null, members: [], loading: false });
   const [deleteTarget, setDeleteTarget] = useState(null);
   const [form, setForm] = useState({
      name: '',
      description: '',
      matchType: 'all',
      rules: [{ field: 'totalSpent', operator: 'gte', value: '15000' }]
   });

   const loadSegments = async () => {
      setLoading(true);
      try {
         const res = await api.get('/enterprise/segments');
         setSegments(res.data?.data || []);
      } catch (err) {
         console.error('Segments load error:', err);
      } finally {
         setLoading(false);
      }
   };

   useEffect(() => { loadSegments(); }, []);

   const openCreate = () => {
      setEditing(null);
      setForm({
         name: '',
         description: '',
         matchType: 'all',
         rules: [{ field: 'totalSpent', operator: 'gte', value: '15000' }]
      });
      setModalOpen(true);
   };

   const openEdit = (seg) => {
      setEditing(seg);
      setForm({
         name: seg.name || '',
         description: seg.description || '',
         matchType: seg.matchType || 'all',
         rules: seg.rules?.length ? seg.rules : [{ field: 'totalSpent', operator: 'gte', value: '10000' }]
      });
      setModalOpen(true);
   };

   const handleSave = async (e) => {
      e.preventDefault();
      try {
         if (editing) {
            const res = await api.put(`/enterprise/segments/${editing._id}`, form);
            setSegments((prev) => prev.map((s) => (s._id === editing._id ? res.data.data : s)));
         } else {
            const res = await api.post('/enterprise/segments', form);
            setSegments((prev) => [res.data.data, ...prev]);
         }
         setModalOpen(false);
      } catch (err) {
         alert('Save failed: ' + (err.response?.data?.message || err.message));
      }
   };

   const inspectMembers = async (seg) => {
      setMembersModal({ open: true, segment: seg, members: [], loading: true });
      try {
         const res = await api.get(`/enterprise/segments/${seg._id}/members`);
         setMembersModal({ open: true, segment: seg, members: res.data?.data || [], loading: false });
      } catch {
         setMembersModal({ open: true, segment: seg, members: [], loading: false });
      }
   };

   return (
      <div className="space-y-5 pb-16">
         <ShopifyPageHeader
            title="Customer Segments"
            subtitle="Dynamically group buyers by lifetime spend, order frequency, city, or marketing consent."
            actions={(
               <button
                  type="button"
                  onClick={openCreate}
                  className="px-3.5 py-2 rounded-lg bg-[#008060] hover:bg-[#006E52] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5"
               >
                  <Plus size={14} /> Create Segment
               </button>
            )}
         />

         <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <ShopifyStatCard label="Active Segments" value={segments.length} icon={Users} />
            <ShopifyStatCard label="Rule-Driven Lists" value={segments.filter((s) => (s.rules || []).length > 0).length} icon={Sparkles} />
            <ShopifyStatCard label="System Segments" value={segments.filter((s) => s.isSystem).length} />
         </div>

         {loading ? (
            <ShopifyCard><p className="text-[12.5px] text-[#616161]">Loading segments...</p></ShopifyCard>
         ) : segments.length === 0 ? (
            <ShopifyCard><ShopifyEmptyState title="No customer segments" description="Build your first targeting segment for VIP campaigns." /></ShopifyCard>
         ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               {segments.map((seg) => (
                  <ShopifyCard
                     key={seg._id}
                     title={seg.name}
                     subtitle={seg.description || `${seg.rules?.length || 0} rule(s)`}
                     actions={(
                        <div className="flex items-center gap-1.5">
                           <button type="button" onClick={() => inspectMembers(seg)} className="px-2.5 py-1 rounded-lg bg-[#1A1A1A] text-white text-[11.5px] font-medium inline-flex items-center gap-1">
                              <Eye size={12} /> View Members
                           </button>
                           <button type="button" onClick={() => openEdit(seg)} className="px-2.5 py-1 rounded-lg border border-[#DCDCDC] text-[11.5px] font-medium hover:bg-[#F5F5F5]">
                              Edit
                           </button>
                           {!seg.isSystem && <ActionDeleteButton onClick={() => setDeleteTarget(seg)} />}
                        </div>
                     )}
                  >
                     <div className="space-y-2">
                        <div className="flex items-center gap-2">
                           <ShopifyBadge tone="info">{seg.matchType === 'any' ? 'Match ANY rule' : 'Match ALL rules'}</ShopifyBadge>
                           {seg.isSystem && <ShopifyBadge tone="neutral">Preset</ShopifyBadge>}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                           {(seg.rules || []).map((r, idx) => (
                              <span key={idx} className="px-2.5 py-1 rounded-md bg-[#F3F4F6] border border-[#E5E7EB] text-[11.5px] font-mono text-[#374151]">
                                 {r.field} {r.operator} {String(r.value)}
                              </span>
                           ))}
                        </div>
                     </div>
                  </ShopifyCard>
               ))}
            </div>
         )}

         <ShopifyModal
            open={modalOpen}
            onClose={() => setModalOpen(false)}
            title={editing ? `Edit Segment · ${editing.name}` : 'Create Customer Segment'}
            footer={(
               <>
                  <button type="button" onClick={() => setModalOpen(false)} className="px-3.5 py-2 rounded-lg border border-[#D4D4D4] text-[12.5px]">Cancel</button>
                  <button type="button" onClick={handleSave} className="px-4 py-2 rounded-lg bg-[#008060] text-white text-[12.5px] font-semibold">Save Segment</button>
               </>
            )}
         >
            <form onSubmit={handleSave} className="space-y-4">
               <div>
                  <label className="block text-[12px] font-medium mb-1">Segment Name</label>
                  <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Colombo High-Value Buyers" className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg text-[12.5px]" required />
               </div>
               <div>
                  <label className="block text-[12px] font-medium mb-1">Description</label>
                  <input type="text" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Repeat buyers spending over LKR 15,000" className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg text-[12.5px]" />
               </div>
               <div>
                  <label className="block text-[12px] font-medium mb-1">Match Logic</label>
                  <select value={form.matchType} onChange={(e) => setForm({ ...form, matchType: e.target.value })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg text-[12.5px]">
                     <option value="all">Match ALL conditions (AND)</option>
                     <option value="any">Match ANY condition (OR)</option>
                  </select>
               </div>
               <div className="space-y-2">
                  <div className="flex items-center justify-between">
                     <label className="text-[12px] font-medium">Rules</label>
                     <button
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, rules: [...p.rules, { field: 'ordersCount', operator: 'gte', value: '1' }] }))}
                        className="text-[11.5px] font-semibold text-[#008060] hover:underline"
                     >
                        + Add Rule
                     </button>
                  </div>
                  {form.rules.map((r, idx) => (
                     <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                        <select
                           value={r.field}
                           onChange={(e) => {
                              const next = [...form.rules];
                              next[idx] = { ...next[idx], field: e.target.value };
                              setForm({ ...form, rules: next });
                           }}
                           className="col-span-5 px-2.5 py-2 border border-[#D4D4D4] rounded-lg text-[12px]"
                        >
                           {RULE_FIELDS.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
                        </select>
                        <select
                           value={r.operator}
                           onChange={(e) => {
                              const next = [...form.rules];
                              next[idx] = { ...next[idx], operator: e.target.value };
                              setForm({ ...form, rules: next });
                           }}
                           className="col-span-3 px-2 py-2 border border-[#D4D4D4] rounded-lg text-[12px]"
                        >
                           <option value="gte">&gt;=</option>
                           <option value="lte">&lt;=</option>
                           <option value="eq">equals</option>
                           <option value="contains">contains</option>
                        </select>
                        <input
                           type="text"
                           value={r.value}
                           onChange={(e) => {
                              const next = [...form.rules];
                              next[idx] = { ...next[idx], value: e.target.value };
                              setForm({ ...form, rules: next });
                           }}
                           className="col-span-3 px-2.5 py-2 border border-[#D4D4D4] rounded-lg text-[12px]"
                        />
                        <button
                           type="button"
                           onClick={() => setForm((p) => ({ ...p, rules: p.rules.filter((_, i) => i !== idx) }))}
                           className="col-span-1 text-[#991B1B] font-bold text-sm"
                        >
                           ×
                        </button>
                     </div>
                  ))}
               </div>
            </form>
         </ShopifyModal>

         <ShopifyModal
            open={membersModal.open}
            onClose={() => setMembersModal({ open: false, segment: null, members: [], loading: false })}
            title={`Segment Members · ${membersModal.segment?.name || ''}`}
            maxWidth="max-w-2xl"
            footer={(
               <>
                  <button
                     type="button"
                     onClick={() => downloadCsv(
                        `segment-${membersModal.segment?.name || 'list'}.csv`,
                        ['Name', 'Email', 'Phone', 'City', 'Orders', 'Total Spent'],
                        membersModal.members.map((m) => [m.name, m.email, m.phone, m.city, m.ordersCount || 0, m.totalSpent || 0])
                     )}
                     className="mr-auto px-3 py-1.5 rounded-lg border border-[#DCDCDC] text-[12px] font-medium inline-flex items-center gap-1.5"
                  >
                     <Download size={13} /> Export Segment CSV
                  </button>
                  <button
                     type="button"
                     onClick={() => setMembersModal({ open: false, segment: null, members: [], loading: false })}
                     className="px-4 py-2 rounded-lg bg-[#1A1A1A] text-white text-[12px] font-semibold"
                  >
                     Close
                  </button>
               </>
            )}
         >
            {membersModal.loading ? (
               <p className="text-[12.5px] text-[#616161]">Evaluating live customer criteria...</p>
            ) : membersModal.members.length === 0 ? (
               <ShopifyEmptyState title="No matching customers" description="Adjust your segment rules or thresholds." />
            ) : (
               <div className="divide-y divide-[#EFEFEF]">
                  {membersModal.members.map((m) => (
                     <div key={m._id} className="py-2.5 flex items-center justify-between text-[12.5px]">
                        <div>
                           <p className="font-semibold text-[#1A1A1A]">{m.name}</p>
                           <p className="text-[11px] text-[#616161]">{m.email} · {m.city || 'Sri Lanka'}</p>
                        </div>
                        <div className="text-right">
                           <p className="font-semibold text-[#1A1A1A]">{formatLkr(m.totalSpent || 0)}</p>
                           <p className="text-[11px] text-[#616161]">{m.ordersCount || 0} orders</p>
                        </div>
                     </div>
                  ))}
               </div>
            )}
         </ShopifyModal>

         <ConfirmDialog
            open={Boolean(deleteTarget)}
            onClose={() => setDeleteTarget(null)}
            onConfirm={async () => {
               await api.delete(`/enterprise/segments/${deleteTarget._id}`);
               setSegments((prev) => prev.filter((s) => s._id !== deleteTarget._id));
               setDeleteTarget(null);
            }}
            title="Delete Segment"
            message={`Delete customer segment "${deleteTarget?.name}"?`}
         />
      </div>
   );
}
