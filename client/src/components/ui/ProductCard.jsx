import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Check, ShoppingBag, ArrowRight } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { cn } from '../../utils/cn';
import { getColorHex, getProductFallbackImage } from '../../utils/colorSwatch';

export function ProductCard({ product }) {
   const { addToCart, openCart } = useCart();
   const [added, setAdded] = useState(false);
   const [quickOpen, setQuickOpen] = useState(false);

   const sizes = product.sizes?.length > 0 ? product.sizes : ['One Size'];
   const colors = product.colors?.length > 0 ? product.colors : [];

   const isSizeInStock = (size) => {
      if (!product.variants || product.variants.length === 0) return true;
      const v = product.variants.find((item) => item.size === size);
      return v ? v.stock > 0 : true;
   };

   const firstAvailableSize = sizes.find(isSizeInStock) || sizes[0];
   const [selectedSize, setSelectedSize] = useState(firstAvailableSize);
   const [selectedColorIdx, setSelectedColorIdx] = useState(0);

   const fallbackImg = getProductFallbackImage(product);
   const imageUrl = product.images?.[0] || fallbackImg;
   const secondaryImage = product.images?.[1] && product.images?.[1] !== imageUrl ? product.images[1] : null;
   const hasSale = product.salePrice > 0 && product.salePrice < product.price;
   const discountPct = hasSale ? Math.round(((product.price - product.salePrice) / product.price) * 100) : 0;
   const activeColor = colors[selectedColorIdx] || 'Obsidian';
   const anyInStock = sizes.some(isSizeInStock);

   const handleAdd = async (sizeToUse = selectedSize) => {
      if (!anyInStock || !isSizeInStock(sizeToUse)) return;
      await addToCart(product, 1, sizeToUse, activeColor, { openDrawer: true });
      setAdded(true);
      setQuickOpen(false);
      setTimeout(() => setAdded(false), 2400);
   };

   return (
      <article className="group relative flex flex-col bg-[#161616] border border-white/15 hover:border-white/35 transition-colors duration-200 h-full">
         {/* Clickable Boxed Image Frame */}
         <div className="relative aspect-[3/4] bg-[#222222] border-b border-white/15 overflow-hidden">
            <Link to={`/products/${product._id}`} className="block w-full h-full">
               <div className="absolute top-2.5 left-2.5 z-10 flex items-center gap-1.5">
                  {hasSale && (
                     <span className="px-2 py-0.5 bg-[#D71920] text-white text-[10px] font-extrabold uppercase tracking-wider">
                        -{discountPct}%
                     </span>
                  )}
                  {!anyInStock && (
                     <span className="px-2 py-0.5 bg-[#1C1C1C] text-white/75 border border-white/25 text-[10px] font-bold uppercase tracking-wider">
                        Sold Out
                     </span>
                  )}
               </div>

               <img
                  src={imageUrl}
                  alt={product.name}
                  loading="lazy"
                  width="600"
                  height="800"
                  onError={(e) => {
                     if (e.currentTarget.src !== window.location.origin + fallbackImg) {
                        e.currentTarget.src = fallbackImg;
                     }
                  }}
                  className={cn(
                     "w-full h-full object-cover transition-all duration-500 ease-out",
                     secondaryImage ? "group-hover:opacity-0" : "group-hover:scale-[1.03]"
                  )}
               />

               {secondaryImage && (
                  <img
                     src={secondaryImage}
                     alt={`${product.name} alternate view`}
                     loading="lazy"
                     width="600"
                     height="800"
                     className="absolute inset-0 w-full h-full object-cover opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                  />
               )}
            </Link>

            {/* Boxed Quick-Add Panel (Hover on desktop / Toggle on mobile) */}
            {anyInStock && (
               <div
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}
                  className={cn(
                     "absolute inset-x-0 bottom-0 z-20 bg-[#161616]/95 border-t border-white/20 p-3 transition-all duration-200",
                     quickOpen
                        ? "opacity-100 translate-y-0 pointer-events-auto"
                        : "opacity-0 translate-y-2 pointer-events-none lg:group-hover:opacity-100 lg:group-hover:translate-y-0 lg:group-hover:pointer-events-auto lg:group-focus-within:opacity-100 lg:group-focus-within:translate-y-0 lg:group-focus-within:pointer-events-auto"
                  )}
               >
                  <div className="flex items-center justify-between mb-2">
                     <span className="text-[10px] font-bold uppercase tracking-wider text-white/70">
                        Quick Add · {activeColor}
                     </span>
                     {quickOpen && (
                        <button
                           type="button"
                           onClick={() => setQuickOpen(false)}
                           className="text-[10px] font-bold uppercase text-white/50 hover:text-white lg:hidden"
                        >
                           Close
                        </button>
                     )}
                  </div>

                  {/* Size Matrix */}
                  <div className="flex flex-wrap gap-1 mb-2.5">
                     {sizes.map((size) => {
                        const available = isSizeInStock(size);
                        const active = selectedSize === size;
                        return (
                           <button
                              key={size}
                              type="button"
                              disabled={!available}
                              onClick={() => setSelectedSize(size)}
                              className={cn(
                                 "min-w-[34px] h-8 px-2 text-[11px] font-bold uppercase border transition-colors",
                                 active
                                    ? "bg-[#D71920] text-white border-[#D71920]"
                                    : available
                                       ? "bg-[#1C1C1C] text-white border-white/20 hover:border-white/60"
                                       : "bg-[#1C1C1C] text-white/25 border-white/10 line-through cursor-not-allowed"
                              )}
                           >
                              {size}
                           </button>
                        );
                     })}
                  </div>

                  <button
                     type="button"
                     onClick={() => handleAdd(selectedSize)}
                     className="w-full min-h-[38px] bg-[#D71920] hover:bg-[#B8141A] text-white text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors"
                  >
                     <Plus size={14} /> Add Size {selectedSize}
                  </button>
               </div>
            )}
         </div>

         {/* Product Info & Action Bar */}
         <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
               <Link to={`/products/${product._id}`} className="block">
                  <h3 className="text-sm font-bold text-white leading-snug line-clamp-2 group-hover:text-white/80 transition-colors">
                     {product.name}
                  </h3>
               </Link>

               <div className="flex items-baseline gap-2 flex-wrap">
                  {hasSale ? (
                     <>
                        <span className="text-sm font-extrabold text-white tabular-nums">
                           LKR {product.salePrice.toLocaleString()}
                        </span>
                        <span className="text-xs text-white/45 line-through tabular-nums">
                           LKR {product.price.toLocaleString()}
                        </span>
                     </>
                  ) : (
                     <span className="text-sm font-bold text-white/95 tabular-nums">
                        LKR {product.price.toLocaleString()}
                     </span>
                  )}
               </div>

               {/* Square Color Swatches */}
               {colors.length > 0 && (
                  <div className="flex items-center gap-1.5 pt-1" aria-label="Available colors">
                     {colors.slice(0, 4).map((color, idx) => (
                        <button
                           key={color}
                           type="button"
                           aria-label={`Select color ${color}`}
                           aria-pressed={selectedColorIdx === idx}
                           onClick={() => setSelectedColorIdx(idx)}
                           className={cn(
                              "w-4 h-4 border transition-transform",
                              selectedColorIdx === idx
                                 ? "border-[#D71920] ring-1 ring-[#D71920] ring-offset-2 ring-offset-[#161616] scale-110"
                                 : "border-white/30 hover:scale-105"
                           )}
                           style={{ backgroundColor: getColorHex(color) }}
                        />
                     ))}
                     {colors.length > 4 && (
                        <span className="text-[10px] text-white/50 font-medium">+{colors.length - 4}</span>
                     )}
                  </div>
               )}
            </div>

            {/* Express Purchase Footer */}
            {added ? (
               <div className="grid grid-cols-2 gap-1.5">
                  <div className="min-h-[40px] bg-emerald-600 text-white text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1">
                     <Check size={13} strokeWidth={2.5} /> Added
                  </div>
                  <button
                     type="button"
                     onClick={openCart}
                     className="min-h-[40px] border border-white/25 bg-[#1C1C1C] hover:bg-white hover:text-[#1C1C1C] text-white text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1 transition-colors"
                  >
                     Bag <ArrowRight size={12} />
                  </button>
               </div>
            ) : !anyInStock ? (
               <div className="w-full min-h-[40px] border border-white/10 bg-[#1C1C1C] text-white/35 text-[11px] font-bold uppercase tracking-wider flex items-center justify-center">
                  Out of Stock
               </div>
            ) : sizes.length === 1 ? (
               <button
                  type="button"
                  onClick={() => handleAdd(sizes[0])}
                  className="w-full min-h-[40px] border border-white/20 bg-[#1C1C1C] hover:bg-[#D71920] hover:border-[#D71920] text-white text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors"
               >
                  <ShoppingBag size={13} /> Quick Add
               </button>
            ) : (
               <button
                  type="button"
                  onClick={() => setQuickOpen((prev) => !prev)}
                  className={cn(
                     "w-full min-h-[40px] border text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors",
                     quickOpen
                        ? "bg-white text-[#1C1C1C] border-white"
                        : "bg-[#1C1C1C] text-white border-white/20 hover:bg-[#D71920] hover:border-[#D71920]"
                  )}
               >
                  <Plus size={13} /> {quickOpen ? 'Select Size Above' : 'Quick Add'}
               </button>
            )}
         </div>
      </article>
   );
}
