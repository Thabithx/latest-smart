import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';
import { cn } from '../../utils/cn';
import { getColorHex, getProductFallbackImage } from '../../utils/colorSwatch';

export function ProductCard({ product }) {
   const { isWhiteMode } = useTheme();
   const [selectedColorIdx, setSelectedColorIdx] = useState(0);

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

   return (
      <article className="group relative flex flex-col bg-[#1C1C1C] h-full">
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
         </div>

         {/* Clean Caption with Mobile-Friendly Color Selector */}
         <div className="px-2.5 sm:px-3 py-2.5 flex flex-col gap-2 border-t border-white/10 mt-auto">
            <div className="flex items-start justify-between gap-2">
               <Link to={`/products/${product._id}`} className="min-w-0 flex-1">
                  <p className="text-[10px] sm:text-[11px] text-white/45 truncate leading-tight">
                     {categoryLabel}
                  </p>
                  <h3 className="text-xs sm:text-[13px] font-medium text-white truncate mt-0.5 group-hover:text-white/75 transition-colors">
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

            {colors.length > 0 && (
               <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/5">
                  <div className="flex items-center gap-1 flex-wrap" role="group" aria-label={`Available colors for ${product.name}`}>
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
                                 "w-7 h-7 sm:w-6 sm:h-6 rounded-full flex items-center justify-center border transition-all",
                                 isSelected
                                    ? (isWhiteMode ? "border-[#141414] bg-black/5 scale-105" : "border-white bg-white/10 scale-105")
                                    : "border-transparent hover:border-white/30"
                              )}
                           >
                              <span
                                 className="w-4 h-4 rounded-full border border-black/20 shadow-inner"
                                 style={{ backgroundColor: getColorHex(color) }}
                              />
                           </button>
                        );
                     })}
                  </div>
                  <span className="text-[10px] font-medium text-white/50 truncate max-w-[78px]">
                     {activeColor}
                  </span>
               </div>
            )}
         </div>
      </article>
   );
}
