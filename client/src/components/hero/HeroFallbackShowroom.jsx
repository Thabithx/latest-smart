import React, { useState, useRef } from 'react';
import { ChevronLeft, ChevronRight, ArrowUpRight, Sparkles } from 'lucide-react';
import { cn } from '../../utils/cn';

const FALLBACK_ITEMS = [
   {
      id: 'tee',
      title: 'Obsidian 320GSM Tee',
      category: 'T-Shirts',
      price: 'LKR 5,800',
      tag: 'Essential Drop',
      image: '/images/products/tee-black.jpg',
   },
   {
      id: 'shirt',
      title: 'Atelier Camp Overshirt',
      category: 'Shirts',
      price: 'LKR 8,400',
      tag: 'Tailored Layer',
      image: '/images/products/shirt-bone.svg',
   },
   {
      id: 'hoodie',
      title: 'Crimson Signature Hoodie',
      category: 'Hoodies',
      price: 'LKR 10,900',
      tag: 'Best Seller',
      image: '/images/products/hoodie-crimson.jpg',
   },
   {
      id: 'jacket',
      title: 'Stealth Bomber Jacket',
      category: 'Jackets',
      price: 'LKR 18,500',
      tag: 'New Drop',
      image: '/images/products/jacket-black.svg',
   },
   {
      id: 'polo',
      title: 'Merino Knit Polo',
      category: 'Premium Polos',
      price: 'LKR 7,500',
      tag: 'Fine Knit',
      image: '/images/products/polo-charcoal.svg',
   }
];

export function HeroFallbackShowroom({ items = FALLBACK_ITEMS, onSelectProduct }) {
   const [activeIndex, setActiveIndex] = useState(2);
   const trackRef = useRef(null);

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

   return (
      <div className="relative w-full h-full flex flex-col justify-between py-6">
         <div className="absolute top-12 inset-x-0 h-[3px] bg-gradient-to-r from-transparent via-white/35 to-transparent pointer-events-none" />

         <div
            ref={trackRef}
            onScroll={handleScroll}
            className="flex items-center gap-6 md:gap-10 overflow-x-auto snap-x snap-mandatory px-[20vw] md:px-[32vw] py-8 no-scrollbar touch-pan-x"
         >
            {items.map((item, idx) => {
               const isSelected = idx === activeIndex;
               return (
                  <div
                     key={item.id}
                     className="snap-center shrink-0 w-[56vw] sm:w-[240px] md:w-[270px] flex flex-col items-center group"
                  >
                     <div className="w-0.5 h-8 bg-white/40 relative">
                        <div className="w-3 h-3 rounded-full border-2 border-white/60 border-b-transparent -top-2 -left-[5px] absolute" />
                     </div>
                     <div className="w-28 h-2.5 border-t-2 border-x-2 border-white/30 rounded-t-full -mb-1" />

                     <button
                        type="button"
                        onClick={() => (isSelected ? onSelectProduct?.(item) : scrollToIdx(idx))}
                        className={cn(
                           "relative w-full aspect-[3/4] rounded-2xl overflow-hidden border transition-all duration-300 bg-[#171717]",
                           isSelected
                              ? "border-[#D71920] scale-105 shadow-[0_24px_60px_rgba(0,0,0,0.9)]"
                              : "border-white/10 opacity-60 scale-95 hover:opacity-85"
                        )}
                     >
                        <img
                           src={item.image}
                           alt={item.title}
                           className="w-full h-full object-cover"
                        />
                        {isSelected && (
                           <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#D71920] text-white text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
                              <Sparkles size={10} /> {item.tag}
                           </span>
                        )}
                     </button>
                  </div>
               );
            })}
         </div>

         <div className="relative z-20 px-4 sm:px-8 flex flex-col items-center gap-4">
            <div className="flex items-center gap-3 bg-[#171717]/95 backdrop-blur-md border border-white/15 rounded-2xl px-4 py-3 shadow-2xl max-w-md w-full justify-between">
               <button
                  type="button"
                  onClick={() => scrollToIdx(activeIndex - 1)}
                  aria-label="Previous garment"
                  className="w-10 h-10 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center text-white shrink-0"
               >
                  <ChevronLeft size={18} />
               </button>

               <button
                  type="button"
                  onClick={() => onSelectProduct?.(activeItem)}
                  className="flex-1 text-left px-2 min-w-0 group"
               >
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#D71920]">
                     {activeItem.category}
                  </p>
                  <p className="text-sm font-bold text-white truncate">{activeItem.title}</p>
                  <p className="text-xs text-white/65">{activeItem.price}</p>
               </button>

               <button
                  type="button"
                  onClick={() => onSelectProduct?.(activeItem)}
                  className="px-4 py-2.5 rounded-xl bg-[#D71920] hover:bg-[#B8141A] text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1 shrink-0"
               >
                  Explore <ArrowUpRight size={14} />
               </button>

               <button
                  type="button"
                  onClick={() => scrollToIdx(activeIndex + 1)}
                  aria-label="Next garment"
                  className="w-10 h-10 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center text-white shrink-0"
               >
                  <ChevronRight size={18} />
               </button>
            </div>
         </div>
      </div>
   );
}
