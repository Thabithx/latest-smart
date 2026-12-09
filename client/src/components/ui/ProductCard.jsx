import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Check, X } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useTheme } from '../../context/ThemeContext';
import { cn } from '../../utils/cn';
import { getColorHex, getProductFallbackImage } from '../../utils/colorSwatch';
import { toThumbnailImageSrc } from '../../utils/imageOptimizer';

export function ProductCard({ product, priority = false }) {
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
   const colorOffset = selectedColorIdx * 3;
   const allImages = Array.isArray(product.images) ? product.images : [];
   const hasStrideImage = Boolean(allImages[colorOffset]);
   const rawPrimary = allImages[hasStrideImage ? colorOffset : 0] || fallbackImg;
   const imageUrl = toThumbnailImageSrc(rawPrimary);
   const rawSecondary = hasStrideImage ? allImages[colorOffset + 1] : allImages[1];
   const secondaryImage = rawSecondary && rawSecondary !== rawPrimary
      ? toThumbnailImageSrc(rawSecondary)
      : null;
   const hasSale = product.salePrice > 0 && product.salePrice < product.price;
   const displayPrice = hasSale ? product.salePrice : product.price;

   const categoryLabel =
      product.category?.name ||
      product.categories?.[0]?.name ||
      "Men's";

   const preloadSecondary = () => {
      if (!secondaryImage || typeof window === 'undefined') return;
      const img = new Image();
      img.decoding = 'async';
      img.src = secondaryImage;
   };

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
      <article
         onMouseEnter={preloadSecondary}
         onFocus={preloadSecondary}
         className="ls-product-card group relative flex flex-col bg-[#1C1C1C] h-full transition-colors duration-300"
      >
         {/* Edge-to-Edge Zero-Margin Quick-Add Product Frame */}
         <div className="relative aspect-[4/5] bg-[#1C1C1C] isolate overflow-hidden">
            <Link to={`/products/${product._id}`} className="block w-full h-full">
               {!anyInStock && (
                  <span
                     data-on-photo="true"
                     className="ls-keep-dark ls-keep-white absolute top-2.5 left-2.5 z-20 px-2 py-0.5 bg-[#141414]/90 border border-white/20 text-[10px] font-medium uppercase tracking-[0.14em] text-white"
                  >
                     Sold Out
                  </span>
               )}

               <img
                  src={imageUrl}
                  alt={product.name}
                  loading={priority ? 'eager' : 'lazy'}
                  fetchPriority={priority ? 'high' : 'auto'}
                  decoding="async"
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 25vw"
                  width="800"
                  height="1000"
                  onError={(e) => {
                     if (e.currentTarget.src !== window.location.origin + fallbackImg) {
                        e.currentTarget.src = fallbackImg;
                     }
                  }}
                  className={cn(
                     "w-full h-full object-cover object-center transition-[opacity,transform] duration-[360ms] ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[opacity,transform]",
                     secondaryImage ? "lg:group-hover:opacity-0 lg:group-hover:scale-[1.03]" : "lg:group-hover:scale-[1.045]"
                  )}
               />

               {secondaryImage && (
                  <div
                     className={cn(
                        "hidden lg:block absolute inset-0 z-10 overflow-hidden opacity-0 lg:group-hover:opacity-100 transition-opacity duration-[360ms] ease-[cubic-bezier(0.22,1,0.36,1)] pointer-events-none",
                        isWhiteMode ? "bg-[#FAFAFA]" : "bg-[#1C1C1C]"
                     )}
                  >
                     <img
                        src={secondaryImage}
                        alt={`${product.name} alternate view`}
                        loading="lazy"
                        decoding="async"
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 25vw"
                        width="800"
                        height="1000"
                        className="w-full h-full object-cover object-center scale-[1.03] lg:group-hover:scale-100 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
                     />
                  </div>
               )}
            </Link>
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

            {/* Desktop Collapsible Quick Size Row (never overlays or crops product photo) */}
            {anyInStock && quickOpen && sizes.length > 1 && (
               <div
                  className={cn(
                     "hidden lg:block pt-2 border-t",
                     isWhiteMode ? "border-black/10" : "border-white/10"
                  )}
                  role="group"
                  aria-label={`Select size for ${product.name}`}
               >
                  {addedSize ? (
                     <div className="w-full h-7 flex items-center justify-center gap-1 bg-[#E53935] ls-keep-white text-white text-[10px] font-bold uppercase tracking-wider">
                        <Check size={11} /> Added Size {addedSize}
                     </div>
                  ) : (
                     <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1 flex-wrap flex-1">
                           {sizes.map((size) => {
                              const available = isSizeInStock(size);
                              return (
                                 <button
                                    key={size}
                                    type="button"
                                    disabled={!available}
                                    onClick={() => handleOneTapBuy(size)}
                                    aria-label={`Quick add size ${size} to bag`}
                                    className={cn(
                                       "min-w-[30px] h-7 px-1.5 text-[10px] font-bold uppercase border transition-colors rounded-none",
                                       available
                                          ? isWhiteMode
                                             ? "border-black/25 bg-white text-[#141414] hover:bg-[#141414] hover:text-white hover:border-[#141414]"
                                             : "ls-keep-white border-white/30 bg-[#380002]/85 text-white hover:bg-white hover:text-[#4E0002] hover:border-white"
                                          : isWhiteMode
                                             ? "border-black/10 text-black/35 line-through cursor-not-allowed"
                                             : "border-white/15 text-white/35 line-through cursor-not-allowed"
                                    )}
                                 >
                                    {size}
                                 </button>
                              );
                           })}
                        </div>
                        <button
                           type="button"
                           onClick={() => setQuickOpen(false)}
                           aria-label="Close quick add"
                           className={cn(
                              "w-7 h-7 flex items-center justify-center border shrink-0 transition-colors rounded-none",
                              isWhiteMode
                                 ? "border-black/15 text-[#141414]/65 hover:text-[#141414]"
                                 : "border-white/20 text-white/65 hover:text-white"
                           )}
                        >
                           <X size={12} />
                        </button>
                     </div>
                  )}
               </div>
            )}

            {/* Mobile Direct 1-Tap Quick Size Row (single bottom size bar on mobile) */}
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
                                    : (isWhiteMode
                                       ? "opacity-40 line-through cursor-not-allowed border-black/10 text-black/35"
                                       : "opacity-40 line-through cursor-not-allowed border-white/15 text-white/35")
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
