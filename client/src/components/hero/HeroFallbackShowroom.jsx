import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ArrowUpRight } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { toThumbnailImageSrc } from '../../utils/imageOptimizer';
import { cn } from '../../utils/cn';

const FALLBACK_ITEMS = [
   {
      id: 'tank',
      title: 'Essential Black Tank Top',
      category: 'Tanks',
      image: '/images/products/flow-tank-front.svg'
   },
   {
      id: 'shirt',
      title: 'Tailored Mens Shirt',
      category: 'Shirts',
      image: '/images/products/shirt-pinstripe-front.webp'
   },
   {
      id: 'tshirt',
      title: 'Signature Boxy Tee',
      category: 'T-Shirts',
      image: '/images/products/tee-black.webp'
   },
   {
      id: 'hoodie',
      title: 'Boxy Fleece Hoodie',
      category: 'Hoodies',
      image: '/images/products/hoodie-crimson.webp'
   },
   {
      id: 'jeans',
      title: 'Wide Baggy Denims',
      category: 'Denims',
      image: '/images/products/chinos-black.svg'
   },
   {
      id: 'trousers',
      title: 'Tailored Dress Trousers',
      category: 'Trousers',
      image: '/images/products/chinos-black.svg'
   }
];

export function HeroFallbackShowroom({ items = FALLBACK_ITEMS, onSelectProduct }) {
   const navigate = useNavigate();
   const { isWhiteMode } = useTheme();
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

   return (
      <div className="relative w-full h-full flex flex-col justify-between py-2">
         <div className="absolute top-8 inset-x-0 h-px bg-white/15 pointer-events-none" />

         <div
            ref={trackRef}
            onScroll={handleScroll}
            className="flex items-center gap-2 md:gap-4 overflow-x-auto snap-x snap-mandatory px-[26vw] sm:px-[20vw] md:px-[34vw] py-2 sm:py-4 no-scrollbar touch-pan-x"
         >
            {items.map((item, idx) => {
               const isSelected = idx === activeIndex;
               return (
                  <div
                     key={item.id}
                     className="snap-center shrink-0 w-[40vw] sm:w-[210px] md:w-[235px] flex flex-col items-center group"
                  >
                     <div className="w-0.5 h-5 bg-white/30 relative">
                        <div className="w-3 h-3 rounded-full border-2 border-white/50 border-b-transparent -top-2 -left-[5px] absolute" />
                     </div>
                     <div className="w-28 h-2.5 bg-[#161616] border border-white/25 -mb-px" />

                     <button
                        type="button"
                        onClick={() => (isSelected ? onSelectProduct?.(item) : scrollToIdx(idx))}
                        className={cn(
                           'relative w-full aspect-[3/4] overflow-hidden border transition-all duration-300 bg-[#181818]',
                           isSelected
                              ? 'border-white/45 scale-[1.03]'
                              : 'border-white/10 opacity-60 scale-95 hover:opacity-85'
                        )}
                     >
                        <img
                           src={toThumbnailImageSrc(item.image)}
                           alt={item.title}
                           loading={idx === activeIndex ? 'eager' : 'lazy'}
                           decoding="async"
                           width="450"
                           height="600"
                           className="w-full h-full object-cover"
                        />
                     </button>
                  </div>
               );
            })}
         </div>

         <div className="relative z-20 px-3 sm:px-5 flex flex-col items-center">
            <div className="inline-flex items-stretch bg-[#181818]/95 border border-white/12 divide-x divide-white/12">
               <button
                  type="button"
                  onClick={() => scrollToIdx(activeIndex - 1)}
                  aria-label="Previous garment"
                  className="w-11 h-11 bg-[#161616] hover:bg-[#222222] flex items-center justify-center text-white shrink-0"
               >
                  <ChevronLeft size={16} />
               </button>

               <button
                  type="button"
                  onClick={() => navigate('/products')}
                  className={cn(
                     'px-6 h-11 text-[11px] font-semibold uppercase tracking-[0.16em] inline-flex items-center gap-1.5 shrink-0 transition-colors',
                     isWhiteMode
                        ? 'ls-keep-dark ls-keep-white bg-[#141414] hover:bg-black text-white'
                        : 'bg-white hover:bg-white/90 text-[#8E0002]'
                  )}
               >
                  <span>Shop Collection</span>
                  <ArrowUpRight size={13} />
               </button>

               <button
                  type="button"
                  onClick={() => scrollToIdx(activeIndex + 1)}
                  aria-label="Next garment"
                  className="w-11 h-11 bg-[#161616] hover:bg-[#222222] flex items-center justify-center text-white shrink-0"
               >
                  <ChevronRight size={16} />
               </button>
            </div>
         </div>
      </div>
   );
}
