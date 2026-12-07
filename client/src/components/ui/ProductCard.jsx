import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { Plus, Check, ShoppingBag, X } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useTheme } from '../../context/ThemeContext';
import { cn } from '../../utils/cn';
import { getColorHex, getProductFallbackImage } from '../../utils/colorSwatch';
import { toThumbnailImageSrc } from '../../utils/imageOptimizer';

export function ProductCard({ product }) {
   const { addToCart } = useCart();
   const { isWhiteMode } = useTheme();
   const [selectedColorIdx, setSelectedColorIdx] = useState(0);
   const [quickOpen, setQuickOpen] = useState(false);
   const [addedSize, setAddedSize] = useState('');

   const colors = product.colors?.length > 0 ? product.colors : [];
   const sizes = product.sizes?.length > 0 ? product.sizes : ['One Size'];
   const activeColor = colors[selectedColorIdx] || 'Charcoal';

   const isSizeInStock = (size) => {
      if (!product.variants || product.variants.length === 0) return true;
      const variant = product.variants.find((item) => item.size === size);
      return variant ? variant.stock > 0 : true;
   };
   const anyInStock = sizes.some(isSizeInStock);

   const fallbackImg = getProductFallbackImage(product);
   const imageUrl = toThumbnailImageSrc(product.images?.[0] || fallbackImg);
   const secondaryImage = product.images?.[1] && product.images?.[1] !== product.images?.[0]
      ? toThumbnailImageSrc(product.images[1])
      : null;
   const hasSale = product.salePrice > 0 && product.salePrice < product.price;
   const displayPrice = hasSale ? product.salePrice : product.price;

   const categoryLabel =
      product.category?.name ||
      product.categories?.[0]?.name ||
      "Men's";

   const handleOneTapBuy = async (size) => {
      if (!anyInStock || !isSizeInStock(size)) return;
      await addToCart(product, 1, size, activeColor, { openDrawer: true });
      setAddedSize(size);
      setTimeout(() => {
         setAddedSize('');
         setQuickOpen(false);
      }, 1500);
   };

   return (
      <article className="ls-product-card group relative flex flex-col bg-[#1C1C1C] h-full">
         {/* Edge-to-Edge Mobile-Optimized Image Frame */}
         <div className="relative aspect-[3/4] bg-[#1C1C1C] overflow-hidden">
            <Link to={`/products/${product._id}`} className="block w-full h-full">
               {!anyInStock && (
                  <span
                     data-on-photo="true"
                     className="ls-keep-dark ls-keep-white absolute top-2.5 left-2.5 z-10 px-2 py-0.5 bg-[#141414]/90 border border-white/20 text-[10px] font-medium uppercase tracking-[0.14em] text-white"
                  >
                     Sold Out
                  </span>
               )}

               <img
                  src={imageUrl}
                  alt={product.name}
                  loading="lazy"
                  decoding="async"
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 25vw"
                  width="675"
                  height="900"
                  onError={(e) => {
                     if (e.currentTarget.src !== window.location.origin + fallbackImg) {
                        e.currentTarget.src = fallbackImg;
                     }
                  }}
                  className={cn(
                     "w-full h-full object-cover object-top transition-all duration-500 ease-out",
                     secondaryImage ? "lg:group-hover:opacity-0" : "lg:group-hover:scale-[1.03]"
                  )}
               />

               {secondaryImage && (
                  <img
                     src={secondaryImage}
                     alt={`${product.name} alternate view`}
                     loading="lazy"
                     decoding="async"
                     sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 25vw"
                     width="675"
                     height="900"
                     className="hidden lg:block absolute inset-0 w-full h-full object-cover object-top opacity-0 lg:group-hover:opacity-100 transition-opacity duration-300"
                  />
               )}
            </Link>

            {/* Slim 1-Tap Quick Add Size Bar (high contrast for PC & dark/light themes) */}
            {anyInStock && (
               <div
                  data-on-photo="true"
                  onClick={(e) => {
                     e.preventDefault();
                     e.stopPropagation();
                  }}
                  style={{
                     backgroundColor: isWhiteMode ? 'rgba(255, 255, 255, 0.96)' : 'rgba(20, 20, 20, 0.94)'
                  }}
                  className={cn(
                     "ls-opaque-surface absolute inset-x-0 bottom-0 z-20 backdrop-blur-md border-t px-2.5 py-2 transition-all duration-200",
                     isWhiteMode
                        ? "border-black/15 text-[#141414]"
                        : "ls-keep-dark ls-keep-white border-white/20 text-white",
                     quickOpen
                        ? "opacity-100 translate-y-0 pointer-events-auto"
                        : "opacity-0 translate-y-2 pointer-events-none lg:group-hover:opacity-100 lg:group-hover:translate-y-0 lg:group-hover:pointer-events-auto lg:group-focus-within:opacity-100 lg:group-focus-within:translate-y-0 lg:group-focus-within:pointer-events-auto"
                  )}
               >
                  <AnimatePresence mode="wait" initial={false}>
                     {addedSize ? (
                        <Motion.div
                           key="added"
                           initial={{ opacity: 0, y: 4 }}
                           animate={{ opacity: 1, y: 0 }}
                           exit={{ opacity: 0, y: -4 }}
                           transition={{ duration: 0.15 }}
                           className={cn(
                              "h-7 flex items-center justify-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider",
                              isWhiteMode ? "text-[#141414]" : "text-white"
                           )}
                        >
                           <Check size={13} className="text-[#E53935]" />
                           Added Size {addedSize}
                        </Motion.div>
                     ) : sizes.length === 1 ? (
                        <button
                           type="button"
                           onClick={() => handleOneTapBuy(sizes[0])}
                           className={cn(
                              "w-full h-7 text-[11px] font-semibold uppercase tracking-[0.14em] flex items-center justify-center gap-1.5 transition-colors",
                              isWhiteMode ? "text-[#141414] hover:text-[#D71920]" : "text-white hover:text-[#E53935]"
                           )}
                        >
                           <ShoppingBag size={12} /> Add to Bag
                        </button>
                     ) : (
                        <div className="flex items-center justify-between gap-1">
                           <div className="flex items-center gap-1 flex-wrap" role="group" aria-label="Quick add size to bag">
                              {sizes.map((size) => {
                                 const available = isSizeInStock(size);
                                 return (
                                    <button
                                       key={size}
                                       type="button"
                                       disabled={!available}
                                       onClick={() => handleOneTapBuy(size)}
                                       className={cn(
                                          "min-w-[28px] h-7 px-1.5 text-[10px] font-bold uppercase border transition-colors",
                                          available
                                             ? isWhiteMode
                                                ? "border-black/25 bg-white text-[#141414] hover:bg-[#141414] hover:text-white hover:border-[#141414]"
                                                : "border-white/30 bg-[#1C1C1C] text-white hover:bg-white hover:text-[#141414] hover:border-white"
                                             : isWhiteMode
                                                ? "border-black/10 text-black/30 line-through cursor-not-allowed"
                                                : "border-white/10 text-white/30 line-through cursor-not-allowed"
                                       )}
                                    >
                                       {size}
                                    </button>
                                 );
                              })}
                           </div>
                           {quickOpen && (
                              <button
                                 type="button"
                                 onClick={() => setQuickOpen(false)}
                                 aria-label="Close quick add"
                                 className={cn(
                                    "p-1 transition-colors",
                                    isWhiteMode ? "text-[#141414]/60 hover:text-[#141414]" : "text-white/60 hover:text-white"
                                 )}
                              >
                                 <X size={13} />
                              </button>
                           )}
                        </div>
                     )}
                  </AnimatePresence>
               </div>
            )}
         </div>

         {/* Clean Caption with Price, Mobile Color Swatches & Quick Add */}
         <div className="px-2 sm:px-3 py-2 sm:py-2.5 flex flex-col gap-1.5 sm:gap-2 border-t border-white/10 mt-auto">
            <div className="flex items-start justify-between gap-2">
               <Link to={`/products/${product._id}`} className="min-w-0 flex-1">
                  <p className="text-[10px] sm:text-[11px] text-white/45 truncate leading-tight">
                     {categoryLabel}
                  </p>
                  <h3 className="text-[11px] sm:text-[13px] font-medium text-white truncate mt-0.5 group-hover:text-white/75 transition-colors">
                     {product.name}
                  </h3>
               </Link>

               <div className="text-right shrink-0 pt-0.5">
                  <span className="block text-[11px] sm:text-xs font-bold text-white tabular-nums">
                     LKR {Number(displayPrice || 0).toLocaleString()}
                  </span>
                  {hasSale && (
                     <span className="block text-[10px] text-white/40 line-through tabular-nums">
                        {Number(product.price).toLocaleString()}
                     </span>
                  )}
               </div>
            </div>

            <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-white/5">
               {colors.length > 0 ? (
                  <div className="flex items-center gap-1 flex-wrap min-w-0" role="group" aria-label={`Available colors for ${product.name}`}>
                     {colors.slice(0, 4).map((color, idx) => {
                        const isSelected = selectedColorIdx === idx;
                        return (
                           <button
                              key={color}
                              type="button"
                              aria-label={`Select color ${color}`}
                              aria-pressed={isSelected}
                              onClick={() => setSelectedColorIdx(idx)}
                              className={cn(
                                 "w-7 h-7 sm:w-6 sm:h-6 rounded-none flex items-center justify-center border transition-all",
                                 isSelected
                                    ? (isWhiteMode ? "border-[#141414] bg-black/5 scale-105" : "border-white bg-white/10 scale-105")
                                    : "border-transparent hover:border-white/30"
                              )}
                           >
                              <span
                                 className="w-4 h-4 rounded-none border border-black/25 shadow-inner"
                                 style={{ backgroundColor: getColorHex(color) }}
                              />
                           </button>
                        );
                     })}
                  </div>
               ) : (
                  <span className="text-[10px] text-white/45 truncate">{activeColor}</span>
               )}

               {anyInStock ? (
                  <button
                     type="button"
                     onClick={() => (sizes.length === 1 ? handleOneTapBuy(sizes[0]) : setQuickOpen((prev) => !prev))}
                     aria-label={`Quick add ${product.name}`}
                     aria-expanded={quickOpen}
                     className={cn(
                        "hidden lg:inline-flex h-7 px-2.5 border text-[10px] font-semibold uppercase tracking-[0.12em] items-center gap-1 shrink-0 transition-colors whitespace-nowrap",
                        addedSize
                           ? "ls-keep-white bg-[#E53935] border-[#E53935] text-white"
                           : quickOpen
                              ? (isWhiteMode ? "ls-keep-dark ls-keep-white bg-[#141414] border-[#141414] text-white" : "bg-white border-white text-[#4E0002]")
                              : (isWhiteMode ? "backdrop-blur-md bg-white/60 border-black/15 text-[#141414] shadow-[0_2px_10px_rgba(0,0,0,0.06),inset_0_1px_0_rgba(255,255,255,0.8)] hover:bg-[#141414] hover:text-white" : "bg-[#380002]/80 border-white/25 text-white hover:bg-white hover:text-[#4E0002]")
                     )}
                  >
                     {addedSize ? (
                        <>
                           <Check size={10} />
                           Added
                        </>
                     ) : (
                        <>
                           <Plus size={10} />
                           Quick Add
                        </>
                     )}
                  </button>
               ) : (
                  <span className="text-[10px] font-medium uppercase tracking-wider text-white/35">
                     Sold Out
                  </span>
               )}
            </div>

            {/* Mobile Direct 1-Tap Quick Size Row (no hover required on touchscreens) */}
            {anyInStock && (
               <div className="lg:hidden pt-1 flex items-center gap-1" role="group" aria-label={`Quick add size for ${product.name}`}>
                  {addedSize ? (
                     <div className="w-full h-7 flex items-center justify-center gap-1 bg-[#E53935] ls-keep-white text-white text-[10px] font-bold uppercase tracking-wider">
                        <Check size={11} /> Added Size {addedSize}
                     </div>
                  ) : (
                     sizes.slice(0, 5).map((size) => {
                        const available = isSizeInStock(size);
                        return (
                           <button
                              key={size}
                              type="button"
                              disabled={!available}
                              onClick={() => handleOneTapBuy(size)}
                              aria-label={`Quick add size ${size} to bag`}
                              className={cn(
                                 "flex-1 h-7 px-1 text-[10px] font-semibold uppercase border transition-colors rounded-none",
                                 available
                                    ? (isWhiteMode
                                       ? "backdrop-blur-md bg-white/65 border-black/15 text-[#141414] shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] active:bg-[#141414] active:text-white"
                                       : "ls-keep-white bg-[#380002]/85 border-white/25 text-white active:bg-white active:text-[#4E0002]")
                                    : "opacity-35 line-through cursor-not-allowed border-black/10"
                              )}
                           >
                              {size}
                           </button>
                        );
                     })
                  )}
               </div>
            )}
         </div>
      </article>
   );
}
