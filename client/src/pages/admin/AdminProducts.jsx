import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
   Plus,
   Search,
   Edit2,
   Trash2,
   ExternalLink,
   X,
   Upload,
   Download,
   Loader2,
   GripVertical,
   CheckSquare,
   Square,
   Table2
} from 'lucide-react';
import { cn } from '../../utils/cn';
import api from '../../services/api';
import { ShopifyModal } from '../../components/admin/EnterprisePrimitives';
import { downloadCsv, parseCsvText } from '../../utils/adminFormatters';
import { DndContext, closestCenter, MouseSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, rectSortingStrategy, useSortable, arrayMove } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

const SortableImage = ({ url, index, onRemove }) => {
   const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: url });

   const style = {
      transform: CSS.Transform.toString(transform),
      transition,
      zIndex: isDragging ? 100 : 0,
      opacity: isDragging ? 0.55 : 1
   };

   return (
      <div
         ref={setNodeRef}
         style={style}
         className="w-full aspect-[3/4] bg-[#F6F6F7] border border-[#DCDCDC] rounded-lg overflow-hidden relative group"
      >
         <img
            src={url}
            alt={`Media ${index + 1}`}
            className="w-full h-full object-cover pointer-events-none select-none"
            draggable={false}
         />
         <div
            className="absolute top-1.5 left-1.5 p-1 rounded bg-black/60 text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-grab"
            {...attributes}
            {...listeners}
         >
            <GripVertical size={12} />
         </div>
         <button
            type="button"
            onClick={(e) => {
               e.stopPropagation();
               onRemove();
            }}
            aria-label="Remove media"
            className="absolute top-1.5 right-1.5 p-1.5 rounded bg-white text-rose-600 shadow opacity-0 group-hover:opacity-100 transition-opacity hover:bg-rose-50"
         >
            <Trash2 size={12} />
         </button>
      </div>
   );
};

