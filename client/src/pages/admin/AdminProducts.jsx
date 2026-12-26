import React, { useState, useEffect, useMemo, useRef } from 'react';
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
   Table2,
   RefreshCw,
   Ruler,
   Copy,
   ListOrdered,
   ChevronUp,
   ChevronDown
} from 'lucide-react';
import { cn } from '../../utils/cn';
import { STORE_PRODUCT_TYPES, canonicalCategoryKey } from '../../utils/categories';
import api from '../../services/api';
import { offSale, shopDate } from '../../utils/saleState';
import { sortByFeatured } from '../../utils/productSort';
import { ShopifyModal } from '../../components/admin/EnterprisePrimitives';
import { downloadCsv, parseCsvText } from '../../utils/adminFormatters';
import { compressImageFileForUpload } from '../../utils/imageOptimizer';
import { DndContext, closestCenter, MouseSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, rectSortingStrategy, verticalListSortingStrategy, useSortable, arrayMove } from '@dnd-kit/sortable';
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

const SIZE_CHART_PRESETS = {
   tops: {
      label: 'Tops / Polos',
      unit: 'cm',
      fitNote: 'Measurements taken flat on garment. Choose your normal size for a contemporary structured fit.',
      columns: ['Chest', 'Shoulder', 'Length'],
      rows: [
         { size: 'S', values: ['104', '47', '69'] },
         { size: 'M', values: ['110', '49', '71'] },
         { size: 'L', values: ['116', '51', '73'] },
         { size: 'XL', values: ['122', '53', '75'] }
      ]
   },
   outerwear: {
      label: 'Jackets / Shirts',
      unit: 'cm',
      fitNote: 'Tailored relaxed block designed for clean layering over tees or knitwear.',
      columns: ['Chest', 'Shoulder', 'Sleeve', 'Length'],
      rows: [
         { size: 'S', values: ['110', '49', '61', '67'] },
         { size: 'M', values: ['116', '51', '62.5', '69'] },
         { size: 'L', values: ['122', '53', '64', '71'] },
         { size: 'XL', values: ['128', '55', '65.5', '73'] }
      ]
   },
   trousers: {
      label: 'Trousers / Chinos',
      unit: 'cm',
      fitNote: 'Tapered silhouette with clean waist grading; take your true waist size.',
      columns: ['Waist', 'Hip', 'Inseam', 'Outseam'],
      rows: [
         { size: '30', values: ['78', '102', '74', '101'] },
         { size: '32', values: ['83', '107', '75', '103'] },
         { size: '34', values: ['88', '112', '76', '105'] },
         { size: '36', values: ['93', '117', '77', '107'] }
      ]
   }
};

const COMMON_SIZES = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL'];
const WAIST_SIZES = ['28', '30', '32', '34', '36', '38', '40', '42'];
const COMMON_COLORS = ['Black', 'White', 'Navy', 'Grey', 'Charcoal', 'Beige', 'Brown', 'Olive', 'Green', 'Sage', 'Blue', 'Sky Blue', 'Maroon', 'Red', 'Cream'];
const SIZE_ORDER = [...COMMON_SIZES, ...WAIST_SIZES];
const sortSizes = (list) =>
   [...list].sort((a, b) => {
      const ia = SIZE_ORDER.indexOf(a);
      const ib = SIZE_ORDER.indexOf(b);
      if (ia === -1 && ib === -1) return String(a).localeCompare(String(b));
      if (ia === -1) return 1;
      if (ib === -1) return -1;
      return ia - ib;
   });
const NEW_OPTION = '__new__';

/** A select that lists known values and lets staff add a new one without free-typing every time. */
const PickOrAdd = ({ value, options, onChange, placeholder, addLabel, required = false }) => {
   const [adding, setAdding] = useState(false);
   const [draft, setDraft] = useState('');
   const known = options.includes(value) || !value;
   if (adding) {
      return (
         <div className="flex gap-1.5">
            <input
               autoFocus
               type="text"
               value={draft}
               placeholder={addLabel}
               onChange={(e) => setDraft(e.target.value)}
               onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                     e.preventDefault();
                     if (draft.trim()) onChange(draft.trim());
                     setAdding(false);
                     setDraft('');
                  }
                  if (e.key === 'Escape') setAdding(false);
               }}
               className="flex-1 h-9 px-3 rounded-lg border border-[#008060] text-xs focus:outline-none"
            />
            <button
               type="button"
               onClick={() => {
                  if (draft.trim()) onChange(draft.trim());
                  setAdding(false);
                  setDraft('');
               }}
               className="px-3 h-9 rounded-lg bg-[#1A1A1A] text-white text-xs font-medium"
            >
               Add
            </button>
            <button type="button" onClick={() => setAdding(false)} className="px-2 h-9 rounded-lg border border-[#DCDCDC] text-xs">
               Cancel
            </button>
         </div>
      );
   }
   return (
      <select
         required={required}
         value={value}
         onChange={(e) => {
            if (e.target.value === NEW_OPTION) setAdding(true);
            else onChange(e.target.value);
         }}
         className="w-full h-9 px-3 rounded-lg border border-[#DCDCDC] bg-white text-xs font-medium"
      >
         <option value="">{placeholder}</option>
         {!known && <option value={value}>{value}</option>}
         {options.map((o) => (
            <option key={o} value={o}>{o}</option>
         ))}
         <option value={NEW_OPTION}>+ {addLabel}</option>
      </select>
   );
};

/** Chip toggles: click a suggestion to add it, click the x on a chosen one to remove it. */
const ChipPicker = ({ selected, suggestions, onAdd, onRemove, addPlaceholder, emptyHint }) => {
   const [draft, setDraft] = useState('');
   const remaining = suggestions.filter((sug) => !selected.some((x) => x.toLowerCase() === sug.toLowerCase()));
   const commit = () => {
      const v = draft.trim();
      if (v && !selected.some((x) => x.toLowerCase() === v.toLowerCase())) onAdd(v);
      setDraft('');
   };
   return (
      <div className="space-y-2">
         <div className="flex flex-wrap gap-1.5 min-h-[28px]">
            {selected.length === 0 && <span className="text-[11px] text-[#8C9196] py-1">{emptyHint}</span>}
            {selected.map((c) => (
               <span key={c} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#1A1A1A] text-white font-medium">
                  {c}
                  <button type="button" aria-label={`Remove ${c}`} onClick={() => onRemove(c)} className="opacity-70 hover:opacity-100">
                     <X size={11} />
                  </button>
               </span>
            ))}
         </div>
         {remaining.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
               {remaining.map((sug) => (
                  <button
                     key={sug}
                     type="button"
                     onClick={() => onAdd(sug)}
                     className="px-2.5 py-1 rounded-full border border-dashed border-[#C9CCCF] text-[#4A4A4A] hover:border-[#008060] hover:text-[#008060] font-medium"
                  >
                     + {sug}
                  </button>
               ))}
            </div>
         )}
         <div className="flex gap-1.5">
            <input
               type="text"
               value={draft}
               placeholder={addPlaceholder}
               onChange={(e) => setDraft(e.target.value)}
               onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                     e.preventDefault();
                     commit();
                  }
               }}
               className="flex-1 h-7 px-2 rounded border border-[#DCDCDC] text-xs"
            />
            <button type="button" onClick={commit} className="px-2.5 h-7 rounded border border-[#DCDCDC] hover:bg-[#F6F6F7] font-medium">
               Add
            </button>
         </div>
      </div>
   );
};

