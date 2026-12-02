import React, { useState, useEffect } from 'react';
import { Search, Check, Loader2 } from 'lucide-react';
import api from '../../services/api';
import { cn } from '../../utils/cn';

const AdminInventory = () => {
   const [products, setProducts] = useState([]);
   const [loading, setLoading] = useState(true);
   const [searchTerm, setSearchTerm] = useState('');
   const [savingId, setSavingId] = useState('');
   const [savedId, setSavedId] = useState('');

   useEffect(() => {
      api.get('/products?limit=1000&status=all')
         .then((res) => setProducts(res.data?.data || []))
         .catch(() => {})
         .finally(() => setLoading(false));
   }, []);

   const updateVariantStock = (productId, variantIdx, deltaOrValue, isAbsolute = false) => {
      setProducts((prev) =>
         prev.map((p) => {
            if (p._id !== productId) return p;
            const variants = [...(p.variants || [])];
            const cur = Number(variants[variantIdx]?.stock || 0);
            const nextVal = Math.max(0, isAbsolute ? Number(deltaOrValue || 0) : cur + deltaOrValue);
            variants[variantIdx] = { ...variants[variantIdx], stock: nextVal };
            const totalStock = variants.reduce((s, v) => s + Number(v.stock || 0), 0);
            return { ...p, variants, stock: totalStock };
         })
      );
   };

   const saveInventory = async (product) => {
      setSavingId(product._id);
      try {
         await api.patch(`/products/${product._id}/inventory`, {
            stock: product.stock,
            variants: product.variants
         });
         setSavedId(product._id);
         setTimeout(() => setSavedId(''), 1800);
      } catch (err) {
         alert('Failed to update inventory: ' + (err.response?.data?.message || err.message));
      } finally {
         setSavingId('');
      }
   };

   const filtered = products.filter((p) =>
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.sku || '').toLowerCase().includes(searchTerm.toLowerCase())
   );

   return (
      <div className="space-y-5 pb-16">
         <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
               <h1 className="text-xl font-semibold text-[#1A1A1A]">Inventory</h1>
               <p className="text-xs text-[#616161] mt-0.5">Adjust available stock per size directly without opening individual product pages.</p>
            </div>
         </div>

         <div className="bg-white border border-[#E3E3E3] rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            <div className="px-4 py-3 border-b border-[#EFEFEF] flex items-center justify-between gap-3">
               <span className="text-xs text-[#616161]">{filtered.length} products tracked</span>
               <div className="relative w-64">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8C9196]" />
                  <input
                     type="search"
                     placeholder="Search SKU or product..."
                     value={searchTerm}
                     onChange={(e) => setSearchTerm(e.target.value)}
                     className="w-full h-8 pl-8 pr-3 rounded-lg border border-[#DCDCDC] text-xs"
                  />
               </div>
            </div>

            <div className="divide-y divide-[#F1F1F1]">
               {loading ? (
                  <div className="p-12 text-center text-xs text-[#6D7175]">Loading inventory...</div>
               ) : (
                  filtered.map((p) => (
                     <div key={p._id} className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#FAFAFA]">
                        <div className="flex items-center gap-3 min-w-0">
                           <img src={p.images?.[0] || '/images/products/tee-black.jpg'} alt="" className="w-10 h-12 object-cover rounded border border-[#E3E3E3] shrink-0" />
                           <div className="min-w-0">
                              <p className="text-xs font-semibold text-[#1A1A1A] truncate">{p.name}</p>
                              <p className="text-[11px] text-[#6D7175]">
                                 SKU: {p.sku || 'Not set'} · Total on hand:{' '}
                                 <strong className={Number(p.stock) <= 5 ? 'text-rose-600' : 'text-[#1A1A1A]'}>
                                    {p.stock || 0}
                                 </strong>
                              </p>
                           </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                           {(p.variants || []).map((v, vIdx) => (
                              <div key={v.size} className="flex items-center border border-[#DCDCDC] rounded-lg bg-white overflow-hidden">
                                 <span className="px-2 py-1 text-[11px] font-semibold bg-[#F6F6F7] border-r border-[#DCDCDC]">
                                    {v.size}
                                 </span>
                                 <button
                                    type="button"
                                    onClick={() => updateVariantStock(p._id, vIdx, -1)}
                                    className="px-2 py-1 text-xs hover:bg-[#F1F1F1]"
                                 >
                                    −
                                 </button>
                                 <input
                                    type="number"
                                    min="0"
                                    value={v.stock}
                                    onChange={(e) => updateVariantStock(p._id, vIdx, e.target.value, true)}
                                    className="w-11 h-7 text-center text-xs font-medium focus:outline-none"
                                 />
                                 <button
                                    type="button"
                                    onClick={() => updateVariantStock(p._id, vIdx, +1)}
                                    className="px-2 py-1 text-xs hover:bg-[#F1F1F1]"
                                 >
                                    +
                                 </button>
                              </div>
                           ))}

                           <button
                              type="button"
                              onClick={() => saveInventory(p)}
                              disabled={savingId === p._id}
                              className={cn(
                                 "h-7 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors",
                                 savedId === p._id
                                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                    : "bg-[#1A1A1A] hover:bg-black text-white"
                              )}
                           >
                              {savingId === p._id ? (
                                 <Loader2 size={12} className="animate-spin" />
                              ) : savedId === p._id ? (
                                 <><Check size={12} /> Saved</>
                              ) : (
                                 'Save'
                              )}
                           </button>
                        </div>
                     </div>
                  ))
               )}
            </div>
         </div>
      </div>
   );
};

export default AdminInventory;
