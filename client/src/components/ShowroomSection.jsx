import React, { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import {
   ArrowRight,
   ChevronLeft,
   ChevronRight,
   ShoppingBag,
   Check,
   MapPin,
   Clock,
   Phone,
   Navigation,
   MessageCircle,
   X,
   ArrowUpRight
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useTheme } from '../context/ThemeContext';
import { BrandMark } from './ui/BrandMark';
import { getProductFallbackImage } from '../utils/colorSwatch';
import { cn } from '../utils/cn';

const SHOWROOM_FLOORS = [
   {
      id: 'floor-1',
      code: '01',
      label: '01 · Loft',
      title: 'Brick Bay & Polo Vault',
      subtitle: 'Stone-Brick Columns · Earth-Tone Polos & Overshirts',
      image: '/images/showroom/floor-3.jpg',
      alt: 'Latest Smart Anuradhapura polo vault with stone-brick columns and center polo racks',
      hotspots: [
         {
            id: 'hs-spectrum',
            x: 49,
            y: 72,
            zone: 'Center Rail',
            title: 'Curated Palette Polos',
            desc: 'Full seasonal run across slate, bone, sage, and obsidian colorways.',
            keywords: ['polo', 'merino'],
            fallbackImg: '/images/products/polo-charcoal.svg'
         },
         {
            id: 'hs-brick-bay',
            x: 16,
            y: 38,
            zone: 'Brick Column Bay',
            title: 'Architectural Overshirts',
            desc: 'Crisp cotton-twill camp collars and textured button-downs lined along stone-brick bays.',
            keywords: ['overshirt', 'shirt'],
            fallbackImg: '/images/products/shirt-bone.svg'
         },
         {
            id: 'hs-table',
            x: 88,
            y: 66,
            zone: 'Heritage Fitting Table',
            title: 'In-Store Fit Consultation',
            desc: 'Compare fabric hand-feel and inspect exact measurements alongside our team.',
            keywords: ['jacket', 'bomber'],
            fallbackImg: '/images/products/jacket-black.svg'
         }
      ]
   },
   {
      id: 'floor-2',
      code: '02',
      label: '02 · Atrium',
      title: 'Main Atrium & Lounge',
      subtitle: 'Timber Louver Wall · Textured Knits & Tailored Ensembles',
      image: '/images/showroom/floor-1.jpg',
      alt: 'Latest Smart main atrium featuring timber louver wall, spotlight ceiling, and knitwear aisle',
      hotspots: [
         {
            id: 'hs-louver',
            x: 84,
            y: 36,
            zone: 'Timber Louver Wall',
            title: 'Textured White Knitwear',
            desc: 'Breathable fine-gauge polos and structured short-sleeve knits hung along natural cedar louvers.',
            keywords: ['polo', 'shirt', 'merino'],
            fallbackImg: '/images/products/shirt-bone.svg'
         },
         {
            id: 'hs-island',
            x: 41,
            y: 76,
            zone: 'Central Island',
            title: 'Essential Piqué Polos',
            desc: 'Deep forest green, slate, and midnight cotton piqué silhouettes folded by fit.',
            keywords: ['polo', 'merino'],
            fallbackImg: '/images/products/polo-charcoal.svg'
         },
         {
            id: 'hs-mannequin',
            x: 55,
            y: 52,
            zone: 'Atrium Pedestal',
            title: 'Seasonal Layered Fit',
            desc: 'Balanced boxy proportions styled from our flagship rack.',
            keywords: ['overshirt', 'jacket'],
            fallbackImg: '/images/products/jacket-black.svg'
         }
      ]
   },
   {
      id: 'floor-3',
      code: '03',
      label: '03 · Studio',
      title: 'Tank Studio & Signature Wall',
      subtitle: 'Carved Latest Smart Wall · Mineral-Dyed Tanks & Tees',
      image: '/images/showroom/floor-2.jpg',
      alt: 'Latest Smart tank studio featuring mineral-dyed tank mannequin and signature wood wall',
      hotspots: [
         {
            id: 'hs-tank-mannequin',
            x: 34,
            y: 68,
            zone: 'Foreground Mannequin',
            title: 'Mineral-Dyed Graphic Tanks',
            desc: 'Sleeveless heavyweight washed charcoal cotton with crisp distress graphics.',
            keywords: ['flow', 'tank', 'tee'],
            fallbackImg: '/images/products/flow-tank-front.svg'
         },
         {
            id: 'hs-aframe',
            x: 55,
            y: 76,
            zone: 'Timber A-Frame',
            title: 'Heavyweight Back Prints',
            desc: '320GSM–480GSM boxy tees and fleece layers pulled fresh from the studio floor.',
            keywords: ['hoodie', 'tee'],
            fallbackImg: '/images/products/hoodie-crimson.jpg'
         },
         {
            id: 'hs-tapers',
            x: 84,
            y: 62,
            zone: 'Latest Smart Feature Wall',
            title: 'Tailored Taper Trousers',
            desc: 'Clean single-pleat cotton gabardine trousers displayed beneath our carved wood wall.',
            keywords: ['chino', 'taper'],
            fallbackImg: '/images/products/chinos-black.svg'
         }
      ]
   }
];

export function ShowroomSection({ products = [] }) {
   const { addToCart } = useCart();
   const [quickAddedSpotId, setQuickAddedSpotId] = useState('');

   // 'entrance' | 'floor-1' | 'floor-2' | 'floor-3' | 'visit'
   const [activeStage, setActiveStage] = useState('entrance');
   const [selectedHotspot, setSelectedHotspot] = useState(null);
   const [hoveredHotspotId, setHoveredHotspotId] = useState(null);
   const [cursor, setCursor] = useState({ x: 50, y: 50, dx: 0, dy: 0 });
   const [showMap, setShowMap] = useState(false);

   const trackRef = useRef(null);

   const resolveProductsForHotspot = (spot) => {
      if (!spot) return [];
      const matched = products.filter((p) =>
         spot.keywords.some(
            (kw) =>
               (p.name || '').toLowerCase().includes(kw) ||
               (p.category?.name || '').toLowerCase().includes(kw)
         )
      );
      if (matched.length > 0) return matched.slice(0, 3);
      return [
         {
            _id: `spot-${spot.id}`,
            name: spot.title,
            description: spot.desc,
            images: [spot.fallbackImg],
            category: { name: spot.zone },
            colors: ['Charcoal', 'Obsidian'],
            sizes: ['S', 'M', 'L', 'XL']
         }
      ];
   };

   const jumpToStage = (stageId) => {
      setActiveStage(stageId);
      setSelectedHotspot(null);

      if (stageId.startsWith('floor-')) {
         const idx = SHOWROOM_FLOORS.findIndex((f) => f.id === stageId);
         requestAnimationFrame(() => {
            if (trackRef.current && idx >= 0) {
               trackRef.current.scrollTo({
                  left: idx * trackRef.current.clientWidth,
                  behavior: 'smooth'
               });
            }
         });
      }
   };

   const handleHorizontalScroll = () => {
      const el = trackRef.current;
      if (!el || el.clientWidth === 0) return;
      const idx = Math.round(el.scrollLeft / el.clientWidth);
      const floor = SHOWROOM_FLOORS[idx];
      if (floor && floor.id !== activeStage) {
         setActiveStage(floor.id);
      }
   };

   const handleMouseMove = (e) => {
      const rect = e.currentTarget.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = ((e.clientX - rect.left) / rect.width) * 100;
      const py = ((e.clientY - rect.top) / rect.height) * 100;
      setCursor({
         x: px,
         y: py,
         dx: ((px - 50) / 50) * -10,
         dy: ((py - 50) / 50) * -8
      });
   };

   const currentFloorIdx = SHOWROOM_FLOORS.findIndex((f) => f.id === activeStage);
   const hotspotProducts = resolveProductsForHotspot(selectedHotspot);
   const { isWhiteMode } = useTheme();

   return (
      <section
         id="showroom"
         aria-label="Interactive Physical Showroom"
         className="relative w-full overflow-hidden my-0"
      >
         {/* Top & bottom subtle gradient seam blends into global wave canvas */}
         <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 inset-x-0 h-10 z-20"
            style={{ background: 'linear-gradient(to bottom, var(--ls-wave-base) 0%, transparent 100%)', opacity: 0.48 }}
         />
         <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 inset-x-0 h-10 z-20"
            style={{ background: 'linear-gradient(to top, var(--ls-wave-base) 0%, transparent 100%)', opacity: 0.48 }}
         />
         {/* Main Interactive Viewport */}
         <div
            onMouseMove={handleMouseMove}
            className="relative w-full min-h-[60dvh] md:min-h-[82dvh] flex flex-col justify-between bg-[#141414]"
         >
            <AnimatePresence mode="wait">
               {/* 1. THE ENTRANCE */}
               {activeStage === 'entrance' && (
                  <Motion.div
                     key="entrance"
                     initial={{ opacity: 0 }}
                     animate={{ opacity: 1 }}
                     exit={{ opacity: 0, scale: 1.03 }}
                     transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                     className="relative w-full min-h-[60dvh] md:min-h-[82dvh] flex flex-col justify-between overflow-hidden"
                  >
                     <img
                        src="/images/showroom/floor-2.jpg"
                        alt="Latest Smart Flagship Entrance"
                        style={{
                           transform: `scale(1.06) translate3d(${cursor.dx}px, ${cursor.dy}px, 0)`
                        }}
                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 ease-out brightness-[0.68] contrast-[1.14] saturate-[0.82]"
                     />

                     {/* Dark Studio Vignette & Cursor Beam */}
                     <div
                        aria-hidden="true"
                        className="absolute inset-0 pointer-events-none"
                        style={{
                           background: `radial-gradient(circle 420px at ${cursor.x}% ${cursor.y}%, rgba(255,255,255,0.08), transparent 70%), linear-gradient(to top, rgba(20,20,20,0.92) 0%, rgba(20,20,20,0.35) 55%, rgba(20,20,20,0.65) 100%)`
                        }}
                     />

                     <div data-on-photo="true" className="relative z-10 px-4 sm:px-8 pt-6 flex items-center justify-between text-[11px] font-medium uppercase tracking-[0.2em] text-white/75">
                        <span>Anuradhapura Flagship</span>
                        <span>3 Floors · Live Space</span>
                     </div>

                     <div data-on-photo="true" className="relative z-10 px-4 sm:px-8 pb-24 sm:pb-28 max-w-3xl space-y-5">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#E53935]">
                           Physical Experience
                        </p>
                        <h2 className="text-2xl sm:text-5xl md:text-6xl font-semibold tracking-tight text-white leading-[1.06]">
                           Step Inside <BrandMark bare className="inline-flex" />.
                        </h2>
                        <p className="text-sm sm:text-base text-white/80 max-w-lg leading-relaxed">
                           Walk through our actual showroom floors, inspect racks via interactive hotspots, explore featured pieces, and visit us in person.
                        </p>

                        <div className="pt-2 flex flex-wrap items-center gap-3">
                           <button
                              type="button"
                              onClick={() => jumpToStage('floor-1')}
                              className="btn-brand group"
                           >
                              Enter Showroom
                              <ArrowRight size={15} className="transition-transform duration-200 group-hover:translate-x-1" />
                           </button>
                           <button
                              type="button"
                              onClick={() => jumpToStage('visit')}
                              className={cn(
                                 "inline-flex items-center justify-center gap-2 px-6 py-3.5 text-xs font-bold uppercase tracking-[0.16em] transition-all border backdrop-blur-md",
                                 isWhiteMode
                                    ? "ls-keep-white bg-white/65 text-[#141414] border-white/70 shadow-[0_6px_22px_rgba(0,0,0,0.12),inset_0_1px_0_rgba(255,255,255,0.8)] hover:bg-white/90"
                                    : "ls-keep-dark ls-keep-white bg-[#4E0002]/92 text-white border-white/35 hover:bg-white hover:text-[#4E0002]"
                              )}
                           >
                              Address &amp; Hours
                           </button>
                        </div>
                     </div>
                  </Motion.div>
               )}

               {/* 2, 3, 4. EXPLORE + DISCOVER HOTSPOTS + COLLECTIONS */}
               {activeStage.startsWith('floor-') && (
                  <Motion.div
                     key="floors-walkthrough"
                     initial={{ opacity: 0, scale: 0.98 }}
                     animate={{ opacity: 1, scale: 1 }}
                     exit={{ opacity: 0 }}
                     transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                     className="relative w-full min-h-[60dvh] md:min-h-[82dvh] flex flex-col"
                  >
                     {/* Horizontal Scrollable Floor Rooms */}
                     <div
                        ref={trackRef}
                        onScroll={handleHorizontalScroll}
                        className="flex-1 w-full flex overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar"
                     >
                        {SHOWROOM_FLOORS.map((floor) => (
                           <div
                              key={floor.id}
                              className="relative w-full min-h-[60dvh] md:min-h-[82dvh] shrink-0 snap-center overflow-hidden bg-[#141414]"
                           >
                              <img
                                 src={floor.image}
                                 alt={floor.alt}
                                 style={{
                                    transform: `scale(1.04) translate3d(${cursor.dx * 0.8}px, ${cursor.dy * 0.8}px, 0)`
                                 }}
                                 className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 ease-out brightness-[0.76] contrast-[1.12] saturate-[0.84]"
                              />

                              {/* Atmospheric Theme Filter & Subtle Pointer Spotlight */}
                              <div
                                 aria-hidden="true"
                                 className="absolute inset-0 pointer-events-none"
                                 style={{
                                    background: `radial-gradient(circle 360px at ${cursor.x}% ${cursor.y}%, rgba(255,255,255,0.07), transparent 72%), linear-gradient(to top, rgba(20,20,20,0.92) 0%, rgba(20,20,20,0.18) 50%, rgba(20,20,20,0.58) 100%)`
                                 }}
                              />

                              {/* Room Caption Overlay */}
                              <div data-on-photo="true" className="relative z-10 px-4 sm:px-8 pt-6 flex items-start justify-between gap-4 pointer-events-none">
                                 <div>
                                    <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#E53935]">
                                       Floor {floor.code} / Discover Hotspots
                                    </p>
                                    <h3 className="text-xl sm:text-3xl font-bold text-white tracking-tight mt-1">
                                       {floor.title}
                                    </h3>
                                    <p className="text-xs text-white/75 mt-1 hidden sm:block">
                                       {floor.subtitle}
                                    </p>
                                 </div>

                                 <div
                                    className={cn(
                                       "pointer-events-auto flex items-center gap-1 border backdrop-blur-md",
                                       isWhiteMode
                                          ? "ls-keep-white bg-white/65 border-white/60 text-[#141414] shadow-[0_4px_16px_rgba(0,0,0,0.1),inset_0_1px_0_rgba(255,255,255,0.8)]"
                                          : "ls-keep-dark ls-keep-white bg-[#4E0002]/90 border-white/25 text-white"
                                    )}
                                 >
                                    <button
                                       type="button"
                                       onClick={() => {
                                          const prev = currentFloorIdx > 0 ? SHOWROOM_FLOORS[currentFloorIdx - 1].id : 'entrance';
                                          jumpToStage(prev);
                                       }}
                                       aria-label="Previous showroom space"
                                       className={cn(
                                          "w-9 h-9 flex items-center justify-center transition-colors",
                                          isWhiteMode ? "text-[#141414]/80 hover:text-[#141414] hover:bg-black/5" : "text-white/80 hover:text-white hover:bg-white/10"
                                       )}
                                    >
                                       <ChevronLeft size={16} />
                                    </button>
                                    <button
                                       type="button"
                                       onClick={() => {
                                          const next =
                                             currentFloorIdx < SHOWROOM_FLOORS.length - 1
                                                ? SHOWROOM_FLOORS[currentFloorIdx + 1].id
                                                : 'visit';
                                          jumpToStage(next);
                                       }}
                                       aria-label="Next showroom space"
                                       className={cn(
                                          "w-9 h-9 flex items-center justify-center transition-colors border-l",
                                          isWhiteMode ? "border-black/15 text-[#141414]/80 hover:text-[#141414] hover:bg-black/5" : "border-white/20 text-white/80 hover:text-white hover:bg-white/10"
                                       )}
                                    >
                                       <ChevronRight size={16} />
                                    </button>
                                 </div>
                              </div>

                              {/* Interactive Hotspots Mapped to Real Garments */}
                              {floor.hotspots.map((spot) => {
                                 const isSelected = selectedHotspot?.id === spot.id;
                                 const isHovered = hoveredHotspotId === spot.id;
                                 return (
                                    <div
                                       key={spot.id}
                                       style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                                       className="absolute z-20 -translate-x-1/2 -translate-y-1/2"
                                    >
                                       <button
                                          type="button"
                                          onMouseEnter={() => setHoveredHotspotId(spot.id)}
                                          onMouseLeave={() => setHoveredHotspotId(null)}
                                          onClick={() => setSelectedHotspot(isSelected ? null : spot)}
                                          aria-label={`Inspect ${spot.title}`}
                                          aria-expanded={isSelected}
                                          className="group relative w-9 h-9 flex items-center justify-center focus:outline-none"
                                       >
                                          <span
                                             className={cn(
                                                "absolute inset-1 border transition-all duration-300",
                                                isSelected || isHovered
                                                   ? "border-[#D71920] scale-125"
                                                   : "border-white/60 animate-ping opacity-45"
                                             )}
                                          />
                                          <span
                                             className={cn(
                                                "relative w-3.5 h-3.5 border transition-colors",
                                                isSelected
                                                   ? "bg-[#D71920] border-white"
                                                   : "bg-white border-[#1C1C1C] group-hover:bg-[#D71920]"
                                             )}
                                          />
                                       </button>

                                       {/* Hover Label */}
                                       <AnimatePresence>
                                          {(isHovered || isSelected) && (
                                             <Motion.div
                                                data-on-photo="true"
                                                initial={{ opacity: 0, y: 4 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                exit={{ opacity: 0, y: 4 }}
                                                transition={{ duration: 0.16 }}
                                                className="ls-keep-dark ls-keep-white pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-full mb-2 whitespace-nowrap bg-[#161616]/95 border border-white/25 px-3 py-1.5 text-left shadow-xl"
                                             >
                                                <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-[#D71920]">
                                                   {spot.zone}
                                                </p>
                                                <p className="text-xs font-medium text-white">{spot.title}</p>
                                             </Motion.div>
                                          )}
                                       </AnimatePresence>
                                    </div>
                                 );
                              })}
                           </div>
                        ))}
                     </div>

                     {/* Hotspot Collections Drawer Preview */}
                     <AnimatePresence>
                        {selectedHotspot && (
                           <Motion.aside
                              data-on-photo="true"
                              initial={{ opacity: 0, x: 24 }}
                              animate={{ opacity: 1, x: 0 }}
                              exit={{ opacity: 0, x: 24 }}
                              transition={{ duration: 0.25, ease: 'easeOut' }}
                              aria-label={`${selectedHotspot.title} preview`}
                              className="ls-keep-dark ls-keep-white absolute top-20 right-3 sm:right-6 z-30 w-[calc(100%-1.5rem)] sm:w-80 bg-[#141414]/95 backdrop-blur-md border border-white/20 shadow-2xl overflow-hidden text-white"
                           >
                              <div className="px-4 py-3 border-b border-white/15 flex items-start justify-between gap-2 bg-[#1B1B1B]">
                                 <div>
                                    <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#E53935]">
                                       {selectedHotspot.zone}
                                    </p>
                                    <h4 className="text-sm font-semibold text-white mt-0.5">
                                       {selectedHotspot.title}
                                    </h4>
                                 </div>
                                 <button
                                    type="button"
                                    onClick={() => setSelectedHotspot(null)}
                                    aria-label="Close hotspot preview"
                                    className="w-7 h-7 border border-white/20 flex items-center justify-center text-white/75 hover:text-white"
                                 >
                                    <X size={14} />
                                 </button>
                              </div>

                              <p className="px-4 py-3 text-xs text-white/75 border-b border-white/10 leading-relaxed">
                                 {selectedHotspot.desc}
                              </p>

                              <div className="divide-y divide-white/10 max-h-60 overflow-y-auto">
                                 {hotspotProducts.map((item) => {
                                    const fallback = getProductFallbackImage(item);
                                    const img = item.images?.[0] || fallback;
                                    const isRealProduct = item._id && !item._id.startsWith('spot-');
                                    const justAdded = quickAddedSpotId === item._id;
                                    return (
                                       <div key={item._id} className="p-3 flex items-center gap-3">
                                          <img
                                             src={img}
                                             alt={item.name}
                                             onError={(e) => { e.currentTarget.src = fallback; }}
                                             className="w-12 h-16 object-cover object-top bg-[#141414] border border-white/15 shrink-0"
                                          />
                                          <div className="flex-1 min-w-0">
                                             <p className="text-xs font-medium text-white truncate">{item.name}</p>
                                             {isRealProduct && (
                                                <div className="flex items-center gap-2 mt-2">
                                                   <button
                                                      type="button"
                                                      onClick={() => {
                                                         addToCart(item, 1, item.sizes?.[0] || 'M', item.colors?.[0] || 'Obsidian', { openDrawer: true });
                                                         setQuickAddedSpotId(item._id);
                                                         setTimeout(() => setQuickAddedSpotId((c) => (c === item._id ? '' : c)), 1600);
                                                      }}
                                                      className={cn(
                                                         "px-2.5 py-1 border text-[10px] font-semibold uppercase tracking-wider inline-flex items-center gap-1 transition-colors",
                                                         justAdded
                                                            ? "bg-[#E53935] border-[#E53935] text-white"
                                                            : isWhiteMode
                                                               ? "bg-white text-[#141414] border-white hover:bg-[#E53935] hover:text-white hover:border-[#E53935]"
                                                               : "bg-white text-[#4E0002] border-white hover:bg-[#E53935] hover:text-white hover:border-[#E53935]"
                                                      )}
                                                   >
                                                      {justAdded ? <><Check size={11} /> Added</> : <><ShoppingBag size={11} /> Quick Add</>}
                                                   </button>
                                                   <Link
                                                      to={`/products/${item._id}`}
                                                      className="text-[10px] font-medium uppercase tracking-wider text-white/75 hover:text-white inline-flex items-center gap-0.5"
                                                   >
                                                      View <ArrowUpRight size={11} />
                                                   </Link>
                                                </div>
                                             )}
                                          </div>
                                       </div>
                                    );
                                 })}
                              </div>
                           </Motion.aside>
                        )}
                     </AnimatePresence>
                  </Motion.div>
               )}

               {/* 5. VISIT US */}
               {activeStage === 'visit' && (
                  <Motion.div
                     key="visit-us"
                     initial={{ opacity: 0, y: 12 }}
                     animate={{ opacity: 1, y: 0 }}
                     exit={{ opacity: 0 }}
                     transition={{ duration: 0.35, ease: 'easeOut' }}
                     className="relative w-full min-h-[60dvh] md:min-h-[82dvh] bg-[#181818] grid grid-cols-1 lg:grid-cols-12"
                  >
                     <div className="lg:col-span-7 relative min-h-[250px] sm:min-h-[320px] border-b lg:border-b-0 lg:border-r border-white/12 overflow-hidden bg-[#141414]">
                        {showMap ? (
                           <iframe
                              title="Latest Smart Anuradhapura Flagship Map"
                              src="https://www.openstreetmap.org/export/embed.html?bbox=80.3985%2C8.3260%2C80.4205%2C8.3420&layer=mapnik&marker=8.3340%2C80.4095"
                              loading="lazy"
                              className="w-full h-full min-h-[360px] border-0 grayscale contrast-125 invert-[0.9] hue-rotate-180"
                           />
                        ) : (
                           <>
                              <img
                                 src="/images/showroom/floor-1.jpg"
                                 alt="Latest Smart Flagship Store"
                                 className="w-full h-full object-cover brightness-[0.82] contrast-[1.12] saturate-[0.84]"
                              />
                              <div
                                 aria-hidden="true"
                                 className="absolute inset-0 pointer-events-none bg-gradient-to-t from-[#141414]/80 via-transparent to-transparent"
                              />
                           </>
                        )}

                        <button
                           type="button"
                           onClick={() => setShowMap((prev) => !prev)}
                           className={cn(
                              "absolute top-4 left-4 z-10 px-3.5 py-2 border text-[11px] font-semibold uppercase tracking-wider transition-all backdrop-blur-md",
                              isWhiteMode
                                 ? "ls-keep-white bg-white/70 border-white/75 text-[#141414] shadow-[0_6px_20px_rgba(0,0,0,0.1),inset_0_1px_0_rgba(255,255,255,0.85)] hover:bg-white/90"
                                 : "ls-keep-dark ls-keep-white bg-[#4E0002]/92 border-white/30 text-white hover:bg-white hover:text-[#4E0002]"
                           )}
                        >
                           {showMap ? 'Show Showroom Photo' : 'Switch to Live Map'}
                        </button>
                     </div>

                     <div className="lg:col-span-5 p-6 sm:p-10 pb-24 lg:pb-16 flex flex-col justify-between gap-8 bg-[#181818]">
                        <div className="space-y-6">
                           <div>
                              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D71920]">
                                 Visit Us
                              </p>
                              <h3 className="text-xl sm:text-3xl font-semibold text-white tracking-[-0.025em] uppercase mt-1 flex flex-wrap items-baseline gap-2">
                                 <BrandMark /> <span>Flagship</span>
                              </h3>
                           </div>

                           <div className="space-y-5 pt-4 border-t border-white/10">
                              <div className="flex items-start gap-3.5">
                                 <MapPin size={17} className="text-[#D71920] shrink-0 mt-0.5" />
                                 <div>
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-white/45">
                                       Address
                                    </p>
                                    <p className="text-sm font-medium text-white leading-relaxed mt-0.5">
                                       New Bus Stand, Near BOC Bank<br />
                                       Anuradhapura, 50000<br />
                                       Sri Lanka
                                    </p>
                                 </div>
                              </div>

                              <div className="flex items-start gap-3.5">
                                 <Clock size={17} className="text-white/55 shrink-0 mt-0.5" />
                                 <div>
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-white/45">
                                       Opening Hours
                                    </p>
                                    <p className="text-sm font-medium text-white/90 mt-0.5">
                                       Monday – Saturday: 9:00 AM – 7:00 PM
                                    </p>
                                    <p className="text-xs text-white/50 mt-0.5">
                                       Full try-on racks & in-store stylist guidance
                                    </p>
                                 </div>
                              </div>

                              <div className="flex items-start gap-3.5">
                                 <Phone size={17} className="text-white/55 shrink-0 mt-0.5" />
                                 <div>
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-white/45">
                                       Concierge
                                    </p>
                                    <div className="flex flex-col gap-1 text-sm mt-0.5">
                                       <a href="tel:0764800541" className="text-white hover:text-[#D71920] transition-colors">
                                          Store: 076 480 0541
                                       </a>
                                       <a href="tel:0781423168" className="text-white/75 hover:text-white transition-colors">
                                          WhatsApp: 078 142 3168
                                       </a>
                                    </div>
                                 </div>
                              </div>
                           </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                           <a
                              href="https://www.google.com/maps/search/?api=1&query=New+Bus+Stand+Near+BOC+Bank+Anuradhapura+50000+Sri+Lanka"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn-brand w-full"
                           >
                              <Navigation size={14} /> Get Directions
                           </a>
                           <a
                              href="https://wa.me/94781423168"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn-brand-outline w-full"
                           >
                              <MessageCircle size={14} /> WhatsApp
                           </a>
                        </div>
                     </div>
                  </Motion.div>
               )}
            </AnimatePresence>

            {/* Minimal Floating Floor Navigation — White glassmorphism + Red selected text */}
            <nav
               aria-label="Showroom floor navigation"
               className={cn(
                  "absolute bottom-4 left-1/2 -translate-x-1/2 z-30 max-w-[calc(100%-1.5rem)] overflow-x-auto no-scrollbar backdrop-blur-xl border flex items-center divide-x shadow-2xl transition-colors",
                  isWhiteMode
                     ? "ls-keep-white bg-white/72 border-white/65 divide-black/10 shadow-[0_8px_28px_rgba(0,0,0,0.12),inset_0_1px_0_rgba(255,255,255,0.85)]"
                     : "ls-keep-dark ls-keep-white bg-[#3E0002]/90 border-white/25 divide-white/15"
               )}
            >
               {[
                  { id: 'entrance', label: 'Entrance' },
                  ...SHOWROOM_FLOORS.map((f) => ({ id: f.id, label: f.label })),
                  { id: 'visit', label: 'Visit Us' }
               ].map((tab) => {
                  const isActive = activeStage === tab.id;
                  return (
                     <button
                        key={tab.id}
                        type="button"
                        onClick={() => jumpToStage(tab.id)}
                        aria-current={isActive ? 'step' : undefined}
                        className={cn(
                           "relative px-3.5 sm:px-4 h-10 text-[11px] font-medium uppercase tracking-[0.14em] whitespace-nowrap transition-colors",
                           isWhiteMode
                              ? (isActive ? "bg-white/90 text-[#D71920] font-bold" : "text-[#141414]/65 hover:text-[#141414] hover:bg-white/45")
                              : (isActive ? "bg-white/95 text-[#D71920] font-bold" : "text-white/75 hover:text-white hover:bg-white/10")
                        )}
                     >
                        {tab.label}
                        {isActive && (
                           <Motion.span
                              layoutId="floatingShowroomFloorDot"
                              transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                              className="absolute inset-x-0 bottom-0 h-[2px] bg-[#D71920]"
                           />
                        )}
                     </button>
                  );
               })}
            </nav>
         </div>
      </section>
   );
}
