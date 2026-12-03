import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { Plus, Check, ShoppingBag, X } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { cn } from '../../utils/cn';
import { getColorHex, getProductFallbackImage } from '../../utils/colorSwatch';

export function ProductCard({ product }) {
   const { addToCart } = useCart();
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
   const imageUrl = product.images?.[0] || fallbackImg;
   const secondaryImage = product.images?.[1] && product.images?.[1] !== imageUrl ? product.images[1] : null;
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
      <article className="group relative flex flex-col bg-[#1C1C1C] h-full">
         {/* Edge-to-Edge Full-Bleed Image Frame */}
         <div className="relative aspect-[3/4] bg-[#1C1C1C] overflow-hidden">
            <Link to={`/products/${product._id}`} className="block w-full h-full">
               {!anyInStock && (
                  <span className="absolute top-2.5 left-2.5 z-10 px-2 py-0.5 bg-[#1C1C1C]/90 border border-white/15 text-[10px] font-medium uppercase tracking-[0.14em] text-white/75">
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

            {/* Slim 1-Tap Quick Add Size Bar */}
            {anyInStock && (
               <div
                  onClick={(e) => {
                     e.preventDefault();
                     e.stopPropagation();
                  }}
                  className={cn(
                     "absolute inset-x-0 bottom-0 z-20 bg-[#1C1C1C]/95 backdrop-blur-sm border-t border-white/12 px-2.5 py-2 transition-all duration-200",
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
                           className="h-7 flex items-center justify-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-white"
                        >
                           <Check size={13} className="text-[#D71920]" />
                           Added Size {addedSize}
                        </Motion.div>
                     ) : sizes.length === 1 ? (
                        <button
                           type="button"
                           onClick={() => handleOneTapBuy(sizes[0])}
                           className="w-full h-7 text-[11px] font-semibold uppercase tracking-[0.14em] text-white hover:text-[#D71920] flex items-center justify-center gap-1.5 transition-colors"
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
                                          "min-w-[28px] h-7 px-1.5 text-[10px] font-semibold uppercase border transition-colors",
                                          available
                                             ? "border-white/15 text-white hover:bg-white hover:text-[#1C1C1C] hover:border-white"
                                             : "border-white/5 text-white/20 line-through cursor-not-allowed"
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
                                 className="p-1 text-white/50 hover:text-white"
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

         {/* Minimal Flush Caption with Price & Quick Add */}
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

               {colors.length > 0 && (
                  <div className="flex items-center gap-1 pt-0.5 shrink-0" aria-label="Available colors">
                     {colors.slice(0, 3).map((color, idx) => (
                        <button
                           key={color}
                           type="button"
                           aria-label={`Select color ${color}`}
                           aria-pressed={selectedColorIdx === idx}
                           onClick={() => setSelectedColorIdx(idx)}
                           className={cn(
                              "w-2.5 h-2.5 border transition-transform",
                              selectedColorIdx === idx
                                 ? "border-white scale-110"
                                 : "border-white/25 hover:border-white/60"
                           )}
                           style={{ backgroundColor: getColorHex(color) }}
                        />
                     ))}
                  </div>
               )}
            </div>

            <div className="flex items-center justify-between gap-1.5 sm:gap-2 pt-1 border-t border-white/5">
               <div className="flex items-baseline gap-1 sm:gap-1.5 min-w-0">
                  <span className="text-[11px] sm:text-xs font-bold text-white tabular-nums truncate">
                     LKR {Number(displayPrice || 0).toLocaleString()}
                  </span>
                  {hasSale && (
                     <span className="text-[10px] text-white/40 line-through tabular-nums hidden sm:inline">
                        {Number(product.price).toLocaleString()}
                     </span>
                  )}
               </div>

               {anyInStock ? (
                  <button
                     type="button"
                     onClick={() => (sizes.length === 1 ? handleOneTapBuy(sizes[0]) : setQuickOpen((prev) => !prev))}
                     aria-label={`Quick add ${product.name}`}
                     aria-expanded={quickOpen}
                     className={cn(
                        "h-6 sm:h-7 px-1.5 sm:px-2.5 border text-[9px] sm:text-[10px] font-semibold uppercase tracking-[0.06em] sm:tracking-[0.12em] inline-flex items-center gap-1 shrink-0 transition-colors whitespace-nowrap",
                        addedSize
                           ? "bg-[#D71920] border-[#D71920] text-white"
                           : quickOpen
                              ? "bg-white border-white text-[#1C1C1C]"
                              : "bg-[#161616] border-white/15 text-white hover:bg-white hover:text-[#1C1C1C] hover:border-white"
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
         </div>
      </article>
   );
}
