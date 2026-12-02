import React, { useState, useEffect } from 'react';
import { Plus, Copy, Check, Trash2, X, Percent } from 'lucide-react';
import api from '../../services/api';
import { cn } from '../../utils/cn';

const AdminDiscounts = () => {
   const [discounts, setDiscounts] = useState([]);
   const [loading, setLoading] = useState(true);
   const [modalOpen, setModalOpen] = useState(false);
   const [copiedId, setCopiedId] = useState('');
   const [form, setForm] = useState({
      code: '',
      title: '',
      type: 'percentage',
      value: 10,
      minOrderAmount: 0,
      usageLimit: 0
   });

   const fetchDiscounts = async () => {
      setLoading(true);
      try {
         const res = await api.get('/discounts');
         setDiscounts(res.data?.data || []);
      } catch (err) {
         console.error('Failed to fetch discounts:', err);
      } finally {
         setLoading(false);
      }
   };

   useEffect(() => {
      fetchDiscounts();
   }, []);

   const handleCreate = async (e) => {
      e.preventDefault();
      try {
         await api.post('/discounts', {
            ...form,
            code: form.code.trim().toUpperCase(),
            value: Number(form.value || 0),
            minOrderAmount: Number(form.minOrderAmount || 0),
            usageLimit: Number(form.usageLimit || 0)
         });
         setModalOpen(false);
         setForm({ code: '', title: '', type: 'percentage', value: 10, minOrderAmount: 0, usageLimit: 0 });
         fetchDiscounts();
      } catch (err) {
         alert('Failed to create discount: ' + (err.response?.data?.message || err.message));
      }
   };

   const toggleStatus = async (disc) => {
      const next = disc.status === 'active' ? 'disabled' : 'active';
      try {
         await api.put(`/discounts/${disc._id}`, { status: next });
         setDiscounts((prev) => prev.map((d) => (d._id === disc._id ? { ...d, status: next } : d)));
      } catch (err) {
         alert(err.message);
      }
   };

   return (
      <div className="space-y-5 pb-16">
         <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
               <h1 className="text-xl font-semibold text-[#1A1A1A]">Discounts</h1>
               <p className="text-xs text-[#616161] mt-0.5">Create promo codes for percentage savings, fixed amounts, or free shipping.</p>
            </div>
            <button
               type="button"
               onClick={() => setModalOpen(true)}
               className="px-3.5 py-2 rounded-lg bg-[#008060] hover:bg-[#006E52] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
               <Plus size={14} /> Create discount
            </button>
         </div>

         <div className="bg-white border border-[#E3E3E3] rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            <div className="overflow-x-auto">
               <table className="w-full text-left text-xs min-w-[680px]">
                  <thead className="bg-[#FAFAFA] text-[#616161] border-b border-[#EFEFEF]">
                     <tr>
                        <th className="px-4 py-3 font-medium">Code & Title</th>
                        <th className="px-3 py-3 font-medium">Type</th>
                        <th className="px-3 py-3 font-medium">Status</th>
                        <th className="px-3 py-3 font-medium">Min. Spend</th>
                        <th className="px-3 py-3 font-medium">Used</th>
                        <th className="px-4 py-3 font-medium text-right">Actions</th>
                     </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F1F1]">
                     {loading ? (
                        <tr><td colSpan="6" className="py-12 text-center text-[#6D7175]">Loading discounts...</td></tr>
                     ) : discounts.length === 0 ? (
                        <tr><td colSpan="6" className="py-12 text-center text-[#6D7175]">No discount codes yet.</td></tr>
                     ) : (
                        discounts.map((d) => (
                           <tr key={d._id} className="hover:bg-[#FAFAFA]">
                              <td className="px-4 py-3">
                                 <div className="flex items-center gap-2">
                                    <span className="font-mono font-semibold text-[#1A1A1A] px-2 py-0.5 bg-[#F6F6F7] border border-[#DCDCDC] rounded">
                                       {d.code}
                                    </span>
                                    <button
                                       type="button"
                                       onClick={() => {
                                          navigator.clipboard?.writeText(d.code);
                                          setCopiedId(d._id);
                                          setTimeout(() => setCopiedId(''), 1500);
                                       }}
                                       className="text-[#8C9196] hover:text-[#1A1A1A]"
                                       title="Copy code"
                                    >
                                       {copiedId === d._id ? <Check size={13} className="text-[#008060]" /> : <Copy size={13} />}
                                    </button>
                                 </div>
                                 <p className="text-[11px] text-[#616161] mt-1">{d.title}</p>
                              </td>
                              <td className="px-3 py-3 text-[#303030]">
                                 {d.type === 'percentage'
                                    ? `${d.value}% off`
                                    : d.type === 'fixed_amount'
                                       ? `LKR ${Number(d.value).toLocaleString()} off`
                                       : 'Free shipping'}
                              </td>
                              <td className="px-3 py-3">
                                 <button
                                    type="button"
                                    onClick={() => toggleStatus(d)}
                                    className={cn(
                                       "px-2 py-0.5 rounded-full text-[11px] font-medium capitalize",
                                       d.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                                    )}
                                 >
                                    {d.status}
                                 </button>
                              </td>
                              <td className="px-3 py-3 text-[#616161]">
                                 {d.minOrderAmount > 0 ? `LKR ${d.minOrderAmount.toLocaleString()}` : 'None'}
                              </td>
                              <td className="px-3 py-3 text-[#616161]">
                                 {d.usageCount || 0}{d.usageLimit > 0 ? ` / ${d.usageLimit}` : ''}
                              </td>
                              <td className="px-4 py-3 text-right">
                                 <button
                                    type="button"
                                    onClick={async () => {
                                       if (!window.confirm(`Delete ${d.code}?`)) return;
                                       await api.delete(`/discounts/${d._id}`);
                                       fetchDiscounts();
                                    }}
                                    className="p-1.5 rounded hover:bg-rose-50 text-rose-600"
                                 >
                                    <Trash2 size={14} />
                                 </button>
                              </td>
                           </tr>
                        ))
                     )}
                  </tbody>
               </table>
            </div>
         </div>

         {modalOpen && (
            <div className="fixed inset-0 z-[105] bg-black/55 flex items-center justify-center p-4">
               <div className="bg-white w-full max-w-md rounded-xl border border-[#DCDCDC] shadow-2xl overflow-hidden">
                  <div className="px-6 py-4 border-b border-[#EFEFEF] flex items-center justify-between">
                     <h2 className="text-base font-semibold text-[#1A1A1A] flex items-center gap-2">
                        <Percent size={16} /> Create discount code
                     </h2>
                     <button type="button" onClick={() => setModalOpen(false)} className="p-1 rounded hover:bg-[#F6F6F7]">
                        <X size={18} />
                     </button>
                  </div>

                  <form onSubmit={handleCreate} className="p-6 space-y-4 text-xs">
                     <div>
                        <label className="block font-medium text-[#1A1A1A] mb-1">Discount code</label>
                        <input
                           type="text"
                           required
                           placeholder="SUMMER15"
                           value={form.code}
                           onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                           className="w-full h-9 px-3 rounded-lg border border-[#DCDCDC] uppercase font-mono"
                        />
                     </div>
                     <div>
                        <label className="block font-medium text-[#1A1A1A] mb-1">Description / Title</label>
                        <input
                           type="text"
                           required
                           placeholder="15% off Summer Collection"
                           value={form.title}
                           onChange={(e) => setForm({ ...form, title: e.target.value })}
                           className="w-full h-9 px-3 rounded-lg border border-[#DCDCDC]"
                        />
                     </div>
                     <div className="grid grid-cols-2 gap-3">
                        <div>
                           <label className="block font-medium text-[#1A1A1A] mb-1">Type</label>
                           <select
                              value={form.type}
                              onChange={(e) => setForm({ ...form, type: e.target.value })}
                              className="w-full h-9 px-2.5 rounded-lg border border-[#DCDCDC] bg-white"
                           >
                              <option value="percentage">Percentage (%)</option>
                              <option value="fixed_amount">Fixed Amount (LKR)</option>
                              <option value="free_shipping">Free Shipping</option>
                           </select>
                        </div>
                        {form.type !== 'free_shipping' && (
                           <div>
                              <label className="block font-medium text-[#1A1A1A] mb-1">Value</label>
                              <input
                                 type="number"
                                 min="1"
                                 value={form.value}
                                 onChange={(e) => setForm({ ...form, value: e.target.value })}
                                 className="w-full h-9 px-3 rounded-lg border border-[#DCDCDC]"
                              />
                           </div>
                        )}
                     </div>
                     <div className="grid grid-cols-2 gap-3">
                        <div>
                           <label className="block font-medium text-[#1A1A1A] mb-1">Min. order (LKR)</label>
                           <input
                              type="number"
                              min="0"
                              value={form.minOrderAmount}
                              onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })}
                              className="w-full h-9 px-3 rounded-lg border border-[#DCDCDC]"
                           />
                        </div>
                        <div>
                           <label className="block font-medium text-[#1A1A1A] mb-1">Usage limit (0 = unlimited)</label>
                           <input
                              type="number"
                              min="0"
                              value={form.usageLimit}
                              onChange={(e) => setForm({ ...form, usageLimit: e.target.value })}
                              className="w-full h-9 px-3 rounded-lg border border-[#DCDCDC]"
                           />
                        </div>
                     </div>
                     <div className="flex justify-end gap-2 pt-3 border-t border-[#EFEFEF]">
                        <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-[#DCDCDC] font-medium">
                           Cancel
                        </button>
                        <button type="submit" className="px-4 py-2 rounded-lg bg-[#008060] hover:bg-[#006E52] text-white font-semibold">
                           Save discount
                        </button>
                     </div>
                  </form>
               </div>
            </div>
         )}
      </div>
   );
};

export default AdminDiscounts;
