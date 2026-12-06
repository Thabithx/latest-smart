import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Edit2, Plus, Search, Trash2, X } from 'lucide-react';
import api from '../../services/api';
import { ShopifyBadge, ShopifyCard, ShopifyEmptyState, ShopifyPageHeader } from '../../components/admin/EnterprisePrimitives';

const CollectionModal = ({ isOpen, onClose, category, onSave }) => {
   const [formData, setFormData] = useState(() => ({
      name: category?.name || '',
      description: category?.description || '',
      type: category?.type || 'manual',
      published: category?.published !== false,
      seoTitle: category?.seoTitle || '',
      metaDescription: category?.metaDescription || '',
      rules: category?.rules || []
   }));

   if (!isOpen) return null;

   return (
      <div className="fixed inset-0 z-[105] bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4">
         <div className="bg-white w-full max-w-lg rounded-xl border border-[#DCDCDC] shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#EFEFEF] flex items-center justify-between">
               <h2 className="text-base font-semibold text-[#1A1A1A]">{category ? 'Edit collection' : 'Create collection'}</h2>
               <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-[#616161] hover:bg-[#F6F6F7]"><X size={18} /></button>
            </div>
            <form onSubmit={(e) => { e.preventDefault(); onSave(formData); }} className="p-6 space-y-4 text-xs max-h-[80vh] overflow-y-auto">
               <div>
                  <label className="block font-medium text-[#1A1A1A] mb-1">Title</label>
                  <input type="text" required disabled={Boolean(category)} placeholder="e.g. Heavyweight Tees" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-[#DCDCDC] disabled:bg-[#F6F6F7]" />
               </div>
               <div>
                  <label className="block font-medium text-[#1A1A1A] mb-1">Description</label>
                  <textarea rows={2} placeholder="Describe items in this collection..." value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className="w-full p-2.5 rounded-lg border border-[#DCDCDC]" />
               </div>
               <div className="grid grid-cols-2 gap-3">
                  <div>
                     <label className="block font-medium text-[#1A1A1A] mb-1">Collection Type</label>
                     <select value={formData.type} onChange={(e) => setFormData({ ...formData, type: e.target.value })} className="w-full h-9 px-2.5 rounded-lg border border-[#DCDCDC]">
                        <option value="manual">Manual</option>
                        <option value="automated">Automated Rules</option>
                     </select>
                  </div>
                  <div className="flex items-end pb-2">
                     <label className="inline-flex items-center gap-2 font-medium cursor-pointer">
                        <input type="checkbox" checked={formData.published} onChange={(e) => setFormData({ ...formData, published: e.target.checked })} />
                        Published on Online Store
                     </label>
                  </div>
               </div>

               {formData.type === 'automated' && (
                  <div className="p-3 rounded-lg bg-[#F7F7F7] border border-[#E5E5E5] space-y-2">
                     <div className="flex items-center justify-between">
                        <span className="font-semibold">Automated Conditions</span>
                        <button type="button" onClick={() => setFormData((p) => ({ ...p, rules: [...p.rules, { field: 'tag', condition: 'equals', value: '' }] }))} className="text-[#008060] font-semibold">
                           + Add condition
                        </button>
                     </div>
                     {formData.rules.map((r, i) => (
                        <div key={i} className="grid grid-cols-12 gap-1.5 items-center">
                           <select value={r.field} onChange={(e) => setFormData((p) => ({ ...p, rules: p.rules.map((x, idx) => (idx === i ? { ...x, field: e.target.value } : x)) }))} className="col-span-4 h-8 px-2 border rounded bg-white">
                              <option value="tag">Product tag</option>
                              <option value="title">Title</option>
                              <option value="price">Price</option>
                           </select>
                           <select value={r.condition} onChange={(e) => setFormData((p) => ({ ...p, rules: p.rules.map((x, idx) => (idx === i ? { ...x, condition: e.target.value } : x)) }))} className="col-span-3 h-8 px-2 border rounded bg-white">
                              <option value="equals">equals</option>
                              <option value="contains">contains</option>
                              <option value="gt">&gt;</option>
                           </select>
                           <input type="text" value={r.value} onChange={(e) => setFormData((p) => ({ ...p, rules: p.rules.map((x, idx) => (idx === i ? { ...x, value: e.target.value } : x)) }))} className="col-span-4 h-8 px-2 border rounded bg-white" placeholder="Value" />
                           <button type="button" onClick={() => setFormData((p) => ({ ...p, rules: p.rules.filter((_, idx) => idx !== i) }))} className="col-span-1 text-rose-600 font-bold">×</button>
                        </div>
                     ))}
                  </div>
               )}

               <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#EFEFEF]">
                  <div>
                     <label className="block font-medium mb-1">SEO Title</label>
                     <input type="text" value={formData.seoTitle} onChange={(e) => setFormData({ ...formData, seoTitle: e.target.value })} className="w-full h-8 px-2.5 rounded border border-[#DCDCDC]" />
                  </div>
                  <div>
                     <label className="block font-medium mb-1">Meta Description</label>
                     <input type="text" value={formData.metaDescription} onChange={(e) => setFormData({ ...formData, metaDescription: e.target.value })} className="w-full h-8 px-2.5 rounded border border-[#DCDCDC]" />
                  </div>
               </div>

               <div className="flex justify-end gap-2 pt-3 border-t border-[#EFEFEF]">
                  <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-[#DCDCDC] hover:bg-[#F6F6F7] font-medium">Cancel</button>
                  <button type="submit" className="px-4 py-2 rounded-lg bg-[#008060] hover:bg-[#006E52] text-white font-semibold">Save Collection</button>
               </div>
            </form>
         </div>
      </div>
   );
};

export default function AdminCategories() {
   const [categories, setCategories] = useState([]);
   const [loading, setLoading] = useState(true);
   const [search, setSearch] = useState('');
   const [modalOpen, setModalOpen] = useState(false);
   const [editing, setEditing] = useState(null);

   const fetchCategories = async () => {
      setLoading(true);
      try {
         const res = await api.get('/categories');
         setCategories(res.data?.data || []);
      } catch (err) {
         console.error('Error loading collections:', err);
      } finally {
         setLoading(false);
      }
   };

   useEffect(() => { fetchCategories(); }, []);

   const handleSave = async (data) => {
      try {
         if (editing) {
            await api.put(`/categories/${editing._id}`, data);
         } else {
            await api.post('/categories', data);
         }
         setModalOpen(false);
         setEditing(null);
         fetchCategories();
      } catch (err) {
         alert('Save failed: ' + (err.response?.data?.message || err.message));
      }
   };

   const handleDelete = async (id) => {
      if (!window.confirm('Delete this collection?')) return;
      try {
         await api.delete(`/categories/${id}`);
         fetchCategories();
      } catch (err) {
         console.error(err);
      }
   };

   const moveOrder = async (index, dir) => {
      const next = [...categories];
      const target = index + dir;
      if (target < 0 || target >= next.length) return;
      [next[index], next[target]] = [next[target], next[index]];
      setCategories(next);
      try {
         await api.put('/categories/reorder', { orderedIds: next.map((c) => c._id) });
      } catch (err) {
         console.error(err);
      }
   };

   const filtered = categories.filter((c) => !search || (c.name || '').toLowerCase().includes(search.toLowerCase()));

   return (
      <div className="space-y-5 pb-16">
         <ShopifyPageHeader
            title="Collections"
            subtitle="Curate manual & automated collections, control sort order, and manage storefront visibility."
            actions={(
               <button type="button" onClick={() => { setEditing(null); setModalOpen(true); }} className="px-3.5 py-2 rounded-lg bg-[#008060] hover:bg-[#006E52] text-white text-xs font-semibold inline-flex items-center gap-1.5">
                  <Plus size={14} /> Create collection
               </button>
            )}
         />

         <ShopifyCard bodyClassName="p-0 overflow-hidden">
            <div className="p-3 border-b border-[#EFEFEF] flex items-center justify-between gap-3">
               <div className="relative w-72">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8C9196]" />
                  <input type="text" placeholder="Filter collections..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full h-8 pl-8 pr-3 rounded-lg border border-[#DCDCDC] text-xs" />
               </div>
               <span className="text-xs text-[#616161]">{filtered.length} collections</span>
            </div>

            {loading ? (
               <p className="p-6 text-xs text-[#616161]">Loading collections...</p>
            ) : filtered.length === 0 ? (
               <ShopifyEmptyState title="No collections found" />
            ) : (
               <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[700px]">
                     <thead className="bg-[#FAFAFA] text-[#616161] border-b border-[#EFEFEF]">
                        <tr>
                           <th className="px-4 py-3 font-medium">Collection</th>
                           <th className="px-3 py-3 font-medium">Type</th>
                           <th className="px-3 py-3 font-medium">Status</th>
                           <th className="px-3 py-3 font-medium">Description</th>
                           <th className="px-4 py-3 font-medium text-right">Actions</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-[#F0F0F0]">
                        {filtered.map((c, idx) => (
                           <tr key={c._id} className="hover:bg-[#FAFAFA]">
                              <td className="px-4 py-3 font-semibold text-[#1A1A1A]">{c.name}</td>
                              <td className="px-3 py-3 capitalize text-[#404040]">{c.type || 'manual'}</td>
                              <td className="px-3 py-3"><ShopifyBadge tone={c.published !== false ? 'success' : 'neutral'}>{c.published !== false ? 'Published' : 'Hidden'}</ShopifyBadge></td>
                              <td className="px-3 py-3 text-[#616161] max-w-xs truncate">{c.description || '—'}</td>
                              <td className="px-4 py-3 text-right">
                                 <div className="inline-flex items-center gap-1">
                                    <button type="button" onClick={() => moveOrder(idx, -1)} className="p-1.5 rounded border border-[#DCDCDC] hover:bg-[#F5F5F5]"><ArrowUp size={12} /></button>
                                    <button type="button" onClick={() => moveOrder(idx, 1)} className="p-1.5 rounded border border-[#DCDCDC] hover:bg-[#F5F5F5]"><ArrowDown size={12} /></button>
                                    <button type="button" onClick={() => { setEditing(c); setModalOpen(true); }} className="p-1.5 rounded border border-[#DCDCDC] hover:bg-[#F5F5F5]"><Edit2 size={12} /></button>
                                    <button type="button" onClick={() => handleDelete(c._id)} className="p-1.5 rounded border border-rose-200 text-rose-600 hover:bg-rose-50"><Trash2 size={12} /></button>
                                 </div>
                              </td>
                           </tr>
                        ))}
                     </tbody>
                  </table>
               </div>
            )}
         </ShopifyCard>

         <CollectionModal key={editing?._id || (modalOpen ? 'new' : 'closed')} isOpen={modalOpen} onClose={() => { setModalOpen(false); setEditing(null); }} category={editing} onSave={handleSave} />
      </div>
   );
}
