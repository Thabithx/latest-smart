import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, X, Search, ArrowUp, ArrowDown } from 'lucide-react';
import api from '../../services/api';

const CollectionModal = ({ isOpen, onClose, category, onSave }) => {
   const [formData, setFormData] = useState({
      name: category?.name || '',
      description: category?.description || ''
   });

   if (!isOpen) return null;

   return (
      <div className="fixed inset-0 z-[105] bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4">
         <div className="bg-white w-full max-w-md rounded-xl border border-[#DCDCDC] shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#EFEFEF] flex items-center justify-between">
               <h2 className="text-base font-semibold text-[#1A1A1A]">
                  {category ? 'Edit collection' : 'Create collection'}
               </h2>
               <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-[#616161] hover:bg-[#F6F6F7]">
                  <X size={18} />
               </button>
            </div>

            <form
               onSubmit={(e) => {
                  e.preventDefault();
                  onSave(formData);
               }}
               className="p-6 space-y-4 text-xs"
            >
               <div>
                  <label className="block font-medium text-[#1A1A1A] mb-1">Title</label>
                  <input
                     type="text"
                     required
                     disabled={Boolean(category)}
                     placeholder="e.g. Heavyweight Tees"
                     value={formData.name}
                     onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                     className="w-full h-9 px-3 rounded-lg border border-[#DCDCDC] disabled:bg-[#F6F6F7]"
                  />
               </div>

               <div>
                  <label className="block font-medium text-[#1A1A1A] mb-1">Description</label>
                  <textarea
                     rows={3}
                     placeholder="Describe items in this collection..."
                     value={formData.description}
                     onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                     className="w-full p-3 rounded-lg border border-[#DCDCDC]"
                  />
               </div>

               <div className="flex justify-end gap-2 pt-3 border-t border-[#EFEFEF]">
                  <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-[#DCDCDC] hover:bg-[#F6F6F7] font-medium">
                     Cancel
                  </button>
                  <button type="submit" className="px-4 py-2 rounded-lg bg-[#008060] hover:bg-[#006E52] text-white font-semibold">
                     Save collection
                  </button>
               </div>
            </form>
         </div>
      </div>
   );
};

const AdminCategories = () => {
   const [categories, setCategories] = useState([]);
   const [isModalOpen, setIsModalOpen] = useState(false);
   const [editingCategory, setEditingCategory] = useState(null);
   const [searchTerm, setSearchTerm] = useState('');
   const [hasOrderChanges, setHasOrderChanges] = useState(false);

   const fetchCategories = async () => {
      try {
         const res = await api.get('/categories');
         setCategories(res.data?.data || []);
      } catch (err) {
         console.error('Failed to fetch collections:', err);
      }
   };

   useEffect(() => {
      api.get('/categories')
         .then((res) => setCategories(res.data?.data || []))
         .catch((err) => console.error('Failed to fetch collections:', err));
   }, []);

   const handleSave = async (formData) => {
      try {
         if (editingCategory) {
            await api.put(`/categories/${editingCategory._id}`, formData);
         } else {
            await api.post('/categories', formData);
         }
         setIsModalOpen(false);
         setEditingCategory(null);
         fetchCategories();
      } catch (err) {
         alert('Save failed: ' + (err.response?.data?.message || err.message));
      }
   };

   const move = (idx, dir) => {
      const target = idx + dir;
      if (target < 0 || target >= categories.length) return;
      const next = [...categories];
      [next[idx], next[target]] = [next[target], next[idx]];
      setCategories(next);
      setHasOrderChanges(true);
   };

   const saveOrder = async () => {
      const orders = categories.map((c, idx) => ({ id: c._id, sortOrder: idx + 1 }));
      await api.post('/categories/reorder', { orders });
      setHasOrderChanges(false);
   };

   const filtered = categories.filter((c) =>
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.description || '').toLowerCase().includes(searchTerm.toLowerCase())
   );

   return (
      <div className="space-y-5 pb-16">
         <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
               <h1 className="text-xl font-semibold text-[#1A1A1A]">Collections</h1>
               <p className="text-xs text-[#616161] mt-0.5">Group storefront garments into curated collections and control navigation order.</p>
            </div>
            <div className="flex items-center gap-2">
               {hasOrderChanges && (
                  <button
                     type="button"
                     onClick={saveOrder}
                     className="px-3.5 py-2 rounded-lg bg-[#1A1A1A] text-white text-xs font-semibold"
                  >
                     Save display order
                  </button>
               )}
               <button
                  type="button"
                  onClick={() => {
                     setEditingCategory(null);
                     setIsModalOpen(true);
                  }}
                  className="px-3.5 py-2 rounded-lg bg-[#008060] hover:bg-[#006E52] text-white text-xs font-semibold inline-flex items-center gap-1.5"
               >
                  <Plus size={14} /> Create collection
               </button>
            </div>
         </div>

         <div className="bg-white border border-[#E3E3E3] rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            <div className="px-4 py-3 border-b border-[#EFEFEF] flex items-center justify-between">
               <span className="text-xs text-[#616161]">{filtered.length} collections</span>
               <div className="relative w-64">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8C9196]" />
                  <input
                     type="search"
                     placeholder="Filter collections..."
                     value={searchTerm}
                     onChange={(e) => setSearchTerm(e.target.value)}
                     className="w-full h-8 pl-8 pr-3 rounded-lg border border-[#DCDCDC] text-xs"
                  />
               </div>
            </div>

            <div className="overflow-x-auto">
               <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAFAFA] text-[#616161] border-b border-[#EFEFEF]">
                     <tr>
                        <th className="px-4 py-3 font-medium">Order</th>
                        <th className="px-4 py-3 font-medium">Title</th>
                        <th className="px-4 py-3 font-medium">Handle</th>
                        <th className="px-4 py-3 font-medium">Description</th>
                        <th className="px-4 py-3 font-medium text-right">Actions</th>
                     </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F1F1]">
                     {filtered.map((cat, idx) => (
                        <tr key={cat._id} className="hover:bg-[#FAFAFA]">
                           <td className="px-4 py-3">
                              <div className="inline-flex items-center gap-1">
                                 <button type="button" onClick={() => move(idx, -1)} className="p-1 rounded hover:bg-[#EBEBEB] text-[#616161]">
                                    <ArrowUp size={13} />
                                 </button>
                                 <button type="button" onClick={() => move(idx, 1)} className="p-1 rounded hover:bg-[#EBEBEB] text-[#616161]">
                                    <ArrowDown size={13} />
                                 </button>
                              </div>
                           </td>
                           <td className="px-4 py-3 font-semibold text-[#1A1A1A]">{cat.name}</td>
                           <td className="px-4 py-3 font-mono text-[11px] text-[#6D7175]">/{cat.slug}</td>
                           <td className="px-4 py-3 text-[#616161]">{cat.description || '—'}</td>
                           <td className="px-4 py-3 text-right">
                              <div className="inline-flex items-center gap-1">
                                 <button
                                    type="button"
                                    onClick={() => {
                                       setEditingCategory(cat);
                                       setIsModalOpen(true);
                                    }}
                                    className="p-1.5 rounded hover:bg-[#EBEBEB] text-[#616161]"
                                 >
                                    <Edit2 size={14} />
                                 </button>
                                 <button
                                    type="button"
                                    onClick={async () => {
                                       if (!window.confirm(`Delete ${cat.name}?`)) return;
                                       await api.delete(`/categories/${cat._id}`);
                                       fetchCategories();
                                    }}
                                    className="p-1.5 rounded hover:bg-rose-50 text-rose-600"
                                 >
                                    <Trash2 size={14} />
                                 </button>
                              </div>
                           </td>
                        </tr>
                     ))}
                  </tbody>
               </table>
            </div>
         </div>

         <CollectionModal
            key={`${editingCategory?._id || 'new'}-${isModalOpen ? 'open' : 'closed'}`}
            isOpen={isModalOpen}
            onClose={() => {
               setIsModalOpen(false);
               setEditingCategory(null);
            }}
            category={editingCategory}
            onSave={handleSave}
         />
      </div>
   );
};

export default AdminCategories;