const ProductModal = ({ isOpen, onClose, product, onSave, categories }) => {
   const [formData, setFormData] = useState({
      name: '',
      description: '',
      price: '',
      salePrice: '',
      compareAtPrice: '',
      costPerItem: '',
      status: 'active',
      vendor: 'Latest Smart',
      productType: 'Apparel',
      tagsInput: '',
      sku: '',
      barcode: '',
      trackQuantity: true,
      continueSellingOutOfStock: false,
      categories: [],
      images: [],
      colors: ['Obsidian'],
      sizes: ['S', 'M', 'L', 'XL'],
      variants: [
         { size: 'S', stock: 10 },
         { size: 'M', stock: 10 },
         { size: 'L', stock: 10 },
         { size: 'XL', stock: 6 }
      ],
      material: '',
      sizeChart: '',
      seoTitle: '',
      seoDescription: ''
   });
   const [newImageUrl, setNewImageUrl] = useState('');
   const [newColor, setNewColor] = useState('');
   const [newSize, setNewSize] = useState('');
   const [uploading, setUploading] = useState(false);

   const sensors = useSensors(
      useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
      useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } })
   );

   useEffect(() => {
      if (product) {
         let productCategories = [];
         if (Array.isArray(product.categories)) {
            productCategories = product.categories.map((cat) => (typeof cat === 'object' ? cat._id : cat));
         } else if (product.category) {
            productCategories = [typeof product.category === 'object' ? product.category._id : product.category];
         }
         const variants = product.variants?.length
            ? product.variants
            : (product.sizes || []).map((s) => ({ size: s, stock: Math.floor((product.stock || 0) / Math.max(1, product.sizes?.length || 1)) }));

         setFormData({
            ...product,
            categories: productCategories,
            images: (product.images || []).filter(Boolean),
            colors: product.colors?.length ? product.colors : ['Obsidian'],
            sizes: product.sizes?.length ? product.sizes : ['S', 'M', 'L', 'XL'],
            variants,
            status: product.status || 'active',
            vendor: product.vendor || 'Latest Smart',
            productType: product.productType || 'Apparel',
            tagsInput: (product.tags || []).join(', '),
            sku: product.sku || '',
            barcode: product.barcode || '',
            compareAtPrice: product.compareAtPrice || '',
            costPerItem: product.costPerItem || '',
            salePrice: product.salePrice || '',
            material: product.material || '',
            sizeChart: product.sizeChart || '',
            trackQuantity: product.trackQuantity !== false,
            continueSellingOutOfStock: Boolean(product.continueSellingOutOfStock),
            seoTitle: product.seoTitle || '',
            seoDescription: product.seoDescription || ''
         });
      } else {
         setFormData({
            name: '',
            description: '',
            price: '',
            salePrice: '',
            compareAtPrice: '',
            costPerItem: '',
            status: 'active',
            vendor: 'Latest Smart',
            productType: 'Apparel',
            tagsInput: '',
            sku: '',
            barcode: '',
            trackQuantity: true,
            continueSellingOutOfStock: false,
            categories: [],
            images: [],
            colors: ['Obsidian'],
            sizes: ['S', 'M', 'L', 'XL'],
            variants: [
               { size: 'S', stock: 10 },
               { size: 'M', stock: 10 },
               { size: 'L', stock: 10 },
               { size: 'XL', stock: 6 }
            ],
            material: '',
            sizeChart: '',
            seoTitle: '',
            seoDescription: ''
         });
      }
   }, [product, isOpen]);

   if (!isOpen) return null;

   const handleUpload = async (e) => {
      const files = Array.from(e.target.files || []);
      if (!files.length) return;
      const uploadData = new FormData();
      files.forEach((f) => uploadData.append('images', f));

      try {
         setUploading(true);
         const res = await api.post('/upload', uploadData, {
            headers: { 'Content-Type': 'multipart/form-data' }
         });
         const urls = (res.data?.files || []).map((f) => f.url);
         setFormData((prev) => ({ ...prev, images: [...prev.images, ...urls] }));
      } catch (err) {
         alert('Upload failed: ' + (err.response?.data?.message || err.message));
      } finally {
         setUploading(false);
      }
   };

   const handleDragEnd = ({ active, over }) => {
      if (!over || active.id === over.id) return;
      setFormData((prev) => ({
         ...prev,
         images: arrayMove(prev.images, prev.images.indexOf(active.id), prev.images.indexOf(over.id))
      }));
   };

   const sellingPrice = Number(formData.salePrice > 0 ? formData.salePrice : formData.price || 0);
   const cost = Number(formData.costPerItem || 0);
   const profit = sellingPrice > 0 && cost > 0 ? sellingPrice - cost : 0;
   const marginPct = sellingPrice > 0 && cost > 0 ? Math.round((profit / sellingPrice) * 100) : 0;

   const handleSubmit = (e) => {
      e.preventDefault();
      const totalStock = (formData.variants || []).reduce((sum, v) => sum + (parseInt(v.stock, 10) || 0), 0);
      const tags = (formData.tagsInput || '').split(',').map((t) => t.trim()).filter(Boolean);
      const payload = {
         ...formData,
         price: Number(formData.price || 0),
         salePrice: Number(formData.salePrice || 0),
         compareAtPrice: Number(formData.compareAtPrice || 0),
         costPerItem: Number(formData.costPerItem || 0),
         stock: totalStock,
         tags,
         variants: (formData.variants || []).map((v) => ({ size: v.size, stock: parseInt(v.stock, 10) || 0 }))
      };
      delete payload.tagsInput;
      onSave(payload);
   };

   return (
      <div className="fixed inset-0 z-[105] bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4">
         <div className="bg-[#F1F1F1] w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-xl border border-[#DCDCDC] shadow-2xl">
            <div className="sticky top-0 z-20 bg-white border-b border-[#DCDCDC] px-6 py-4 flex items-center justify-between">
               <h2 className="text-base font-semibold text-[#1A1A1A]">
                  {product ? product.name : 'Add product'}
               </h2>
               <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-[#616161] hover:bg-[#F6F6F7]">
                  <X size={18} />
               </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5 text-xs">
               <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                  {/* Main Left Column */}
                  <div className="lg:col-span-2 space-y-5">
                     {/* Title & Description */}
                     <div className="bg-white border border-[#E3E3E3] rounded-xl p-5 space-y-4">
                        <div>
                           <label className="block font-medium text-[#1A1A1A] mb-1.5">Title</label>
                           <input
                              type="text"
                              required
                              placeholder="e.g. Obsidian 320GSM Boxy Tee"
                              value={formData.name}
                              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                              className="w-full h-9 px-3 rounded-lg border border-[#DCDCDC] text-xs focus:outline-none focus:border-[#008060]"
                           />
                        </div>

                        <div>
                           <label className="block font-medium text-[#1A1A1A] mb-1.5">Description</label>
                           <textarea
                              rows={4}
                              required
                              placeholder="Fabric weight, fit silhouette, and detailing..."
                              value={formData.description}
                              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                              className="w-full p-3 rounded-lg border border-[#DCDCDC] text-xs focus:outline-none focus:border-[#008060]"
                           />
                        </div>

                        <div>
                           <label className="block font-medium text-[#1A1A1A] mb-1.5">Material / Fabric</label>
                           <input
                              type="text"
                              placeholder="e.g. 100% Combed Heavyweight Cotton (320GSM)"
                              value={formData.material}
                              onChange={(e) => setFormData({ ...formData, material: e.target.value })}
                              className="w-full h-9 px-3 rounded-lg border border-[#DCDCDC] text-xs focus:outline-none focus:border-[#008060]"
                           />
                        </div>
                     </div>

                     {/* Media */}
                     <div className="bg-white border border-[#E3E3E3] rounded-xl p-5 space-y-4">
                        <div className="flex items-center justify-between">
                           <h3 className="text-sm font-semibold text-[#1A1A1A]">Media</h3>
                           <label className="px-3 py-1.5 rounded-lg border border-[#DCDCDC] bg-[#FAFAFA] hover:bg-[#F1F1F1] font-medium cursor-pointer inline-flex items-center gap-1.5">
                              {uploading ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
                              <span>Upload files</span>
                              <input type="file" multiple accept="image/*" onChange={handleUpload} className="hidden" />
                           </label>
                        </div>

                        {formData.images.length > 0 && (
                           <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                              <SortableContext items={formData.images} strategy={rectSortingStrategy}>
                                 <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                                    {formData.images.map((url, idx) => (
                                       <SortableImage
                                          key={url}
                                          url={url}
                                          index={idx}
                                          onRemove={() => setFormData({ ...formData, images: formData.images.filter((_, i) => i !== idx) })}
                                       />
                                    ))}
                                 </div>
                              </SortableContext>
                           </DndContext>
                        )}

                        <div className="flex gap-2">
                           <input
                              type="url"
                              placeholder="Or paste image URL (e.g. https://...)"
                              value={newImageUrl}
                              onChange={(e) => setNewImageUrl(e.target.value)}
                              className="flex-1 h-8 px-3 rounded-lg border border-[#DCDCDC] text-xs"
                           />
                           <button
                              type="button"
                              onClick={() => {
                                 if (!newImageUrl.trim()) return;
                                 setFormData({ ...formData, images: [...formData.images, newImageUrl.trim()] });
                                 setNewImageUrl('');
                              }}
                              className="px-3 h-8 rounded-lg border border-[#DCDCDC] hover:bg-[#F6F6F7] font-medium"
                           >
                              Add URL
                           </button>
                        </div>
                     </div>

                     {/* Pricing (Shopify Style with Compare-at + Cost Profit Margin) */}
                     <div className="bg-white border border-[#E3E3E3] rounded-xl p-5 space-y-4">
                        <h3 className="text-sm font-semibold text-[#1A1A1A]">Pricing</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                           <div>
                              <label className="block text-[#616161] mb-1">Price (LKR)</label>
                              <input
                                 type="number"
                                 required
                                 value={formData.price}
                                 onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                                 className="w-full h-9 px-3 rounded-lg border border-[#DCDCDC]"
                              />
                           </div>
                           <div>
                              <label className="block text-[#616161] mb-1">Sale / Discount price</label>
                              <input
                                 type="number"
                                 placeholder="0"
                                 value={formData.salePrice}
                                 onChange={(e) => setFormData({ ...formData, salePrice: e.target.value })}
                                 className="w-full h-9 px-3 rounded-lg border border-[#DCDCDC]"
                              />
                           </div>
                           <div>
                              <label className="block text-[#616161] mb-1">Cost per item</label>
                              <input
                                 type="number"
                                 placeholder="0"
                                 value={formData.costPerItem}
                                 onChange={(e) => setFormData({ ...formData, costPerItem: e.target.value })}
                                 className="w-full h-9 px-3 rounded-lg border border-[#DCDCDC]"
                              />
                           </div>
                        </div>
                        {cost > 0 && sellingPrice > 0 && (
                           <div className="pt-2 border-t border-[#F1F1F1] flex items-center gap-6 text-[11px] text-[#616161]">
                              <span>Profit: <strong className="text-[#1A1A1A]">LKR {profit.toLocaleString()}</strong></span>
                              <span>Margin: <strong className="text-emerald-700">{marginPct}%</strong></span>
                           </div>
                        )}
                     </div>

                     {/* Inventory & Variants */}
                     <div className="bg-white border border-[#E3E3E3] rounded-xl p-5 space-y-4">
                        <h3 className="text-sm font-semibold text-[#1A1A1A]">Inventory & Variants</h3>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                           <div>
                              <label className="block text-[#616161] mb-1">SKU (Stock Keeping Unit)</label>
                              <input
                                 type="text"
                                 placeholder="LS-TEE-001"
                                 value={formData.sku}
                                 onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                                 className="w-full h-9 px-3 rounded-lg border border-[#DCDCDC]"
                              />
                           </div>
                           <div>
                              <label className="block text-[#616161] mb-1">Barcode (ISBN, UPC)</label>
                              <input
                                 type="text"
                                 value={formData.barcode}
                                 onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                                 className="w-full h-9 px-3 rounded-lg border border-[#DCDCDC]"
                              />
                           </div>
                        </div>

                        <label className="flex items-center gap-2 cursor-pointer">
                           <input
                              type="checkbox"
                              checked={formData.trackQuantity}
                              onChange={(e) => setFormData({ ...formData, trackQuantity: e.target.checked })}
                              className="accent-[#008060]"
                           />
                           <span>Track quantity</span>
                        </label>

                        {/* Variant Size Quantities */}
                        <div className="space-y-2 pt-2 border-t border-[#F1F1F1]">
                           <div className="flex items-center justify-between">
                              <span className="font-medium text-[#1A1A1A]">Sizes & Stock</span>
                              <div className="flex gap-1.5">
                                 <input
                                    type="text"
                                    placeholder="Add size (e.g. XXL)"
                                    value={newSize}
                                    onChange={(e) => setNewSize(e.target.value.toUpperCase())}
                                    className="w-28 h-7 px-2 rounded border border-[#DCDCDC] text-xs"
                                 />
                                 <button
                                    type="button"
                                    onClick={() => {
                                       if (!newSize.trim()) return;
                                       if (!formData.sizes.includes(newSize.trim())) {
                                          setFormData((prev) => ({
                                             ...prev,
                                             sizes: [...prev.sizes, newSize.trim()],
                                             variants: [...prev.variants, { size: newSize.trim(), stock: 0 }]
                                          }));
                                       }
                                       setNewSize('');
                                    }}
                                    className="px-2.5 h-7 rounded border border-[#DCDCDC] hover:bg-[#F6F6F7] font-medium"
                                 >
                                    Add
                                 </button>
                              </div>
                           </div>

                           <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                              {formData.variants.map((v, idx) => (
                                 <div key={v.size} className="p-2.5 rounded-lg border border-[#E3E3E3] bg-[#FAFAFA] space-y-1">
                                    <div className="flex items-center justify-between">
                                       <span className="font-semibold text-[#1A1A1A]">{v.size}</span>
                                       <button
                                          type="button"
                                          onClick={() => setFormData((prev) => ({
                                             ...prev,
                                             sizes: prev.sizes.filter((s) => s !== v.size),
                                             variants: prev.variants.filter((_, i) => i !== idx)
                                          }))}
                                          className="text-[#8C9196] hover:text-rose-600"
                                       >
                                          <X size={12} />
                                       </button>
                                    </div>
                                    <input
                                       type="number"
                                       min="0"
                                       value={v.stock}
                                       onChange={(e) => {
                                          const next = [...formData.variants];
                                          next[idx] = { ...next[idx], stock: e.target.value };
                                          setFormData({ ...formData, variants: next });
                                       }}
                                       className="w-full h-7 px-2 rounded border border-[#DCDCDC] bg-white text-xs"
                                    />
                                 </div>
                              ))}
                           </div>
                        </div>

                        {/* Colors */}
                        <div className="space-y-2 pt-2 border-t border-[#F1F1F1]">
                           <div className="flex items-center justify-between">
                              <span className="font-medium text-[#1A1A1A]">Colors</span>
                              <div className="flex gap-1.5">
                                 <input
                                    type="text"
                                    placeholder="Add color (e.g. Bone)"
                                    value={newColor}
                                    onChange={(e) => setNewColor(e.target.value)}
                                    className="w-32 h-7 px-2 rounded border border-[#DCDCDC] text-xs"
                                 />
                                 <button
                                    type="button"
                                    onClick={() => {
                                       if (!newColor.trim()) return;
                                       if (!formData.colors.includes(newColor.trim())) {
                                          setFormData((prev) => ({ ...prev, colors: [...prev.colors, newColor.trim()] }));
                                       }
                                       setNewColor('');
                                    }}
                                    className="px-2.5 h-7 rounded border border-[#DCDCDC] hover:bg-[#F6F6F7] font-medium"
                                 >
                                    Add
                                 </button>
                              </div>
                           </div>
                           <div className="flex flex-wrap gap-1.5">
                              {formData.colors.map((c) => (
                                 <span key={c} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#EBEBEB] text-[#303030] font-medium">
                                    {c}
                                    <button type="button" onClick={() => setFormData({ ...formData, colors: formData.colors.filter((x) => x !== c) })}>
                                       <X size={11} />
                                    </button>
                                 </span>
                              ))}
                           </div>
                        </div>
                     </div>
                  </div>

                  {/* Right Sidebar */}
                  <div className="space-y-5">
                     <div className="bg-white border border-[#E3E3E3] rounded-xl p-5 space-y-3">
                        <h3 className="text-sm font-semibold text-[#1A1A1A]">Status</h3>
                        <select
                           value={formData.status}
                           onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                           className="w-full h-9 px-3 rounded-lg border border-[#DCDCDC] bg-white font-medium"
                        >
                           <option value="active">Active</option>
                           <option value="draft">Draft</option>
                           <option value="archived">Archived</option>
                        </select>
                     </div>

                     <div className="bg-white border border-[#E3E3E3] rounded-xl p-5 space-y-4">
                        <h3 className="text-sm font-semibold text-[#1A1A1A]">Product organization</h3>
                        <div>
                           <label className="block text-[#616161] mb-1">Product type</label>
                           <input
                              type="text"
                              value={formData.productType}
                              onChange={(e) => setFormData({ ...formData, productType: e.target.value })}
                              className="w-full h-9 px-3 rounded-lg border border-[#DCDCDC]"
                           />
                        </div>
                        <div>
                           <label className="block text-[#616161] mb-1">Vendor</label>
                           <input
                              type="text"
                              value={formData.vendor}
                              onChange={(e) => setFormData({ ...formData, vendor: e.target.value })}
                              className="w-full h-9 px-3 rounded-lg border border-[#DCDCDC]"
                           />
                        </div>
                        <div>
                           <label className="block text-[#616161] mb-1.5">Collections</label>
                           <div className="space-y-1.5 max-h-40 overflow-y-auto p-2 rounded-lg border border-[#EFEFEF] bg-[#FAFAFA]">
                              {categories.map((cat) => {
                                 const checked = formData.categories.includes(cat._id);
                                 return (
                                    <label key={cat._id} className="flex items-center gap-2 cursor-pointer">
                                       <input
                                          type="checkbox"
                                          checked={checked}
                                          onChange={(e) => {
                                             const next = e.target.checked
                                                ? [...formData.categories, cat._id]
                                                : formData.categories.filter((id) => id !== cat._id);
                                             setFormData({ ...formData, categories: next });
                                          }}
                                          className="accent-[#008060]"
                                       />
                                       <span>{cat.name}</span>
                                    </label>
                                 );
                              })}
                           </div>
                        </div>
                        <div>
                           <label className="block text-[#616161] mb-1">Tags (comma separated)</label>
                           <input
                              type="text"
                              placeholder="summer, heavyweight, drop-01"
                              value={formData.tagsInput}
                              onChange={(e) => setFormData({ ...formData, tagsInput: e.target.value })}
                              className="w-full h-9 px-3 rounded-lg border border-[#DCDCDC]"
                           />
                        </div>
                     </div>
                  </div>
               </div>

               <div className="flex justify-end gap-2 pt-3 border-t border-[#DCDCDC]">
                  <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-[#DCDCDC] bg-white hover:bg-[#F6F6F7] font-medium">
                     Discard
                  </button>
                  <button type="submit" className="px-5 py-2 rounded-lg bg-[#008060] hover:bg-[#006E52] text-white font-semibold">
                     Save product
                  </button>
               </div>
            </form>
         </div>
      </div>
   );
};

const AdminProducts = () => {
   const [searchParams] = useSearchParams();
   const [products, setProducts] = useState([]);
   const [categories, setCategories] = useState([]);
   const [loading, setLoading] = useState(true);
   const [statusTab, setStatusTab] = useState('all'); // 'all' | 'active' | 'draft' | 'archived'
   const [searchTerm, setSearchTerm] = useState(searchParams.get('q') || '');
   const [selectedIds, setSelectedIds] = useState([]);
   const [isModalOpen, setIsModalOpen] = useState(false);
   const [editingProduct, setEditingProduct] = useState(null);
   const [bulkEditOpen, setBulkEditOpen] = useState(false);
   const [bulkRows, setBulkRows] = useState([]);

   const fetchData = async () => {
      setLoading(true);
      try {
         const [prodRes, catRes] = await Promise.all([
            api.get('/products?limit=1000&status=all'),
            api.get('/categories')
         ]);
         setProducts(prodRes.data?.data || []);
         setCategories(catRes.data?.data || []);
      } catch (err) {
         console.error('Failed to fetch products:', err);
      } finally {
         setLoading(false);
      }
   };

   useEffect(() => {
      fetchData();
   }, []);

   useEffect(() => {
      if (searchParams.get('new') === '1') {
         setEditingProduct(null);
         setIsModalOpen(true);
      }
      const qVal = searchParams.get('q');
      if (qVal) setSearchTerm(qVal);
   }, [searchParams]);

   const openBulkSpreadsheet = () => {
      const target = selectedIds.length ? products.filter((p) => selectedIds.includes(p._id)) : filteredProducts;
      setBulkRows(target.map((p) => ({
         _id: p._id,
         name: p.name,
         price: p.price || 0,
         compareAtPrice: p.compareAtPrice || 0,
         cost: p.costPerItem || p.cost || 0,
         stock: p.stock || 0,
         status: p.status || 'active',
         sku: p.sku || ''
      })));
      setBulkEditOpen(true);
   };

   const saveBulkSpreadsheet = async () => {
      try {
         await api.patch('/products/bulk-edit', { rows: bulkRows });
         setBulkEditOpen(false);
         fetchData();
      } catch (err) {
         alert('Bulk spreadsheet save failed: ' + (err.response?.data?.message || err.message));
      }
   };

   const handleCsvImport = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const text = await file.text();
      const parsed = parseCsvText(text);
      if (!parsed.length) return alert('CSV appears empty.');
      try {
         const res = await api.post('/products/import', { products: parsed });
         alert(`Imported ${res.data?.importedCount || parsed.length} product(s)`);
         fetchData();
      } catch (err) {
         alert('CSV import failed: ' + (err.response?.data?.message || err.message));
      }
   };

   const filteredProducts = useMemo(() => {
      return products.filter((p) => {
         const pStatus = p.status || 'active';
         if (statusTab !== 'all' && pStatus !== statusTab) return false;
         const q = searchTerm.trim().toLowerCase();
         if (!q) return true;
         return (
            (p.name || '').toLowerCase().includes(q) ||
            (p.sku || '').toLowerCase().includes(q) ||
            (p.vendor || '').toLowerCase().includes(q)
         );
      });
   }, [products, statusTab, searchTerm]);

   const handleSaveProduct = async (payload) => {
      try {
         if (editingProduct) {
            await api.put(`/products/${editingProduct._id}`, payload);
         } else {
            await api.post('/products', payload);
         }
         setIsModalOpen(false);
         setEditingProduct(null);
         fetchData();
      } catch (err) {
         alert('Save failed: ' + (err.response?.data?.message || err.message));
      }
   };

   const handleBulk = async (action, status) => {
      if (!selectedIds.length) return;
      if (action === 'delete' && !window.confirm(`Delete ${selectedIds.length} products?`)) return;
      try {
         await api.patch('/products/bulk', { ids: selectedIds, action, status });
         setSelectedIds([]);
         fetchData();
      } catch (err) {
         alert('Bulk action failed: ' + (err.response?.data?.message || err.message));
      }
   };

   return (
      <div className="space-y-5 pb-16">
         <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
               <h1 className="text-xl font-semibold text-[#1A1A1A]">Products</h1>
               <p className="text-xs text-[#616161] mt-0.5">Manage store inventory, variant stock, pricing, and visibility.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
               <label className="px-3 py-2 rounded-lg border border-[#DCDCDC] bg-white hover:bg-[#F5F5F5] text-xs font-medium cursor-pointer inline-flex items-center gap-1.5">
                  <Upload size={13} /> Import CSV
                  <input type="file" accept=".csv" className="hidden" onChange={handleCsvImport} />
               </label>
               <button
                  type="button"
                  onClick={() => downloadCsv(
                     'products.csv',
                     ['Title', 'SKU', 'Vendor', 'Type', 'Price', 'Stock', 'Status'],
                     filteredProducts.map((p) => [p.name, p.sku, p.vendor, p.productType, p.price, p.stock, p.status || 'active'])
                  )}
                  className="px-3 py-2 rounded-lg border border-[#DCDCDC] bg-white hover:bg-[#F5F5F5] text-xs font-medium inline-flex items-center gap-1.5"
               >
                  <Download size={13} /> Export CSV
               </button>
               <button
                  type="button"
                  onClick={openBulkSpreadsheet}
                  className="px-3 py-2 rounded-lg border border-[#DCDCDC] bg-white hover:bg-[#F5F5F5] text-xs font-medium inline-flex items-center gap-1.5"
               >
                  <Table2 size={13} /> Bulk Edit
               </button>
               <button
                  type="button"
                  onClick={() => {
                     setEditingProduct(null);
                     setIsModalOpen(true);
                  }}
                  className="px-3.5 py-2 rounded-lg bg-[#008060] hover:bg-[#006E52] text-white text-xs font-semibold inline-flex items-center gap-1.5"
               >
                  <Plus size={14} /> Add product
               </button>
            </div>
         </div>

         <div className="bg-white border border-[#E3E3E3] rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            <div className="px-4 py-3 border-b border-[#EFEFEF] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
               <div className="flex items-center gap-1">
                  {[
                     { id: 'all', label: 'All' },
                     { id: 'active', label: 'Active' },
                     { id: 'draft', label: 'Draft' },
                     { id: 'archived', label: 'Archived' }
                  ].map((t) => (
                     <button
                        key={t.id}
                        type="button"
                        onClick={() => setStatusTab(t.id)}
                        className={cn(
                           "px-3 py-1.5 rounded-lg text-xs font-medium transition-colors",
                           statusTab === t.id ? "bg-[#EBEBEB] text-[#1A1A1A] font-semibold" : "text-[#616161] hover:bg-[#F6F6F7]"
                        )}
                     >
                        {t.label}
                     </button>
                  ))}
               </div>

               <div className="relative w-full sm:w-64">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8C9196]" />
                  <input
                     type="search"
                     placeholder="Filter products..."
                     value={searchTerm}
                     onChange={(e) => setSearchTerm(e.target.value)}
                     className="w-full h-8 pl-8 pr-3 rounded-lg border border-[#DCDCDC] text-xs focus:outline-none focus:border-[#008060]"
                  />
               </div>
            </div>

            {selectedIds.length > 0 && (
               <div className="px-4 py-2.5 bg-[#FAFAFA] border-b border-[#EFEFEF] flex flex-wrap items-center justify-between gap-3 text-xs">
                  <span className="font-semibold text-[#1A1A1A]">{selectedIds.length} selected</span>
                  <div className="flex items-center gap-2">
                     <button type="button" onClick={() => handleBulk('status', 'active')} className="px-2.5 py-1 rounded border border-[#DCDCDC] bg-white hover:bg-[#F1F1F1] font-medium">Set as active</button>
                     <button type="button" onClick={() => handleBulk('status', 'draft')} className="px-2.5 py-1 rounded border border-[#DCDCDC] bg-white hover:bg-[#F1F1F1] font-medium">Set as draft</button>
                     <button type="button" onClick={() => handleBulk('status', 'archived')} className="px-2.5 py-1 rounded border border-[#DCDCDC] bg-white hover:bg-[#F1F1F1] font-medium">Archive</button>
                     <button type="button" onClick={() => handleBulk('delete')} className="px-2.5 py-1 rounded border border-rose-200 text-rose-700 bg-rose-50 hover:bg-rose-100 font-medium">Delete</button>
                  </div>
               </div>
            )}

            <div className="overflow-x-auto">
               <table className="w-full text-left text-xs min-w-[760px]">
                  <thead className="bg-[#FAFAFA] text-[#616161] border-b border-[#EFEFEF]">
                     <tr>
                        <th className="pl-4 py-3 w-8">
                           <button
                              type="button"
                              onClick={() => setSelectedIds(selectedIds.length === filteredProducts.length ? [] : filteredProducts.map((p) => p._id))}
                              className="text-[#8C9196]"
                           >
                              {selectedIds.length > 0 && selectedIds.length === filteredProducts.length
                                 ? <CheckSquare size={15} className="text-[#008060]" />
                                 : <Square size={15} />}
                           </button>
                        </th>
                        <th className="px-3 py-3 font-medium">Product</th>
                        <th className="px-3 py-3 font-medium">Status</th>
                        <th className="px-3 py-3 font-medium">Inventory</th>
                        <th className="px-3 py-3 font-medium">Type</th>
                        <th className="px-3 py-3 font-medium">Price</th>
                        <th className="px-4 py-3 font-medium text-right">Actions</th>
                     </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F1F1]">
                     {loading ? (
                        <tr><td colSpan="7" className="py-12 text-center text-[#6D7175]">Loading products...</td></tr>
                     ) : filteredProducts.length === 0 ? (
                        <tr><td colSpan="7" className="py-12 text-center text-[#6D7175]">No products match your filter.</td></tr>
                     ) : (
                        filteredProducts.map((p) => {
                           const st = p.status || 'active';
                           const varCount = p.variants?.length || p.sizes?.length || 1;
                           return (
                              <tr
                                 key={p._id}
                                 onClick={() => {
                                    setEditingProduct(p);
                                    setIsModalOpen(true);
                                 }}
                                 className="hover:bg-[#FAFAFA] cursor-pointer"
                              >
                                 <td
                                    className="pl-4 py-3"
                                    onClick={(e) => {
                                       e.stopPropagation();
                                       setSelectedIds((prev) =>
                                          prev.includes(p._id) ? prev.filter((x) => x !== p._id) : [...prev, p._id]
                                       );
                                    }}
                                 >
                                    {selectedIds.includes(p._id)
                                       ? <CheckSquare size={15} className="text-[#008060]" />
                                       : <Square size={15} className="text-[#C4C4C4]" />}
                                 </td>
                                 <td className="px-3 py-3">
                                    <div className="flex items-center gap-3">
                                       <img src={p.images?.[0] || '/images/products/tee-black.jpg'} alt="" className="w-9 h-10 object-cover rounded border border-[#E3E3E3] bg-[#F6F6F7] shrink-0" />
                                       <span className="font-medium text-[#1A1A1A]">{p.name}</span>
                                    </div>
                                 </td>
                                 <td className="px-3 py-3">
                                    <span className={cn(
                                       "px-2 py-0.5 rounded-full text-[11px] font-medium capitalize",
                                       st === 'active' ? 'bg-emerald-50 text-emerald-700' : st === 'draft' ? 'bg-sky-50 text-sky-700' : 'bg-slate-100 text-slate-600'
                                    )}>
                                       {st}
                                    </span>
                                 </td>
                                 <td className="px-3 py-3 text-[#616161]">
                                    <span className={Number(p.stock) <= 5 ? 'text-rose-600 font-medium' : ''}>
                                       {p.stock || 0} in stock
                                    </span> for {varCount} variants
                                 </td>
                                 <td className="px-3 py-3 text-[#616161]">{p.productType || p.category?.name || 'Apparel'}</td>
                                 <td className="px-3 py-3 font-medium text-[#1A1A1A] tabular-nums">
                                    LKR {Number(p.salePrice > 0 ? p.salePrice : p.price).toLocaleString()}
                                 </td>
                                 <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                                    <div className="inline-flex items-center gap-1">
                                       <a
                                          href={`/products/${p._id}`}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="p-1.5 rounded hover:bg-[#EBEBEB] text-[#616161]"
                                          title="Preview on storefront"
                                       >
                                          <ExternalLink size={14} />
                                       </a>
                                       <button
                                          type="button"
                                          onClick={() => {
                                             setEditingProduct(p);
                                             setIsModalOpen(true);
                                          }}
                                          className="p-1.5 rounded hover:bg-[#EBEBEB] text-[#616161]"
                                          title="Edit product"
                                       >
                                          <Edit2 size={14} />
                                       </button>
                                       <button
                                          type="button"
                                          onClick={async () => {
                                             if (!window.confirm(`Delete ${p.name}?`)) return;
                                             await api.delete(`/products/${p._id}`);
                                             fetchData();
                                          }}
                                          className="p-1.5 rounded hover:bg-rose-50 text-rose-600"
                                          title="Delete product"
                                       >
                                          <Trash2 size={14} />
                                       </button>
                                    </div>
                                 </td>
                              </tr>
                           );
                        })
                     )}
                  </tbody>
               </table>
            </div>
         </div>

         <ProductModal
            isOpen={isModalOpen}
            onClose={() => {
               setIsModalOpen(false);
               setEditingProduct(null);
            }}
            product={editingProduct}
            onSave={handleSaveProduct}
            categories={categories}
         />

         <ShopifyModal
            open={bulkEditOpen}
            onClose={() => setBulkEditOpen(false)}
            title="Spreadsheet Bulk Product Editor"
            subtitle="Edit pricing, SKU, stock, and status in bulk across products."
            maxWidth="max-w-5xl"
            footer={(
               <>
                  <button type="button" onClick={() => setBulkEditOpen(false)} className="px-3.5 py-2 rounded-lg border text-xs">Cancel</button>
                  <button type="button" onClick={saveBulkSpreadsheet} className="px-4 py-2 rounded-lg bg-[#008060] text-white text-xs font-semibold">Save All Changes</button>
               </>
            )}
         >
            <div className="overflow-x-auto max-h-[60vh]">
               <table className="w-full text-left text-xs min-w-[760px]">
                  <thead className="bg-[#FAFAFA] border-b text-[#616161]">
                     <tr>
                        <th className="py-2 px-2">Title</th>
                        <th className="py-2 px-2">SKU</th>
                        <th className="py-2 px-2">Price</th>
                        <th className="py-2 px-2">Compare At</th>
                        <th className="py-2 px-2">Cost</th>
                        <th className="py-2 px-2">Stock</th>
                        <th className="py-2 px-2">Status</th>
                     </tr>
                  </thead>
                  <tbody className="divide-y">
                     {bulkRows.map((r, i) => (
                        <tr key={r._id}>
                           <td className="py-1.5 px-2 font-medium max-w-[200px] truncate">{r.name}</td>
                           <td className="py-1.5 px-2"><input value={r.sku} onChange={(e) => setBulkRows((p) => p.map((x, idx) => (idx === i ? { ...x, sku: e.target.value } : x)))} className="w-28 px-2 py-1 border rounded" /></td>
                           <td className="py-1.5 px-2"><input type="number" value={r.price} onChange={(e) => setBulkRows((p) => p.map((x, idx) => (idx === i ? { ...x, price: e.target.value } : x)))} className="w-24 px-2 py-1 border rounded" /></td>
                           <td className="py-1.5 px-2"><input type="number" value={r.compareAtPrice} onChange={(e) => setBulkRows((p) => p.map((x, idx) => (idx === i ? { ...x, compareAtPrice: e.target.value } : x)))} className="w-24 px-2 py-1 border rounded" /></td>
                           <td className="py-1.5 px-2"><input type="number" value={r.cost} onChange={(e) => setBulkRows((p) => p.map((x, idx) => (idx === i ? { ...x, cost: e.target.value } : x)))} className="w-24 px-2 py-1 border rounded" /></td>
                           <td className="py-1.5 px-2"><input type="number" value={r.stock} onChange={(e) => setBulkRows((p) => p.map((x, idx) => (idx === i ? { ...x, stock: e.target.value } : x)))} className="w-20 px-2 py-1 border rounded" /></td>
                           <td className="py-1.5 px-2">
                              <select value={r.status} onChange={(e) => setBulkRows((p) => p.map((x, idx) => (idx === i ? { ...x, status: e.target.value } : x)))} className="px-2 py-1 border rounded">
                                 <option value="active">active</option>
                                 <option value="draft">draft</option>
                                 <option value="archived">archived</option>
                              </select>
                           </td>
                        </tr>
                     ))}
                  </tbody>
               </table>
            </div>
         </ShopifyModal>
      </div>
   );
};

export default AdminProducts;