function computeEan13CheckDigit(twelveDigits) {
   let sum = 0;
   for (let i = 0; i < 12; i += 1) {
      const d = Number(twelveDigits[i]) || 0;
      sum += i % 2 === 0 ? d : d * 3;
   }
   return String((10 - (sum % 10)) % 10);
}

function collectExistingCodeSets(productsList = [], excludeId = null) {
   const usedSkus = new Set();
   const usedBarcodes = new Set();
   for (const p of productsList) {
      if (!p || (excludeId && String(p._id) === String(excludeId))) continue;
      if (p.sku) usedSkus.add(String(p.sku).trim().toUpperCase());
      if (p.barcode) usedBarcodes.add(String(p.barcode).trim());
      if (Array.isArray(p.variants)) {
         for (const v of p.variants) {
            if (v?.sku) usedSkus.add(String(v.sku).trim().toUpperCase());
            if (v?.barcode) usedBarcodes.add(String(v.barcode).trim());
         }
      }
   }
   return { usedSkus, usedBarcodes };
}

function generateClientSku(productType, name, usedSkus) {
   const clean = `${productType || ''} ${name || ''}`.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
   const prefix = clean.length >= 2 ? clean.slice(0, 3).padEnd(3, 'X') : 'PRD';
   for (let i = 0; i < 40; i += 1) {
      const rand = Math.random().toString(36).slice(2, 8).toUpperCase().padEnd(6, '0');
      const candidate = `LS-${prefix}-${rand}`;
      if (!usedSkus.has(candidate)) return candidate;
   }
   return `LS-${prefix}-${Date.now().toString(36).toUpperCase()}`;
}

function generateClientBarcode(usedBarcodes) {
   for (let i = 0; i < 60; i += 1) {
      const nine = String(Math.floor(100000000 + Math.random() * 900000000));
      const base = `200${nine}`;
      const candidate = `${base}${computeEan13CheckDigit(base)}`;
      if (!usedBarcodes.has(candidate)) return candidate;
   }
   const base = `209${String(Date.now()).slice(-9)}`;
   return `${base}${computeEan13CheckDigit(base)}`;
}

const FEATURED_SLOTS = 12;

function FeaturedRow({ product, index, total, onMove }) {
   const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: product._id });
   const onHome = index < FEATURED_SLOTS;
   return (
      <li
         ref={setNodeRef}
         style={{ transform: CSS.Transform.toString(transform), transition }}
         className={cn(
            'flex items-center gap-3 px-3 py-2 bg-white border rounded-lg',
            isDragging ? 'border-[#008060] shadow-lg relative z-10' : 'border-[#E3E3E3]'
         )}
      >
         <button type="button" {...attributes} {...listeners} className="p-1 text-[#8C9196] cursor-grab active:cursor-grabbing touch-none" aria-label={`Drag ${product.name}`}>
            <GripVertical size={16} />
         </button>
         <span className={cn('w-7 text-xs font-semibold tabular-nums', onHome ? 'text-[#008060]' : 'text-[#8C9196]')}>{index + 1}</span>
         <img src={product.images?.[0] || '/images/products/tee-black.jpg'} alt="" className="w-9 h-10 object-cover rounded border border-[#E3E3E3] bg-[#F6F6F7] shrink-0" />
         <span className="flex-1 min-w-0">
            <span className="block text-xs font-medium text-[#1A1A1A] truncate">{product.name}</span>
            <span className="block text-[11px] text-[#8C9196]">
               {product.productType || 'Apparel'}{product.inStoreOnly ? ' · Shop only' : ''}
            </span>
         </span>
         <span className="flex flex-col">
            <button type="button" disabled={index === 0} onClick={() => onMove(index, index - 1)} className="p-0.5 text-[#616161] disabled:opacity-25" aria-label="Move up"><ChevronUp size={14} /></button>
            <button type="button" disabled={index === total - 1} onClick={() => onMove(index, index + 1)} className="p-0.5 text-[#616161] disabled:opacity-25" aria-label="Move down"><ChevronDown size={14} /></button>
         </span>
      </li>
   );
}

function FeaturedOrderModal({ open, onClose, products, onSaved }) {
   const [order, setOrder] = useState([]);
   const [saving, setSaving] = useState(false);
   const sensors = useSensors(
      useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
      useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 6 } })
   );

   useEffect(() => {
      if (!open) return;
      // Start from what the shop shows today: placed products first, then rating/newest
      const visible = (products || []).filter((p) => (p.status || 'active') === 'active');
      setOrder(sortByFeatured(visible));
   }, [open, products]);

   const move = (from, to) => setOrder((prev) => arrayMove(prev, from, to));

   const save = async () => {
      setSaving(true);
      try {
         await api.put('/products/featured-order', { ids: order.map((p) => p._id) });
         onSaved();
      } catch (err) {
         alert('Saving the featured order failed: ' + (err.response?.data?.message || err.message));
      } finally {
         setSaving(false);
      }
   };

   return (
      <ShopifyModal
         open={open}
         onClose={onClose}
         title="Featured order"
         subtitle={`Drag products into the order you want. The first ${FEATURED_SLOTS} show in the homepage Featured section.`}
         footer={(
            <div className="flex justify-end gap-2">
               <button type="button" onClick={onClose} className="px-3.5 py-2 rounded-lg border text-xs">Cancel</button>
               <button type="button" onClick={save} disabled={saving || order.length === 0} className="px-4 py-2 rounded-lg bg-[#008060] text-white text-xs font-semibold disabled:opacity-60">
                  {saving ? 'Saving...' : 'Save order'}
               </button>
            </div>
         )}
      >
         {order.length === 0 ? (
            <p className="text-xs text-[#616161]">No active products yet.</p>
         ) : (
            <DndContext
               sensors={sensors}
               collisionDetection={closestCenter}
               onDragEnd={({ active, over }) => {
                  if (!over || active.id === over.id) return;
                  setOrder((prev) => arrayMove(prev, prev.findIndex((p) => p._id === active.id), prev.findIndex((p) => p._id === over.id)));
               }}
            >
               <SortableContext items={order.map((p) => p._id)} strategy={verticalListSortingStrategy}>
                  <ol className="space-y-1.5">
                     {order.map((p, idx) => (
                        <React.Fragment key={p._id}>
                           {idx === FEATURED_SLOTS && (
                              <li className="pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#8C9196]">Not on the homepage (still in the shop list)</li>
                           )}
                           <FeaturedRow product={p} index={idx} total={order.length} onMove={move} />
                        </React.Fragment>
                     ))}
                  </ol>
               </SortableContext>
            </DndContext>
         )}
      </ShopifyModal>
   );
}

