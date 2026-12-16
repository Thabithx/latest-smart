import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Check, X } from 'lucide-react';
import { motion as Motion, useReducedMotion } from 'framer-motion';
import { useCart } from '../../context/CartContext';
import { useTheme } from '../../context/ThemeContext';
import { cn } from '../../utils/cn';
import { getProductFallbackImage } from '../../utils/colorSwatch';
import { toThumbnailImageSrc, handleImageError } from '../../utils/imageOptimizer';
import { productCategoryLabel } from '../../utils/categories';

export function ProductCard({ product, priority = false }) {
   const { addToCart } = useCart();
   const { isWhiteMode } = useTheme();
   const [quickOpen, setQuickOpen] = useState(false);
   const [addedSize, setAddedSize] = useState('');
   const reducedMotion = useReducedMotion();

   const sizes = product.sizes?.length > 0
      ? product.sizes
      : product.variants?.length > 0
         ? [...new Set(product.variants.map((v) => v.size).filter(Boolean))]
         : ['One Size'];
   const defaultColor = product.colors?.[0] || '';

   const isSizeInStock = (size) => {
      if (!product.variants || product.variants.length === 0) return true;
      const variant = product.variants.find((item) => item.size === size);
      return variant ? variant.stock > 0 : true;
   };
   const anyInStock = sizes.some(isSizeInStock);

   const fallbackImg = getProductFallbackImage(product);
   const allImages = Array.isArray(product.images) ? product.images : [];
   const rawPrimary = allImages[0] || fallbackImg;
   const imageUrl = toThumbnailImageSrc(rawPrimary);
   const rawSecondary = allImages[1];
   const secondaryImage = rawSecondary && rawSecondary !== rawPrimary
      ? toThumbnailImageSrc(rawSecondary)
      : null;
   const inStoreOnly = Boolean(product.inStoreOnly);
   const hasSale = product.salePrice > 0 && product.salePrice < product.price;
   const displayPrice = hasSale ? product.salePrice : product.price;

   const categoryLabel = productCategoryLabel(product);

   const preloadSecondary = () => {
      if (!secondaryImage || typeof window === 'undefined') return;
      const img = new Image();
      img.decoding = 'async';
      img.src = secondaryImage;
   };

   const handleOneTapBuy = async (size) => {
      if (inStoreOnly || !anyInStock || !isSizeInStock(size)) return;
      await addToCart(product, 1, size, defaultColor, { openDrawer: true });
      setAddedSize(size);
      setTimeout(() => {
         setAddedSize('');
         setQuickOpen(false);
      }, 1500);
   };

   return (
      <Motion.article
         onMouseEnter={preloadSecondary}
         onFocus={preloadSecondary}
         initial={reducedMotion ? false : { opacity: 0, y: 26 }}
         whileInView={{ opacity: 1, y: 0 }}
         viewport={{ once: true, amount: 0.15 }}
         whileHover={reducedMotion ? undefined : { y: -5 }}
         transition={{ type: 'spring', stiffness: 170, damping: 22, mass: 0.8 }}
         className="ls-product-card group relative flex flex-col bg-[#1C1C1C] h-full transition-[colors,box-shadow] duration-300 lg:hover:shadow-[0_18px_40px_-18px_rgba(0,0,0,0.45)]"
      >
         {/* Edge-to-Edge Zero-Margin Quick-Add Product Frame */}
         <div className="relative aspect-[4/5] bg-[#1C1C1C] isolate overflow-hidden">
            <Link to={`/products/${product._id}`} className="block w-full h-full">
               {inStoreOnly ? (
                  <span
                     data-on-photo="true"
                     className="ls-keep-dark ls-keep-white absolute top-2.5 left-2.5 z-20 px-2 py-0.5 bg-[#141414]/90 border border-white/20 text-[10px] font-medium uppercase tracking-[0.14em] text-white"
                  >
                     In Shop Only
                  </span>
               ) : !anyInStock && (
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
                  onError={(e) => handleImageError(e, fallbackImg)}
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

         {/* Clean Caption with Price & Quick Add */}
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

               {!inStoreOnly && (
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
               )}
            </div>

            <div className="hidden lg:flex items-center pt-1.5 border-t border-white/5">
               {inStoreOnly ? (
                  <Link
                     to={`/products/${product._id}`}
                     className="w-full h-7 flex items-center justify-center text-[10px] font-semibold uppercase tracking-wider text-white/60 hover:text-white transition-colors"
                  >
                     Available in Shop
                  </Link>
               ) : anyInStock ? (
                  <button
                     type="button"
                     onClick={() => (sizes.length === 1 ? handleOneTapBuy(sizes[0]) : setQuickOpen((prev) => !prev))}
                     aria-label={`Quick add ${product.name}`}
                     aria-expanded={quickOpen}
                     className={cn(
                        "w-full h-7 px-2.5 border text-[10px] font-semibold uppercase tracking-[0.12em] inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap",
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
                  <span className="w-full text-center text-[10px] font-medium uppercase tracking-wider text-white/35">
                     Sold Out
                  </span>
               )}
            </div>

            {/* Desktop Collapsible Quick Size Row (never overlays or crops product photo) */}
            {!inStoreOnly && anyInStock && quickOpen && sizes.length > 1 && (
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

            {inStoreOnly && (
               <Link
                  to={`/products/${product._id}`}
                  className="lg:hidden pt-1 h-7 flex items-center justify-center text-[10px] font-semibold uppercase tracking-wider text-white/60"
               >
                  Available in Shop
               </Link>
            )}

            {/* Mobile Direct 1-Tap Quick Size Row (single bottom size bar on mobile) */}
            {!inStoreOnly && anyInStock && (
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
      </Motion.article>
   );
}
