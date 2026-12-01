import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { Plus, Check } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { cn } from '../../utils/cn';
import { getColorHex, getProductFallbackImage } from '../../utils/colorSwatch';

export function ProductCard({ product }) {
   const { addToCart } = useCart();
   const [added, setAdded] = useState(false);

   const sizes = product.sizes?.length > 0 ? product.sizes : ['One Size'];
   const colors = product.colors?.length > 0 ? product.colors : [];

   const isSizeInStock = (size) => {
      if (!product.variants || product.variants.length === 0) return true;
      const variant = product.variants.find((item) => item.size === size);
      return variant ? variant.stock > 0 : true;
   };

   const firstAvailableSize = sizes.find(isSizeInStock) || sizes[0];
   const [selectedSize, setSelectedSize] = useState(firstAvailableSize);
   const [selectedColorIdx, setSelectedColorIdx] = useState(0);

   const fallbackImg = getProductFallbackImage(product);
   const imageUrl = product.images?.[0] || fallbackImg;
   const secondaryImage = product.images?.[1] && product.images?.[1] !== imageUrl ? product.images[1] : null;
   const hasSale = product.salePrice > 0 && product.salePrice < product.price;
   const activeColor = colors[selectedColorIdx] || 'Obsidian';
   const anyInStock = sizes.some(isSizeInStock);

   const handleQuickAdd = async () => {
      if (!anyInStock || !isSizeInStock(selectedSize)) return;
      await addToCart(product, 1, selectedSize, activeColor, { openDrawer: true });
      setAdded(true);
      setTimeout(() => setAdded(false), 2000);
   };

   return (
      <article className="group flex flex-col bg-[#181818] border border-white/10 hover:border-white/25 transition-colors duration-300 h-full">
         {/* Large Clean Garment Frame */}
         <Link
            to={`/products/${product._id}`}
            className="relative block aspect-[3/4] bg-[#141414] border-b border-white/10 overflow-hidden"
         >
            {!anyInStock && (
               <span className="absolute top-3 left-3 z-10 px-2.5 py-1 bg-[#1C1C1C]/90 border border-white/15 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/75">
                  Sold Out
               </span>
            )}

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

         {/* Minimal Showroom Info & Direct Size Add */}
         <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
            <div className="space-y-3">
               {/* Product Name & Price */}
               <div className="space-y-1">
                  <Link to={`/products/${product._id}`} className="block">
                     <h3 className="text-sm font-semibold text-white leading-snug line-clamp-1 group-hover:text-white/80 transition-colors">
                        {product.name}
                     </h3>
                  </Link>

                  <div className="flex items-baseline gap-2.5">
                     {hasSale ? (
                        <>
                           <span className="text-sm font-medium text-white tabular-nums">
                              LKR {product.salePrice.toLocaleString()}
                           </span>
                           <span className="text-xs text-white/40 line-through tabular-nums">
                              LKR {product.price.toLocaleString()}
                           </span>
                        </>
                     ) : (
                        <span className="text-sm font-medium text-white/85 tabular-nums">
                           LKR {product.price.toLocaleString()}
                        </span>
                     )}
                  </div>
               </div>

               {/* Available Colors */}
               {colors.length > 0 && (
                  <div className="flex items-center justify-between gap-2">
                     <div className="flex items-center gap-1.5" aria-label="Available colors">
                        {colors.slice(0, 4).map((color, idx) => (
                           <button
                              key={color}
                              type="button"
                              aria-label={`Select color ${color}`}
                              aria-pressed={selectedColorIdx === idx}
                              onClick={() => setSelectedColorIdx(idx)}
                              className={cn(
                                 "w-4 h-4 border transition-transform duration-150",
                                 selectedColorIdx === idx
                                    ? "border-white ring-1 ring-white ring-offset-2 ring-offset-[#181818] scale-105"
                                    : "border-white/25 hover:border-white/60"
                              )}
                              style={{ backgroundColor: getColorHex(color) }}
                           />
                        ))}
                        {colors.length > 4 && (
                           <span className="text-[10px] text-white/45 font-medium ml-0.5">
                              +{colors.length - 4}
                           </span>
                        )}
                     </div>
                     <span className="text-[11px] text-white/45 truncate max-w-[96px]">
                        {activeColor}
                     </span>
                  </div>
               )}

               {/* Available Sizes */}
               {sizes.length > 1 && (
                  <div className="flex flex-wrap gap-1.5" role="group" aria-label="Available sizes">
                     {sizes.map((size) => {
                        const available = isSizeInStock(size);
                        const active = selectedSize === size;
                        return (
                           <button
                              key={size}
                              type="button"
                              disabled={!available}
                              onClick={() => setSelectedSize(size)}
                              aria-pressed={active}
                              className={cn(
                                 "min-w-[32px] h-7 px-2 text-[11px] font-semibold uppercase border transition-colors",
                                 active
                                    ? "bg-white text-[#1C1C1C] border-white"
                                    : available
                                       ? "bg-transparent text-white/75 border-white/15 hover:border-white/45 hover:text-white"
                                       : "bg-transparent text-white/20 border-white/5 line-through cursor-not-allowed"
                              )}
                           >
                              {size}
                           </button>
                        );
                     })}
                  </div>
               )}
            </div>

            {/* Single Clean Quick Add Control */}
            {!anyInStock ? (
               <div className="w-full min-h-[40px] border border-white/10 text-white/35 text-[11px] font-semibold uppercase tracking-[0.14em] flex items-center justify-center">
                  Unavailable
               </div>
            ) : (
               <Motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={handleQuickAdd}
                  className={cn(
                     "w-full min-h-[40px] border text-[11px] font-semibold uppercase tracking-[0.14em] flex items-center justify-center gap-1.5 transition-colors duration-200",
                     added
                        ? "bg-white text-[#1C1C1C] border-white"
                        : "bg-transparent text-white border-white/15 hover:bg-white hover:text-[#1C1C1C] hover:border-white"
                  )}
               >
                  <AnimatePresence mode="wait" initial={false}>
                     {added ? (
                        <Motion.span
                           key="added"
                           initial={{ opacity: 0, y: 4 }}
                           animate={{ opacity: 1, y: 0 }}
                           exit={{ opacity: 0, y: -4 }}
                           transition={{ duration: 0.16 }}
                           className="inline-flex items-center gap-1.5"
                        >
                           <Check size={13} strokeWidth={2.2} /> Added to Bag
                        </Motion.span>
                     ) : (
                        <Motion.span
                           key="add"
                           initial={{ opacity: 0, y: 4 }}
                           animate={{ opacity: 1, y: 0 }}
                           exit={{ opacity: 0, y: -4 }}
                           transition={{ duration: 0.16 }}
                           className="inline-flex items-center gap-1.5"
                        >
                           <Plus size={13} strokeWidth={2} />
                           {sizes.length === 1 ? 'Quick Add' : `Quick Add · ${selectedSize}`}
                        </Motion.span>
                     )}
                  </AnimatePresence>
               </Motion.button>
            )}
         </div>
      </article>
   );
}
