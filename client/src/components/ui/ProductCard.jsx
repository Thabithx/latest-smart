import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion as Motion } from 'framer-motion';
import { Heart, ArrowUpRight } from 'lucide-react';
import { useFavorites } from '../../context/FavoritesContext';
import { cn } from '../../utils/cn';
import { getColorHex, getProductFallbackImage } from '../../utils/colorSwatch';

export function ProductCard({ product }) {
   const { isFavorite, toggleFavorite } = useFavorites();
   const [selectedColorIdx, setSelectedColorIdx] = useState(0);

   const colors = product.colors?.length > 0 ? product.colors : [];
   const sizes = product.sizes?.length > 0 ? product.sizes : ['One Size'];
   const activeColor = colors[selectedColorIdx] || 'Charcoal';

   const fallbackImg = getProductFallbackImage(product);
   const imageUrl = product.images?.[0] || fallbackImg;
   const secondaryImage = product.images?.[1] && product.images?.[1] !== imageUrl ? product.images[1] : null;
   const favorited = isFavorite(product._id);

   const categoryLabel =
      product.category?.name ||
      product.categories?.[0]?.name ||
      "Men's";

   const handleToggleFav = (e) => {
      e.preventDefault();
      e.stopPropagation();
      toggleFavorite(product, sizes[0], activeColor);
   };

   return (
      <article className="group relative flex flex-col bg-[#1C1C1C] h-full">
         {/* Edge-to-Edge Full-Bleed Image Frame */}
         <div className="relative aspect-[3/4] bg-[#161616] overflow-hidden">
            <Link to={`/products/${product._id}`} className="block w-full h-full">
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

            {/* Small Always-Accessible Quick Favourite Button */}
            <Motion.button
               type="button"
               whileTap={{ scale: 0.9 }}
               onClick={handleToggleFav}
               aria-pressed={favorited}
               aria-label={favorited ? `Remove ${product.name} from favourites` : `Add ${product.name} to favourites`}
               className={cn(
                  "absolute top-2.5 right-2.5 z-20 w-8 h-8 border flex items-center justify-center transition-colors duration-200",
                  favorited
                     ? "bg-[#D71920] border-[#D71920] text-white"
                     : "bg-[#1C1C1C]/75 backdrop-blur-sm border-white/15 text-white/80 hover:text-white hover:border-white/45"
               )}
            >
               <Heart size={14} fill={favorited ? 'currentColor' : 'none'} strokeWidth={1.9} />
            </Motion.button>

            {/* Minimal Hover Bar: Add to Fav + Inspect Piece */}
            <div className="hidden lg:flex absolute inset-x-0 bottom-0 z-20 bg-[#1C1C1C]/95 backdrop-blur-sm border-t border-white/12 divide-x divide-white/12 opacity-0 translate-y-2 pointer-events-none group-hover:opacity-100 group-hover:translate-y-0 group-hover:pointer-events-auto group-focus-within:opacity-100 group-focus-within:translate-y-0 group-focus-within:pointer-events-auto transition-all duration-200">
               <button
                  type="button"
                  onClick={handleToggleFav}
                  className={cn(
                     "flex-1 h-9 text-[10px] font-semibold uppercase tracking-[0.14em] flex items-center justify-center gap-1.5 transition-colors",
                     favorited ? "bg-[#D71920] text-white" : "text-white/85 hover:bg-white hover:text-[#1C1C1C]"
                  )}
               >
                  <Heart size={12} fill={favorited ? 'currentColor' : 'none'} />
                  {favorited ? 'Favourited' : 'Add to Fav'}
               </button>
               <Link
                  to={`/products/${product._id}`}
                  className="px-3 h-9 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/75 hover:bg-white hover:text-[#1C1C1C] flex items-center justify-center gap-1 transition-colors"
               >
                  View <ArrowUpRight size={12} />
               </Link>
            </div>
         </div>

         {/* Minimal Flush Caption */}
         <div className="px-3 py-2.5 flex items-end justify-between gap-2 border-t border-white/10">
            <Link to={`/products/${product._id}`} className="min-w-0 flex-1">
               <p className="text-[11px] text-white/45 truncate leading-tight">
                  {categoryLabel}
               </p>
               <h3 className="text-xs sm:text-[13px] font-medium text-white truncate mt-0.5 group-hover:text-white/75 transition-colors">
                  {product.name}
               </h3>
            </Link>

            {colors.length > 0 && (
               <div className="flex items-center gap-1 shrink-0 pb-0.5" aria-label="Available colors">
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
      </article>
   );
}
