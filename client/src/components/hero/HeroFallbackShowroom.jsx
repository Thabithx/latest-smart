import React, { useState, useRef } from 'react';
import { ChevronLeft, ChevronRight, ArrowUpRight, Heart } from 'lucide-react';
import { useFavorites } from '../../context/FavoritesContext';
import { cn } from '../../utils/cn';

const FALLBACK_ITEMS = [
   {
      id: 'tee',
      title: 'Obsidian 320GSM Tee',
      category: 'T-Shirts',
      tag: 'Essential Drop',
      image: '/images/products/tee-black.jpg',
   },
   {
      id: 'shirt',
      title: 'Atelier Camp Overshirt',
      category: 'Shirts',
      tag: 'Tailored Layer',
      image: '/images/products/shirt-bone.svg',
   },
   {
      id: 'tank',
      title: 'Let With The Flow Acid-Wash Tank',
      category: 'Tanks',
      tag: 'Featured Drop',
      image: '/images/products/flow-tank-front.svg',
   },
   {
      id: 'hoodie',
      title: 'Crimson Signature Hoodie',
      category: 'Hoodies',
      tag: 'Best Seller',
      image: '/images/products/hoodie-crimson.jpg',
   },
   {
      id: 'jacket',
      title: 'Stealth Bomber Jacket',
      category: 'Jackets',
      tag: 'New Drop',
      image: '/images/products/jacket-black.svg',
   },
   {
      id: 'polo',
      title: 'Merino Knit Polo',
      category: 'Polos',
      tag: 'Fine Knit',
      image: '/images/products/polo-charcoal.svg',
   }
];

export function HeroFallbackShowroom({ items = FALLBACK_ITEMS, onSelectProduct }) {
   const [activeIndex, setActiveIndex] = useState(2);
   const trackRef = useRef(null);
   const { isFavorite, toggleFavorite } = useFavorites();

   const handleScroll = () => {
      const el = trackRef.current;
      if (!el) return;
      const center = el.scrollLeft + el.clientWidth / 2;
      let nearest = 0;
      let minDist = Infinity;
      Array.from(el.children).forEach((child, idx) => {
         const childCenter = child.offsetLeft + child.offsetWidth / 2;
         const d = Math.abs(center - childCenter);
         if (d < minDist) {
            minDist = d;
            nearest = idx;
         }
      });
      setActiveIndex(nearest);
   };

   const scrollToIdx = (idx) => {
      const clamped = (idx + items.length) % items.length;
      setActiveIndex(clamped);
      const child = trackRef.current?.children?.[clamped];
      if (child && trackRef.current) {
         const left = child.offsetLeft - (trackRef.current.clientWidth - child.offsetWidth) / 2;
         trackRef.current.scrollTo({ left, behavior: 'smooth' });
      }
   };

   const activeItem = items[activeIndex] || items[0];
   const activeFavId = activeItem.product?._id || `hero-${activeItem.id}`;
   const activeIsFav = isFavorite(activeFavId);

   return (
      <div className="relative w-full h-full flex flex-col justify-between py-4">
         <div className="absolute top-10 inset-x-0 h-px bg-white/15 pointer-events-none" />

         <div
            ref={trackRef}
            onScroll={handleScroll}
            className="flex items-center gap-4 md:gap-8 overflow-x-auto snap-x snap-mandatory px-[20vw] md:px-[32vw] py-6 no-scrollbar touch-pan-x"
         >
            {items.map((item, idx) => {
               const isSelected = idx === activeIndex;
               return (
                  <div
                     key={item.id}
                     className="snap-center shrink-0 w-[58vw] sm:w-[240px] md:w-[270px] flex flex-col items-center group"
                  >
                     <div className="w-0.5 h-6 bg-white/30 relative">
                        <div className="w-3 h-3 rounded-full border-2 border-white/50 border-b-transparent -top-2 -left-[5px] absolute" />
                     </div>
                     <div className="w-28 h-2.5 bg-[#161616] border border-white/25 -mb-px" />

                     <button
                        type="button"
                        onClick={() => (isSelected ? onSelectProduct?.(item) : scrollToIdx(idx))}
                        className={cn(
                           "relative w-full aspect-[3/4] overflow-hidden border transition-all duration-300 bg-[#181818]",
                           isSelected
                              ? "border-white/45 scale-[1.03]"
                              : "border-white/10 opacity-60 scale-95 hover:opacity-85"
                        )}
                     >
                        <img
                           src={item.image}
                           alt={item.title}
                           className="w-full h-full object-cover"
                        />
                     </button>
                  </div>
               );
            })}
         </div>

         <div className="relative z-20 px-3 sm:px-5 flex flex-col items-center">
            <div className="flex items-stretch bg-[#181818]/95 border border-white/12 divide-x divide-white/12 max-w-lg w-full">
               <button
                  type="button"
                  onClick={() => scrollToIdx(activeIndex - 1)}
                  aria-label="Previous garment"
                  className="w-11 bg-[#161616] hover:bg-[#222222] flex items-center justify-center text-white shrink-0"
               >
                  <ChevronLeft size={16} />
               </button>

               <button
                  type="button"
                  onClick={() => onSelectProduct?.(activeItem)}
                  className="flex-1 text-left px-3 py-2.5 min-w-0 hover:bg-[#1E1E1E]"
               >
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#D71920]">
                     {activeItem.category}
                  </p>
                  <p className="text-xs sm:text-sm font-medium text-white truncate">{activeItem.title}</p>
               </button>

               <button
                  type="button"
                  onClick={() =>
                     toggleFavorite(
                        activeItem.product || {
                           _id: `hero-${activeItem.id}`,
                           name: activeItem.title,
                           images: [activeItem.image],
                           category: { name: activeItem.category }
                        }
                     )
                  }
                  aria-pressed={activeIsFav}
                  aria-label="Add to favourite"
                  className={cn(
                     "px-3 flex items-center justify-center gap-1.5 text-[11px] font-medium uppercase tracking-wider shrink-0",
                     activeIsFav ? "bg-[#D71920] text-white" : "bg-[#161616] text-white/80 hover:text-white"
                  )}
               >
                  <Heart size={14} fill={activeIsFav ? 'currentColor' : 'none'} />
                  <span className="hidden xs:inline">{activeIsFav ? 'Saved' : 'Fav'}</span>
               </button>

               <button
                  type="button"
                  onClick={() => onSelectProduct?.(activeItem)}
                  className="px-4 bg-white text-[#1C1C1C] text-[11px] font-semibold uppercase tracking-wider flex items-center gap-1 shrink-0"
               >
                  View <ArrowUpRight size={13} />
               </button>

               <button
                  type="button"
                  onClick={() => scrollToIdx(activeIndex + 1)}
                  aria-label="Next garment"
                  className="w-11 bg-[#161616] hover:bg-[#222222] flex items-center justify-center text-white shrink-0"
               >
                  <ChevronRight size={16} />
               </button>
            </div>
         </div>
      </div>
   );
}