const ProductModal = ({ isOpen, onClose, product, onSave, onDuplicate, categories, launches, existingProducts = [] }) => {
   const [formData, setFormData] = useState({
      name: '',
      description: '',
      price: '',
      salePrice: '',
      compareAtPrice: '',
      costPerItem: '',
      status: 'active',
      inStoreOnly: false,
      notForSale: false,
      launch: '',
      vendor: 'Latest Smart',
      productType: '',
      tags: [],
      sku: '',
      barcode: '',
      trackQuantity: true,
      continueSellingOutOfStock: false,
      categories: [],
      images: [],
      colors: [],
      sizes: ['S', 'M', 'L', 'XL'],
      variants: [
         { size: 'S', stock: 0 },
         { size: 'M', stock: 0 },
         { size: 'L', stock: 0 },
         { size: 'XL', stock: 0 }
      ],
      material: '',
      sizeChart: '',
      sizeChartData: {
         unit: 'cm',
         fitNote: '',
         columns: ['Chest', 'Shoulder', 'Length'],
         rows: []
      },
      seoTitle: '',
      seoDescription: ''
   });
   const [newImageUrl, setNewImageUrl] = useState('');
   const [newSize, setNewSize] = useState('');
   const [formError, setFormError] = useState('');
   const [uploading, setUploading] = useState(false);
   const [uploadingChart, setUploadingChart] = useState(false);

   // Values already used across the catalogue, offered as one-click choices
   const pickOptions = useMemo(() => {
      const uniq = (list) => {
         const seen = new Map();
         list.forEach((v) => {
            const t = String(v || '').trim();
            if (t && !seen.has(t.toLowerCase())) seen.set(t.toLowerCase(), t);
         });
         return [...seen.values()];
      };
      const typeKeys = new Set(STORE_PRODUCT_TYPES.map((t) => canonicalCategoryKey(t)));
      const extraTypes = uniq(existingProducts.map((p) => p.productType)).filter(
         (t) => !/^apparel$/i.test(t) && !typeKeys.has(canonicalCategoryKey(t))
      );
      return {
         types: [...STORE_PRODUCT_TYPES, ...extraTypes],
         vendors: uniq(['Latest Smart', ...existingProducts.map((p) => p.vendor)]),
         colors: uniq([...existingProducts.flatMap((p) => p.colors || []), ...COMMON_COLORS]),
         tags: uniq(existingProducts.flatMap((p) => p.tags || []))
      };
   }, [existingProducts]);

   const existingCodes = useMemo(
      () => collectExistingCodeSets(existingProducts, product?._id),
      [existingProducts, product]
   );
   const existingCodesRef = useRef(existingCodes);
   existingCodesRef.current = existingCodes;

   const sensors = useSensors(
      useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
      useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } })
   );

   useEffect(() => {
      if (!isOpen) return;
      setFormError('');
      const codesSnapshot = existingCodesRef.current;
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

      const rawProduct = { ...product };
      delete rawProduct._id;
      delete rawProduct.id;
      delete rawProduct.reviews;
      delete rawProduct.rating;
      delete rawProduct.numReviews;
      delete rawProduct.createdAt;
      delete rawProduct.updatedAt;
      delete rawProduct.__v;

      setFormData({
         ...rawProduct,
         categories: productCategories,
         images: (product.images || []).filter(Boolean),
         colors: Array.isArray(product.colors) ? product.colors : [],
         sizes: product.sizes?.length ? product.sizes : ['S', 'M', 'L', 'XL'],
         variants,
            status: product.status || 'active',
            inStoreOnly: Boolean(product.inStoreOnly),
            notForSale: Boolean(product.notForSale),
            launch: product.launch?._id || '',
            vendor: product.vendor || 'Latest Smart',
            productType: /^apparel$/i.test(product.productType || '') ? '' : (product.productType || ''),
            tags: Array.isArray(product.tags) ? product.tags : [],
            sku: product.sku || '',
            barcode: product.barcode || '',
            compareAtPrice: product.compareAtPrice || '',
            costPerItem: product.costPerItem || '',
            salePrice: product.salePrice || '',
            material: product.material || '',
            sizeChart: product.sizeChart || '',
            sizeChartData: {
               unit: product.sizeChartData?.unit === 'in' ? 'in' : 'cm',
               fitNote: product.sizeChartData?.fitNote || '',
               columns: product.sizeChartData?.columns?.length ? product.sizeChartData.columns : ['Chest', 'Shoulder', 'Length'],
               rows: Array.isArray(product.sizeChartData?.rows)
                  ? product.sizeChartData.rows.map((r) => ({
                     size: r.size || '',
                     values: Array.isArray(r.values) ? r.values : []
                  }))
                  : []
            },
            trackQuantity: true,
            continueSellingOutOfStock: Boolean(product.continueSellingOutOfStock),
            seoTitle: product.seoTitle || '',
            seoDescription: product.seoDescription || ''
         });
      } else {
         const initialSku = generateClientSku('', '', codesSnapshot.usedSkus);
         const initialBarcode = generateClientBarcode(codesSnapshot.usedBarcodes);
         setFormData({
            name: '',
            description: '',
            price: '',
            salePrice: '',
            compareAtPrice: '',
            costPerItem: '',
            status: 'active',
            inStoreOnly: false,
            notForSale: false,
            launch: '',
            vendor: 'Latest Smart',
            productType: '',
            tags: [],
            sku: initialSku,
            barcode: initialBarcode,
            trackQuantity: true,
            continueSellingOutOfStock: false,
            categories: [],
            images: [],
            colors: [],
            sizes: ['S', 'M', 'L', 'XL'],
            variants: [
               { size: 'S', stock: 0 },
               { size: 'M', stock: 0 },
               { size: 'L', stock: 0 },
               { size: 'XL', stock: 0 }
            ],
            material: '',
            sizeChart: '',
            sizeChartData: {
               unit: 'cm',
               fitNote: '',
               columns: ['Chest', 'Shoulder', 'Length'],
               rows: []
            },
            seoTitle: '',
            seoDescription: ''
         });
      }
   }, [product, isOpen]);

   if (!isOpen) return null;

   const skuNormalized = String(formData.sku || '').trim().toUpperCase();
   const isDuplicateSku = Boolean(skuNormalized && existingCodes.usedSkus.has(skuNormalized));
   const barcodeNormalized = String(formData.barcode || '').trim();
   const isDuplicateBarcode = Boolean(barcodeNormalized && existingCodes.usedBarcodes.has(barcodeNormalized));

   const regenerateSku = () => {
      const nextSku = generateClientSku(formData.productType, formData.name, existingCodes.usedSkus);
      setFormData((prev) => ({ ...prev, sku: nextSku }));
   };

   const regenerateBarcode = () => {
      const nextBarcode = generateClientBarcode(existingCodes.usedBarcodes);
      setFormData((prev) => ({ ...prev, barcode: nextBarcode }));
   };

   const applySizeChartPreset = (presetKey) => {
      const preset = SIZE_CHART_PRESETS[presetKey];
      if (!preset) return;
      setFormData((prev) => ({
         ...prev,
         sizeChartData: {
            unit: preset.unit,
            fitNote: preset.fitNote,
            columns: [...preset.columns],
            rows: preset.rows.map((r) => ({ size: r.size, values: [...r.values] }))
         }
      }));
   };

   const syncChartRowsFromVariants = () => {
      const variantSizes = (formData.variants || []).map((v) => v.size).filter(Boolean);
      const uniqueSizes = [...new Set(variantSizes.length ? variantSizes : formData.sizes || ['S', 'M', 'L', 'XL'])];
      setFormData((prev) => {
         const chart = prev.sizeChartData || { unit: 'cm', fitNote: '', columns: ['Chest', 'Shoulder', 'Length'], rows: [] };
         const existingMap = new Map((chart.rows || []).map((r) => [r.size, r.values]));
         const cols = chart.columns?.length ? chart.columns : ['Chest', 'Shoulder', 'Length'];
         const nextRows = uniqueSizes.map((sz) => ({
            size: sz,
            values: cols.map((_, idx) => existingMap.get(sz)?.[idx] || '')
         }));
         return {
            ...prev,
            sizeChartData: { ...chart, columns: cols, rows: nextRows }
         };
      });
   };

   const handleUploadSizeChart = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
         setUploadingChart(true);
         const optimized = await compressImageFileForUpload(file, { maxWidth: 1400, quality: 0.86 });
         const uploadData = new FormData();
         uploadData.append('images', optimized);
         const res = await api.post('/upload', uploadData, {
            headers: { 'Content-Type': 'multipart/form-data' }
         });
         const url = res.data?.files?.[0]?.url || '';
         if (url) {
            setFormData((prev) => ({ ...prev, sizeChart: url }));
         }
      } catch (err) {
         alert('Size chart upload failed: ' + (err.response?.data?.message || err.message));
      } finally {
         setUploadingChart(false);
         e.target.value = '';
      }
   };

   const handleUpload = async (e) => {
      const files = Array.from(e.target.files || []);
      if (!files.length) return;

      try {
         setUploading(true);
         const optimizedFiles = await Promise.all(
            files.map((f) => compressImageFileForUpload(f, { maxWidth: 1400, quality: 0.86 }))
         );
         const uploadData = new FormData();
         optimizedFiles.forEach((f) => uploadData.append('images', f));
         const res = await api.post('/upload', uploadData, {
            headers: { 'Content-Type': 'multipart/form-data' }
         });
         const urls = (res.data?.files || []).map((f) => f.url);
         setFormData((prev) => ({ ...prev, images: [...new Set([...prev.images, ...urls])] }));
      } catch (err) {
         alert('Upload failed: ' + (err.response?.data?.message || err.message));
      } finally {
         setUploading(false);
         e.target.value = '';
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
      const price = Number(formData.price || 0);
      const sale = Number(formData.salePrice || 0);
      const problems = [];
      if (!String(formData.productType || '').trim()) problems.push('Choose a category.');
      if (!formData.inStoreOnly && !(price > 0)) problems.push('Price must be more than 0.');
      if (sale < 0 || Number(formData.costPerItem || 0) < 0) problems.push('Prices cannot be negative.');
      if (sale > 0 && price > 0 && sale >= price) problems.push('Sale price must be lower than the regular price (leave it empty for no sale).');
      if ((formData.variants || []).some((v) => (parseInt(v.stock, 10) || 0) < 0)) problems.push('Stock cannot be negative.');
      if (formData.status === 'active' && (formData.images || []).length === 0) {
         problems.push('Add at least one photo before making the product active (or save it as Draft).');
      }
      if (problems.length) {
         setFormError(problems.join(' '));
         return;
      }
      setFormError('');
      const totalStock = (formData.variants || []).reduce((sum, v) => sum + Math.max(0, parseInt(v.stock, 10) || 0), 0);
      const tags = (formData.tags || []).map((t) => String(t).trim()).filter(Boolean);
      const rawChart = formData.sizeChartData || {};
      const cleanedColumns = (rawChart.columns || []).map((c) => String(c || '').trim()).filter(Boolean);
      const cleanedRows = (rawChart.rows || [])
         .map((r) => ({
            size: String(r.size || '').trim(),
            values: cleanedColumns.map((_, idx) => String(r.values?.[idx] ?? '').trim())
         }))
         .filter((r) => r.size || r.values.some(Boolean));

      const payload = {
         ...formData,
         price: Number(formData.price || 0),
         salePrice: Number(formData.salePrice || 0),
         compareAtPrice: Number(formData.compareAtPrice || 0),
         costPerItem: Number(formData.costPerItem || 0),
         stock: totalStock,
         tags,
         sizeChartData: {
            unit: rawChart.unit === 'in' ? 'in' : 'cm',
            fitNote: String(rawChart.fitNote || '').trim(),
            columns: cleanedColumns,
            rows: cleanedRows
         },
         sizes: (formData.variants || []).map((v) => v.size).filter(Boolean),
         variants: (formData.variants || []).map((v) => ({
            ...v,
            size: v.size,
            stock: Math.max(0, parseInt(v.stock, 10) || 0),
            sku: v.sku || '',
            barcode: v.barcode || ''
         }))
      };
      onSave(payload);
   };

   return (
      <div className="fixed inset-0 z-[105] bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4">
         <div className="bg-[#F1F1F1] w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-xl border border-[#DCDCDC] shadow-2xl">
            <div className="sticky top-0 z-20 bg-white border-b border-[#DCDCDC] px-6 py-4 flex items-center justify-between gap-3">
               <h2 className="text-base font-semibold text-[#1A1A1A]">
                  {product?._id ? product.name : product ? `Duplicate: ${product.name.replace(/ \(Copy\)$/, '')}` : 'Add product'}
               </h2>
               <div className="flex items-center gap-2">
                  {product?._id && onDuplicate && (
                     <button
                        type="button"
                        onClick={() => onDuplicate(product)}
                        className="px-3 py-1.5 rounded-lg border border-[#DCDCDC] bg-white hover:bg-[#F6F6F7] text-xs font-medium text-[#1A1A1A] inline-flex items-center gap-1.5"
                     >
                        <Copy size={13} /> Duplicate
                     </button>
                  )}
                  <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-[#616161] hover:bg-[#F6F6F7]">
                     <X size={18} />
                  </button>
               </div>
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
                              <label className="block text-[#616161] mb-1">
                                 Price (LKR){formData.inStoreOnly && <span className="text-[#8C9196]"> · optional, not shown for shop-only</span>}
                              </label>
                              <input
                                 type="number"
                                 required={!formData.inStoreOnly}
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
                              <div className="flex items-center justify-between mb-1">
                                 <label className="block text-[#616161]">SKU (Stock Keeping Unit)</label>
                                 <button
                                    type="button"
                                    onClick={regenerateSku}
                                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#008060] hover:text-[#006E52]"
                                 >
                                    <RefreshCw size={11} /> Generate
                                 </button>
                              </div>
                              <input
                                 type="text"
                                 placeholder="Auto-generated if empty"
                                 value={formData.sku}
                                 onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                                 className={cn(
                                    'w-full h-9 px-3 rounded-lg border font-mono text-xs',
                                    isDuplicateSku ? 'border-[#D72C0D] bg-[#FFF4F4]' : 'border-[#DCDCDC]'
                                 )}
                              />
                              {isDuplicateSku ? (
                                 <p className="text-[11px] text-[#D72C0D] mt-1">
                                    Already in use — save will auto-deduplicate, or click Generate.
                                 </p>
                              ) : (
                                 <p className="text-[11px] text-[#8C9196] mt-1">
                                    Auto-generated & guaranteed unique on save.
                                 </p>
                              )}
                           </div>
                           <div>
                              <div className="flex items-center justify-between mb-1">
                                 <label className="block text-[#616161]">Barcode (EAN-13 / UPC)</label>
                                 <button
                                    type="button"
                                    onClick={regenerateBarcode}
                                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#008060] hover:text-[#006E52]"
                                 >
                                    <RefreshCw size={11} /> Generate
                                 </button>
                              </div>
                              <input
                                 type="text"
                                 placeholder="Auto-generated if empty"
                                 value={formData.barcode}
                                 onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                                 className={cn(
                                    'w-full h-9 px-3 rounded-lg border font-mono text-xs',
                                    isDuplicateBarcode ? 'border-[#D72C0D] bg-[#FFF4F4]' : 'border-[#DCDCDC]'
                                 )}
                              />
                              {isDuplicateBarcode ? (
                                 <p className="text-[11px] text-[#D72C0D] mt-1">
                                    Duplicate barcode — click Generate or save to assign a unique one.
                                 </p>
                              ) : (
                                 <p className="text-[11px] text-[#8C9196] mt-1">
                                    Unique 13-digit barcode assigned automatically.
                                 </p>
                              )}
                           </div>
                        </div>

                        <label className="flex items-start gap-2 cursor-pointer">
                           <input
                              type="checkbox"
                              checked={Boolean(formData.continueSellingOutOfStock)}
                              onChange={(e) => setFormData({ ...formData, trackQuantity: true, continueSellingOutOfStock: e.target.checked })}
                              className="accent-[#008060] mt-0.5"
                           />
                           <span>
                              Keep selling when sold out (pre-orders)
                              <span className="block text-[11px] text-[#8C9196]">Leave this off so customers can only buy the stock you have.</span>
                           </span>
                        </label>

                        {/* Variant Size Quantities */}
                        <div className="space-y-2 pt-2 border-t border-[#F1F1F1]">
                           <div className="flex items-center justify-between">
                              <span className="font-medium text-[#1A1A1A]">Sizes & Stock</span>
                              <span className="text-[11px] text-[#8C9196]">Total: {(formData.variants || []).reduce((sum, v) => sum + Math.max(0, parseInt(v.stock, 10) || 0), 0)} pcs</span>
                           </div>
                           {(() => {
                              const have = new Set((formData.variants || []).map((v) => v.size));
                              const addSize = (sz) => {
                                 const size = String(sz || '').trim().toUpperCase();
                                 if (!size || have.has(size)) return;
                                 setFormData((prev) => {
                                    const nextVariants = [...prev.variants, { size, stock: 0 }];
                                    const order = sortSizes(nextVariants.map((v) => v.size));
                                    nextVariants.sort((a, b) => order.indexOf(a.size) - order.indexOf(b.size));
                                    return { ...prev, sizes: order, variants: nextVariants };
                                 });
                              };
                              const quick = (formData.productType && ['trouser', 'denim', 'short'].includes(canonicalCategoryKey(formData.productType))
                                 ? [...WAIST_SIZES, ...COMMON_SIZES]
                                 : [...COMMON_SIZES, ...WAIST_SIZES]).filter((sz) => !have.has(sz));
                              return (
                                 <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="text-[11px] text-[#616161] mr-1">Add size:</span>
                                    {quick.map((sz) => (
                                       <button
                                          key={sz}
                                          type="button"
                                          onClick={() => addSize(sz)}
                                          className="px-2 py-0.5 rounded border border-dashed border-[#C9CCCF] text-[11px] font-semibold text-[#4A4A4A] hover:border-[#008060] hover:text-[#008060]"
                                       >
                                          + {sz}
                                       </button>
                                    ))}
                                    <input
                                       type="text"
                                       placeholder="Other"
                                       value={newSize}
                                       onChange={(e) => setNewSize(e.target.value.toUpperCase())}
                                       onKeyDown={(e) => {
                                          if (e.key === 'Enter') {
                                             e.preventDefault();
                                             addSize(newSize);
                                             setNewSize('');
                                          }
                                       }}
                                       className="w-20 h-6 px-2 rounded border border-[#DCDCDC] text-[11px]"
                                    />
                                    <button
                                       type="button"
                                       onClick={() => {
                                          addSize(newSize);
                                          setNewSize('');
                                       }}
                                       className="px-2 h-6 rounded border border-[#DCDCDC] hover:bg-[#F6F6F7] text-[11px] font-medium"
                                    >
                                       Add
                                    </button>
                                 </div>
                              );
                           })()}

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
                           <span className="font-medium text-[#1A1A1A]">Colors</span>
                           <ChipPicker
                              selected={formData.colors || []}
                              suggestions={pickOptions.colors}
                              emptyHint="No colour chosen. Pick one below so shoppers see it on the product page."
                              addPlaceholder="Another colour"
                              onAdd={(c) => setFormData((prev) => ({ ...prev, colors: [...(prev.colors || []), c] }))}
                              onRemove={(c) => setFormData((prev) => ({ ...prev, colors: (prev.colors || []).filter((x) => x !== c) }))}
                           />
                        </div>
                     </div>

                     {/* Size Chart & Fit Measurements */}
                     <div className="bg-white border border-[#E3E3E3] rounded-xl p-5 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                           <div className="flex items-center gap-2">
                              <Ruler size={15} className="text-[#008060]" />
                              <div>
                                 <h3 className="text-sm font-semibold text-[#1A1A1A]">Size Chart Details</h3>
                                 <p className="text-[11px] text-[#616161]">
                                    Displayed in the storefront Size Guide modal for this product.
                                 </p>
                              </div>
                           </div>
                           <div className="inline-flex rounded-lg border border-[#DCDCDC] overflow-hidden text-xs">
                              {['cm', 'in'].map((u) => (
                                 <button
                                    key={u}
                                    type="button"
                                    onClick={() =>
                                       setFormData((prev) => ({
                                          ...prev,
                                          sizeChartData: { ...prev.sizeChartData, unit: u }
                                       }))
                                    }
                                    className={cn(
                                       'px-3 py-1 font-semibold uppercase transition-colors',
                                       formData.sizeChartData?.unit === u
                                          ? 'bg-[#1A1A1A] text-white'
                                          : 'bg-white text-[#616161] hover:bg-[#F6F6F7]'
                                    )}
                                 >
                                    {u}
                                 </button>
                              ))}
                           </div>
                        </div>

                        {/* Presets & Quick Row Tools */}
                        <div className="flex flex-wrap items-center gap-1.5">
                           <span className="text-[11px] font-medium text-[#616161] mr-1">Templates:</span>
                           {Object.entries(SIZE_CHART_PRESETS).map(([key, preset]) => (
                              <button
                                 key={key}
                                 type="button"
                                 onClick={() => applySizeChartPreset(key)}
                                 className="px-2.5 py-1 rounded-md border border-[#DCDCDC] bg-[#FAFAFA] hover:bg-[#F1F1F1] text-[11px] font-medium text-[#303030]"
                              >
                                 + {preset.label}
                              </button>
                           ))}
                           <button
                              type="button"
                              onClick={syncChartRowsFromVariants}
                              className="px-2.5 py-1 rounded-md border border-[#008060]/40 bg-[#008060]/5 hover:bg-[#008060]/10 text-[11px] font-semibold text-[#008060]"
                           >
                              Sync from Sizes
                           </button>
                           {(formData.sizeChartData?.rows?.length || 0) > 0 && (
                              <button
                                 type="button"
                                 onClick={() =>
                                    setFormData((prev) => ({
                                       ...prev,
                                       sizeChartData: { ...prev.sizeChartData, rows: [] }
                                    }))
                                 }
                                 className="px-2.5 py-1 rounded-md text-[11px] font-medium text-[#D72C0D] hover:bg-[#FFF4F4] ml-auto"
                              >
                                 Clear table
                              </button>
                           )}
                        </div>

                        {/* Fit Note */}
                        <div>
                           <label className="block text-[#616161] mb-1">Fit guidance note</label>
                           <input
                              type="text"
                              placeholder="e.g. Boxy relaxed fit. Model is 6ft wearing size L."
                              value={formData.sizeChartData?.fitNote || ''}
                              onChange={(e) =>
                                 setFormData((prev) => ({
                                    ...prev,
                                    sizeChartData: { ...prev.sizeChartData, fitNote: e.target.value }
                                 }))
                              }
                              className="w-full h-9 px-3 rounded-lg border border-[#DCDCDC]"
                           />
                        </div>

                        {/* Editable Measurement Matrix */}
                        <div className="space-y-2">
                           <div className="flex items-center justify-between">
                              <span className="font-medium text-[#1A1A1A]">
                                 Measurement Matrix ({formData.sizeChartData?.unit || 'cm'})
                              </span>
                              <div className="flex items-center gap-2">
                                 <button
                                    type="button"
                                    onClick={() =>
                                       setFormData((prev) => {
                                          const cols = prev.sizeChartData?.columns || [];
                                          const rows = prev.sizeChartData?.rows || [];
                                          return {
                                             ...prev,
                                             sizeChartData: {
                                                ...prev.sizeChartData,
                                                columns: [...cols, 'Sleeve'],
                                                rows: rows.map((r) => ({ ...r, values: [...(r.values || []), ''] }))
                                             }
                                          };
                                       })
                                    }
                                    className="px-2.5 py-1 rounded-md border border-[#DCDCDC] hover:bg-[#F6F6F7] text-[11px] font-medium inline-flex items-center gap-1"
                                 >
                                    <Plus size={12} /> Column
                                 </button>
                                 <button
                                    type="button"
                                    onClick={() =>
                                       setFormData((prev) => {
                                          const cols = prev.sizeChartData?.columns || ['Chest', 'Shoulder', 'Length'];
                                          const rows = prev.sizeChartData?.rows || [];
                                          return {
                                             ...prev,
                                             sizeChartData: {
                                                ...prev.sizeChartData,
                                                columns: cols,
                                                rows: [...rows, { size: '', values: cols.map(() => '') }]
                                             }
                                          };
                                       })
                                    }
                                    className="px-2.5 py-1 rounded-md bg-[#1A1A1A] text-white hover:bg-[#303030] text-[11px] font-medium inline-flex items-center gap-1"
                                 >
                                    <Plus size={12} /> Size Row
                                 </button>
                              </div>
                           </div>

                           <div className="overflow-x-auto border border-[#DCDCDC] rounded-lg">
                              <table className="w-full text-left text-xs border-collapse min-w-[440px]">
                                 <thead className="bg-[#F6F6F7] border-b border-[#DCDCDC]">
                                    <tr>
                                       <th className="py-2 px-2.5 font-semibold text-[#303030] w-24">Size</th>
                                       {(formData.sizeChartData?.columns || []).map((col, colIdx) => (
                                          <th key={colIdx} className="py-1.5 px-2">
                                             <div className="flex items-center gap-1">
                                                <input
                                                   type="text"
                                                   value={col}
                                                   placeholder="Measure"
                                                   onChange={(e) => {
                                                      const nextCols = [...(formData.sizeChartData?.columns || [])];
                                                      nextCols[colIdx] = e.target.value;
                                                      setFormData((prev) => ({
                                                         ...prev,
                                                         sizeChartData: { ...prev.sizeChartData, columns: nextCols }
                                                      }));
                                                   }}
                                                   className="w-full h-7 px-2 rounded border border-[#DCDCDC] bg-white font-semibold text-[#1A1A1A]"
                                                />
                                                {(formData.sizeChartData?.columns?.length || 0) > 1 && (
                                                   <button
                                                      type="button"
                                                      title="Remove column"
                                                      onClick={() =>
                                                         setFormData((prev) => ({
                                                            ...prev,
                                                            sizeChartData: {
                                                               ...prev.sizeChartData,
                                                               columns: prev.sizeChartData.columns.filter((_, i) => i !== colIdx),
                                                               rows: prev.sizeChartData.rows.map((r) => ({
                                                                  ...r,
                                                                  values: (r.values || []).filter((_, i) => i !== colIdx)
                                                               }))
                                                            }
                                                         }))
                                                      }
                                                      className="text-[#8C9196] hover:text-[#D72C0D] p-0.5 shrink-0"
                                                   >
                                                      <X size={12} />
                                                   </button>
                                                )}
                                             </div>
                                          </th>
                                       ))}
                                       <th className="w-9" />
                                    </tr>
                                 </thead>
                                 <tbody className="divide-y divide-[#EFEFEF]">
                                    {(formData.sizeChartData?.rows || []).length === 0 ? (
                                       <tr>
                                          <td
                                             colSpan={(formData.sizeChartData?.columns?.length || 1) + 2}
                                             className="py-4 px-3 text-center text-[#8C9196]"
                                          >
                                             Click a template above or &quot;Sync from Sizes&quot; to add size measurements.
                                          </td>
                                       </tr>
                                    ) : (
                                       formData.sizeChartData.rows.map((row, rowIdx) => (
                                          <tr key={rowIdx}>
                                             <td className="py-1.5 px-2">
                                                <input
                                                   type="text"
                                                   value={row.size}
                                                   placeholder="e.g. M"
                                                   onChange={(e) => {
                                                      const nextRows = formData.sizeChartData.rows.map((r, idx) =>
                                                         idx === rowIdx ? { ...r, size: e.target.value } : r
                                                      );
                                                      setFormData((prev) => ({
                                                         ...prev,
                                                         sizeChartData: { ...prev.sizeChartData, rows: nextRows }
                                                      }));
                                                   }}
                                                   className="w-full h-7 px-2 rounded border border-[#DCDCDC] font-semibold"
                                                />
                                             </td>
                                             {(formData.sizeChartData?.columns || []).map((_, colIdx) => (
                                                <td key={colIdx} className="py-1.5 px-2">
                                                   <input
                                                      type="text"
                                                      value={row.values?.[colIdx] ?? ''}
                                                      placeholder={`e.g. 110`}
                                                      onChange={(e) => {
                                                         const nextRows = formData.sizeChartData.rows.map((r, idx) => {
                                                            if (idx !== rowIdx) return r;
                                                            const nextVals = [...(r.values || [])];
                                                            nextVals[colIdx] = e.target.value;
                                                            return { ...r, values: nextVals };
                                                         });
                                                         setFormData((prev) => ({
                                                            ...prev,
                                                            sizeChartData: { ...prev.sizeChartData, rows: nextRows }
                                                         }));
                                                      }}
                                                      className="w-full h-7 px-2 rounded border border-[#DCDCDC] tabular-nums"
                                                   />
                                                </td>
                                             ))}
                                             <td className="py-1.5 px-1 text-center">
                                                <button
                                                   type="button"
                                                   title="Delete row"
                                                   onClick={() =>
                                                      setFormData((prev) => ({
                                                         ...prev,
                                                         sizeChartData: {
                                                            ...prev.sizeChartData,
                                                            rows: prev.sizeChartData.rows.filter((_, idx) => idx !== rowIdx)
                                                         }
                                                      }))
                                                   }
                                                   className="p-1 text-[#8C9196] hover:text-[#D72C0D]"
                                                >
                                                   <Trash2 size={13} />
                                                </button>
                                             </td>
                                          </tr>
                                       ))
                                    )}
                                 </tbody>
                              </table>
                           </div>
                        </div>

                        {/* Optional Uploaded Diagram Image */}
                        <div className="pt-2 border-t border-[#F1F1F1] space-y-2">
                           <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-medium text-[#616161]">
                                 Optional Size Chart Image (diagram / spec sheet)
                              </span>
                              <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-[#DCDCDC] bg-[#FAFAFA] hover:bg-[#F1F1F1] text-[11px] font-medium cursor-pointer">
                                 {uploadingChart ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
                                 {uploadingChart ? 'Uploading...' : 'Upload chart image'}
                                 <input type="file" accept="image/*" onChange={handleUploadSizeChart} className="hidden" />
                              </label>
                           </div>
                           <div className="flex gap-2 items-center">
                              <input
                                 type="text"
                                 placeholder="Or paste size chart image URL (https://...)"
                                 value={formData.sizeChart}
                                 onChange={(e) => setFormData({ ...formData, sizeChart: e.target.value })}
                                 className="flex-1 h-8 px-2.5 rounded-lg border border-[#DCDCDC] text-xs"
                              />
                              {formData.sizeChart && (
                                 <button
                                    type="button"
                                    onClick={() => setFormData({ ...formData, sizeChart: '' })}
                                    className="px-2.5 h-8 rounded-lg border border-[#DCDCDC] text-[11px] text-[#D72C0D] hover:bg-[#FFF4F4]"
                                 >
                                    Remove
                                 </button>
                              )}
                           </div>
                           {formData.sizeChart && (
                              <img
                                 src={formData.sizeChart}
                                 alt="Size chart preview"
                                 className="max-h-36 rounded-lg border border-[#DCDCDC] object-contain bg-[#FAFAFA] p-1"
                              />
                           )}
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

                     <div className="bg-white border border-[#E3E3E3] rounded-xl p-5 space-y-3">
                        <h3 className="text-sm font-semibold text-[#1A1A1A]">Where it's sold</h3>
                        <label className="flex items-start gap-2.5 cursor-pointer">
                           <input
                              type="radio"
                              name="sold-where"
                              checked={!formData.inStoreOnly && !formData.notForSale}
                              onChange={() => setFormData((prev) => ({ ...prev, inStoreOnly: false, notForSale: false }))}
                              className="mt-0.5"
                           />
                           <span>
                              <span className="block font-medium text-[#1A1A1A]">Online and in shop</span>
                              <span className="block text-[11px] text-[#8C9196]">Customers can buy it on the website.</span>
                           </span>
                        </label>
                        <label className="flex items-start gap-2.5 cursor-pointer">
                           <input
                              type="radio"
                              name="sold-where"
                              checked={Boolean(formData.inStoreOnly) && !formData.notForSale}
                              onChange={() => setFormData((prev) => ({ ...prev, inStoreOnly: true, notForSale: false }))}
                              className="mt-0.5"
                           />
                           <span>
                              <span className="block font-medium text-[#1A1A1A]">Available in shop only</span>
                              <span className="block text-[11px] text-[#8C9196]">Shown on the website with no Add to bag, so customers visit the shop to buy it.</span>
                           </span>
                        </label>
                        <label className="flex items-start gap-2.5 cursor-pointer">
                           <input
                              type="radio"
                              name="sold-where"
                              checked={Boolean(formData.notForSale)}
                              onChange={() => setFormData((prev) => ({ ...prev, inStoreOnly: false, notForSale: true }))}
                              className="mt-0.5"
                           />
                           <span>
                              <span className="block font-medium text-[#1A1A1A]">Not for sale</span>
                              <span className="block text-[11px] text-[#8C9196]">Still shown on the website, but nobody can buy it.</span>
                           </span>
                        </label>
                     </div>

                     <div className="bg-white border border-[#E3E3E3] rounded-xl p-5 space-y-2">
                        <label htmlFor="product-launch" className="block text-sm font-semibold text-[#1A1A1A]">Launch</label>
                        <select
                           id="product-launch"
                           value={formData.launch || ''}
                           onChange={(e) => setFormData((prev) => ({ ...prev, launch: e.target.value }))}
                           className="w-full h-9 px-3 rounded-lg border border-[#DCDCDC] bg-white font-medium"
                        >
                           <option value="">None, always on sale</option>
                           {launches.map((l) => <option key={l._id} value={l._id}>{l.name} (until {shopDate(l.endsAt)})</option>)}
                        </select>
                        <p className="text-[11px] text-[#8C9196]">A piece in a launch can only be bought between that launch&apos;s dates.</p>
                     </div>

                     <div className="bg-white border border-[#E3E3E3] rounded-xl p-5 space-y-4">
                        <h3 className="text-sm font-semibold text-[#1A1A1A]">Product organization</h3>
                        <div>
                           <label className="block text-[#616161] mb-1">Category <span className="text-[#D72C0D]">*</span></label>
                           <PickOrAdd
                              required
                              value={formData.productType}
                              options={pickOptions.types}
                              placeholder="Choose a category"
                              addLabel="New category"
                              onChange={(v) => setFormData((prev) => ({ ...prev, productType: v }))}
                           />
                           <p className="text-[11px] text-[#8C9196] mt-1">Decides where the product shows in the shop menu and filters.</p>
                        </div>
                        <div>
                           <label className="block text-[#616161] mb-1">Vendor</label>
                           <PickOrAdd
                              value={formData.vendor}
                              options={pickOptions.vendors}
                              placeholder="Choose a vendor"
                              addLabel="New vendor"
                              onChange={(v) => setFormData((prev) => ({ ...prev, vendor: v }))}
                           />
                        </div>
                        <div>
                           <label className="block text-[#616161] mb-1.5">Collections</label>
                           {categories.length === 0 ? (
                              <p className="text-[11px] text-[#8C9196] p-2 rounded-lg border border-dashed border-[#DCDCDC]">
                                 No collections yet. Add them on the Collections page (Catalogue menu) to group items, e.g. New Arrivals.
                              </p>
                           ) : (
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
                           )}
                        </div>
                        <div>
                           <label className="block text-[#616161] mb-1">Tags</label>
                           <ChipPicker
                              selected={formData.tags || []}
                              suggestions={pickOptions.tags}
                              emptyHint="Optional, e.g. new-arrival, summer."
                              addPlaceholder="Add a tag"
                              onAdd={(t) => setFormData((prev) => ({ ...prev, tags: [...(prev.tags || []), t] }))}
                              onRemove={(t) => setFormData((prev) => ({ ...prev, tags: (prev.tags || []).filter((x) => x !== t) }))}
                           />
                        </div>
                     </div>
                  </div>
               </div>

               {formError && (
                  <div role="alert" className="px-4 py-3 rounded-lg border border-[#F5C2BA] bg-[#FFF4F4] text-[#8E1F0B] font-medium">
                     {formError}
                  </div>
               )}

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
   const [launches, setLaunches] = useState([]);
   const [loading, setLoading] = useState(true);
   const [statusTab, setStatusTab] = useState('all'); // 'all' | 'active' | 'draft' | 'archived'
   const [searchTerm, setSearchTerm] = useState(searchParams.get('q') || '');
   const [selectedIds, setSelectedIds] = useState([]);
   const [isModalOpen, setIsModalOpen] = useState(false);
   const [editingProduct, setEditingProduct] = useState(null);
   const [bulkEditOpen, setBulkEditOpen] = useState(false);
   const [featuredOpen, setFeaturedOpen] = useState(false);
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
         // The product list still works if this one fails
         api.get('/launches').then((res) => setLaunches(res.data?.data || [])).catch(() => {});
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
         salePrice: p.salePrice || 0,
         compareAtPrice: p.compareAtPrice || 0,
         cost: p.costPerItem || p.cost || 0,
         stock: p.stock || 0,
         hasVariants: Array.isArray(p.variants) && p.variants.length > 0,
         status: p.status || 'active',
         sku: p.sku || ''
      })));
      setBulkEditOpen(true);
   };

   const saveBulkSpreadsheet = async () => {
      try {
         const bad = bulkRows.find((r) => Number(r.salePrice) > 0 && Number(r.salePrice) >= Number(r.price));
         if (bad) {
            alert(`${bad.name}: sale price must be lower than the price (use 0 for no sale).`);
            return;
         }
         const res = await api.patch('/products/bulk-edit', {
            rows: bulkRows.map(({ hasVariants, ...r }) => (hasVariants ? { ...r, stock: undefined } : r))
         });
         if (res.data?.skipped?.length) alert(res.data.skipped.join('\n'));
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
         const skipped = res.data?.skipped || [];
         alert(
            `Imported ${res.data?.importedCount ?? 0} product(s) as drafts unless the file set a status.` +
            (skipped.length ? `\n\nSkipped:\n${skipped.slice(0, 10).join('\n')}` : '')
         );
         fetchData();
      } catch (err) {
         alert('CSV import failed: ' + (err.response?.data?.message || err.message));
      } finally {
         e.target.value = '';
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

   // A bulk action only touches products the admin can see, so the selection resets when the list filter changes
   useEffect(() => {
      setSelectedIds([]);
   }, [statusTab, searchTerm]);

   const handleDuplicateProduct = (sourceProduct) => {
      const codes = collectExistingCodeSets(products);
      const baseName = String(sourceProduct.name || 'Product').replace(/ \(Copy\)$/i, '').trim();
      const nextName = `${baseName} (Copy)`;
      const nextSku = generateClientSku(sourceProduct.productType, nextName, codes.usedSkus);
      const nextBarcode = generateClientBarcode(codes.usedBarcodes);
      const cleanedVariants = (sourceProduct.variants || []).map((v) => ({
         size: v.size,
         color: v.color || '',
         stock: 0,
         sku: '',
         barcode: ''
      }));

      setEditingProduct({
         ...sourceProduct,
         _id: undefined,
         id: undefined,
         reviews: undefined,
         rating: undefined,
         numReviews: undefined,
         createdAt: undefined,
         updatedAt: undefined,
         name: nextName,
         sku: nextSku,
         barcode: nextBarcode,
         variants: cleanedVariants
      });
      setIsModalOpen(true);
   };

   const handleSaveProduct = async (payload) => {
      try {
         if (editingProduct?._id) {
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

   const handleBulk = async (action, status, extra = {}) => {
      if (!selectedIds.length) return;
      if (action === 'delete' && !window.confirm(`Delete ${selectedIds.length} products?`)) return;
      try {
         await api.patch('/products/bulk', { ids: selectedIds, action, status, ...extra });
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
                  onClick={() => setFeaturedOpen(true)}
                  className="px-3 py-2 rounded-lg border border-[#DCDCDC] bg-white hover:bg-[#F5F5F5] text-xs font-medium inline-flex items-center gap-1.5"
               >
                  <ListOrdered size={13} /> Featured order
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
                     className="w-full h-8 pl-8 pr-3 rounded-lg border border-[#DCDCDC] text-base md:text-xs focus:outline-none focus:border-[#008060]"
                  />
               </div>
            </div>

            {selectedIds.length > 0 && (
               <div className="px-4 py-2.5 bg-[#FAFAFA] border-b border-[#EFEFEF] flex flex-wrap items-center justify-between gap-3 text-xs">
                  <span className="font-semibold text-[#1A1A1A]">{selectedIds.length} selected</span>
                  <div className="flex flex-wrap items-center gap-2">
                     <button type="button" onClick={() => handleBulk('status', 'active')} className="px-2.5 py-1 rounded border border-[#DCDCDC] bg-white hover:bg-[#F1F1F1] font-medium">Set as active</button>
                     <button type="button" onClick={() => handleBulk('status', 'draft')} className="px-2.5 py-1 rounded border border-[#DCDCDC] bg-white hover:bg-[#F1F1F1] font-medium">Set as draft</button>
                     <button type="button" onClick={() => handleBulk('status', 'archived')} className="px-2.5 py-1 rounded border border-[#DCDCDC] bg-white hover:bg-[#F1F1F1] font-medium">Archive</button>
                     <button type="button" onClick={() => handleBulk('availability', undefined, { inStoreOnly: true })} className="px-2.5 py-1 rounded border border-[#DCDCDC] bg-white hover:bg-[#F1F1F1] font-medium">Shop only</button>
                     <button type="button" onClick={() => handleBulk('availability', undefined, { inStoreOnly: false })} className="px-2.5 py-1 rounded border border-[#DCDCDC] bg-white hover:bg-[#F1F1F1] font-medium">Sell online</button>
                     <button type="button" onClick={() => handleBulk('availability', undefined, { notForSale: true })} className="px-2.5 py-1 rounded border border-[#DCDCDC] bg-white hover:bg-[#F1F1F1] font-medium">Not for sale</button>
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
                              onClick={() => setSelectedIds(filteredProducts.length > 0 && filteredProducts.every((p) => selectedIds.includes(p._id)) ? [] : filteredProducts.map((p) => p._id))}
                              className="text-[#8C9196]"
                           >
                              {filteredProducts.length > 0 && filteredProducts.every((p) => selectedIds.includes(p._id))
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
                                       {offSale(p) && (
                                          <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-semibold whitespace-nowrap">{offSale(p).note}</span>
                                       )}
                                       {p.inStoreOnly && !offSale(p) && (
                                          <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 text-[10px] font-semibold whitespace-nowrap">Shop only</span>
                                       )}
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
                                          onClick={() => handleDuplicateProduct(p)}
                                          className="p-1.5 rounded hover:bg-[#EBEBEB] text-[#616161]"
                                          title="Duplicate product"
                                          aria-label={`Duplicate ${p.name}`}
                                       >
                                          <Copy size={14} />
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
            launches={launches}
            onSave={handleSaveProduct}
            onDuplicate={handleDuplicateProduct}
            categories={categories}
            existingProducts={products}
         />

         <FeaturedOrderModal
            open={featuredOpen}
            onClose={() => setFeaturedOpen(false)}
            products={products}
            onSaved={() => {
               setFeaturedOpen(false);
               fetchData();
            }}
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
                        <th className="py-2 px-2">Sale price</th>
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
                           <td className="py-1.5 px-2"><input type="number" min="0" value={r.salePrice} onChange={(e) => setBulkRows((p) => p.map((x, idx) => (idx === i ? { ...x, salePrice: e.target.value } : x)))} className="w-24 px-2 py-1 border rounded" /></td>
                           <td className="py-1.5 px-2"><input type="number" value={r.compareAtPrice} onChange={(e) => setBulkRows((p) => p.map((x, idx) => (idx === i ? { ...x, compareAtPrice: e.target.value } : x)))} className="w-24 px-2 py-1 border rounded" /></td>
                           <td className="py-1.5 px-2"><input type="number" value={r.cost} onChange={(e) => setBulkRows((p) => p.map((x, idx) => (idx === i ? { ...x, cost: e.target.value } : x)))} className="w-24 px-2 py-1 border rounded" /></td>
                           <td className="py-1.5 px-2">
                              {r.hasVariants ? (
                                 <span title="Set stock per size in the product or on the Inventory page" className="text-[#616161]">{r.stock} <span className="text-[10px]">(by size)</span></span>
                              ) : (
                                 <input type="number" min="0" value={r.stock} onChange={(e) => setBulkRows((p) => p.map((x, idx) => (idx === i ? { ...x, stock: e.target.value } : x)))} className="w-20 px-2 py-1 border rounded" />
                              )}
                           </td>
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
