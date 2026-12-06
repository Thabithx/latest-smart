import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
   MapPin,
   Clock,
   Phone,
   Navigation,
   MessageCircle,
   ChevronLeft,
   ChevronRight,
   ArrowUpRight,
   Map as MapIcon,
   Camera
} from 'lucide-react';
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
      subtitle: 'Stone-brick columns housing seasonal polos, structured overshirts, and in-store fit guidance.',
      image: '/images/showroom/floor-3.jpg',
      alt: 'Latest Smart Anuradhapura polo vault with stone-brick columns and center polo racks',
      keywords: ['polo', 'overshirt', 'shirt', 'merino', 'jacket'],
      fallbackItems: [
         { id: 'loft-1', name: 'Curated Palette Polos', category: 'Center Rail', image: '/images/products/polo-charcoal.svg' },
         { id: 'loft-2', name: 'Architectural Overshirts', category: 'Brick Bay', image: '/images/products/shirt-bone.svg' }
      ]
   },
   {
      id: 'floor-2',
      code: '02',
      label: '02 · Atrium',
      title: 'Main Atrium & Lounge',
      subtitle: 'Natural cedar louver walls featuring breathable knitwear, cotton piqué polos, and relaxed silhouettes.',
      image: '/images/showroom/floor-1.jpg',
      alt: 'Latest Smart main atrium featuring timber louver wall, spotlight ceiling, and knitwear aisle',
      keywords: ['polo', 'shirt', 'merino', 'overshirt', 'jacket'],
      fallbackItems: [
         { id: 'atrium-1', name: 'Textured Knitwear', category: 'Timber Louver Wall', image: '/images/products/shirt-bone.svg' },
         { id: 'atrium-2', name: 'Essential Piqué Polos', category: 'Central Island', image: '/images/products/polo-charcoal.svg' }
      ]
   },
   {
      id: 'floor-3',
      code: '03',
      label: '03 · Studio',
      title: 'Tank Studio & Signature Wall',
      subtitle: 'Carved timber backdrop showcasing heavyweight boxy tees, mineral-dyed tanks, and tapered trousers.',
      image: '/images/showroom/floor-2.jpg',
      alt: 'Latest Smart tank studio featuring mineral-dyed tank mannequin and signature wood wall',
      keywords: ['tank', 'tee', 'hoodie', 'chino', 'taper'],
      fallbackItems: [
         { id: 'studio-1', name: 'Mineral-Dyed Tanks & Tees', category: 'Foreground Studio', image: '/images/products/flow-tank-front.svg' },
         { id: 'studio-2', name: 'Tailored Taper Trousers', category: 'Feature Wall', image: '/images/products/chinos-black.svg' }
      ]
   }
];

export function ShowroomSection({ products = [] }) {
   const { isWhiteMode } = useTheme();
   const [floorIndex, setFloorIndex] = useState(0);
   const [showMap, setShowMap] = useState(false);

   const currentFloor = SHOWROOM_FLOORS[floorIndex] || SHOWROOM_FLOORS[0];

   const floorHighlights = useMemo(() => {
      const matched = products.filter((p) =>
         currentFloor.keywords.some(
            (kw) =>
               (p.name || '').toLowerCase().includes(kw) ||
               (p.category?.name || '').toLowerCase().includes(kw)
         )
      );

      if (matched.length > 0) {
         return matched.slice(0, 2).map((p) => ({
            id: p._id,
            to: `/products/${p._id}`,
            name: p.name,
            category: p.category?.name || currentFloor.title,
            image: p.images?.[0] || getProductFallbackImage(p.name, p.colors?.[0])
         }));
      }

      return currentFloor.fallbackItems.map((item) => ({
         id: item.id,
         to: '/products',
         name: item.name,
         category: item.category,
         image: item.image
      }));
   }, [products, currentFloor]);

   const handleSelectFloor = (index) => {
      setFloorIndex(index);
      setShowMap(false);
   };

   const stepFloor = (delta) => {
      setShowMap(false);
      setFloorIndex((prev) => (prev + delta + SHOWROOM_FLOORS.length) % SHOWROOM_FLOORS.length);
   };

   return (
      <section
         id="showroom"
         aria-label="Anuradhapura Physical Showroom"
         className="relative w-full py-12 sm:py-16 lg:py-20 border-t border-white/12"
      >
         <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-6">
            {/* Calm Architectural Header + Inline Floor Selector */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
               <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D71920]">
                     Anuradhapura Flagship
                  </p>
                  <h2 className="text-2xl sm:text-4xl font-semibold tracking-[-0.025em] text-white uppercase mt-1 flex flex-wrap items-baseline gap-2.5">
                     <BrandMark /> <span>Physical Space</span>
                  </h2>
               </div>

               <nav
                  aria-label="Showroom spaces"
                  className={cn(
                     'inline-flex items-center overflow-x-auto no-scrollbar border divide-x max-w-full self-start md:self-auto',
                     isWhiteMode
                        ? 'ls-keep-white bg-white/75 border-black/10 divide-black/10'
                        : 'border-white/15 divide-white/15 bg-[#181818]'
                  )}
               >
                  {SHOWROOM_FLOORS.map((floor, idx) => {
                     const isActive = !showMap && floorIndex === idx;
                     return (
                        <button
                           key={floor.id}
                           type="button"
                           onClick={() => handleSelectFloor(idx)}
                           aria-pressed={isActive}
                           className={cn(
                              'relative px-3.5 sm:px-4 h-10 text-[11px] uppercase tracking-[0.14em] whitespace-nowrap transition-colors',
                              isActive
                                 ? 'text-[#D71920] font-bold bg-white/95'
                                 : isWhiteMode
                                    ? 'text-[#141414]/65 hover:text-[#141414] font-medium'
                                    : 'text-white/75 hover:text-white font-medium'
                           )}
                        >
                           {floor.label}
                           {isActive && (
                              <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#D71920]" />
                           )}
                        </button>
                     );
                  })}

                  <button
                     type="button"
                     onClick={() => setShowMap((prev) => !prev)}
                     aria-pressed={showMap}
                     className={cn(
                        'relative px-3.5 sm:px-4 h-10 text-[11px] uppercase tracking-[0.14em] whitespace-nowrap inline-flex items-center gap-1.5 transition-colors',
                        showMap
                           ? 'text-[#D71920] font-bold bg-white/95'
                           : isWhiteMode
                              ? 'text-[#141414]/65 hover:text-[#141414] font-medium'
                              : 'text-white/75 hover:text-white font-medium'
                     )}
                  >
                     <MapIcon size={13} />
                     <span>Map</span>
                     {showMap && (
                        <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#D71920]" />
                     )}
                  </button>
               </nav>
            </div>

            {/* Balanced Two-Column Showcase Card */}
            <div className="grid grid-cols-1 lg:grid-cols-12 border border-white/12 bg-[#161616] overflow-hidden">
               {/* Left: Clean Visual Stage */}
               <div className="lg:col-span-7 relative aspect-[16/11] sm:aspect-[16/10] lg:aspect-auto lg:min-h-[470px] bg-[#141414] border-b lg:border-b-0 lg:border-r border-white/12 overflow-hidden">
                  {showMap ? (
                     <>
                        <iframe
                           title="Latest Smart Anuradhapura Flagship Map"
                           src="https://www.openstreetmap.org/export/embed.html?bbox=80.3985%2C8.3260%2C80.4205%2C8.3420&layer=mapnik&marker=8.3340%2C80.4095"
                           loading="lazy"
                           className="w-full h-full min-h-[300px] border-0 grayscale contrast-125 invert-[0.9] hue-rotate-180"
                        />
                        <button
                           type="button"
                           data-on-photo="true"
                           onClick={() => setShowMap(false)}
                           className="ls-keep-dark ls-keep-white absolute top-3.5 left-3.5 z-10 px-3 py-1.5 bg-[#141414]/88 text-white border border-white/25 text-[11px] font-semibold uppercase tracking-[0.12em] inline-flex items-center gap-1.5 hover:bg-[#E53935] hover:border-[#E53935] transition-colors"
                        >
                           <Camera size={13} /> Show Photo
                        </button>
                     </>
                  ) : (
                     <>
                        <img
                           src={currentFloor.image}
                           alt={currentFloor.alt}
                           loading="lazy"
                           className="w-full h-full object-cover"
                        />
                        <div
                           aria-hidden="true"
                           className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/15"
                        />

                        {/* Clean Caption & Quiet Floor Arrows */}
                        <div
                           data-on-photo="true"
                           className="ls-keep-dark ls-keep-white absolute inset-x-0 bottom-0 p-4 sm:p-6 flex items-end justify-between gap-4"
                        >
                           <div className="min-w-0">
                              <span className="inline-block text-[10px] font-bold uppercase tracking-[0.2em] text-white/75">
                                 Space {currentFloor.code} / 03
                              </span>
                              <p className="text-base sm:text-xl font-semibold text-white tracking-[-0.015em] truncate mt-0.5">
                                 {currentFloor.title}
                              </p>
                           </div>

                           <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                 type="button"
                                 onClick={() => stepFloor(-1)}
                                 aria-label="Previous showroom floor"
                                 className="w-9 h-9 border border-white/30 bg-black/50 text-white inline-flex items-center justify-center hover:bg-white hover:text-[#141414] transition-colors"
                              >
                                 <ChevronLeft size={16} />
                              </button>
                              <button
                                 type="button"
                                 onClick={() => stepFloor(1)}
                                 aria-label="Next showroom floor"
                                 className="w-9 h-9 border border-white/30 bg-black/50 text-white inline-flex items-center justify-center hover:bg-white hover:text-[#141414] transition-colors"
                              >
                                 <ChevronRight size={16} />
                              </button>
                           </div>
                        </div>
                     </>
                  )}
               </div>

               {/* Right: Calm Structured Info & Curated Floor Pieces */}
               <div className="lg:col-span-5 p-5 sm:p-7 lg:p-8 flex flex-col justify-between gap-6 bg-[#181818]">
                  <div className="space-y-6">
                     {/* Floor Overview */}
                     <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                           <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D71920]">
                              {showMap ? 'Location Pin' : `Inside ${currentFloor.label}`}
                           </span>
                           {!showMap && (
                              <button
                                 type="button"
                                 onClick={() => setShowMap(true)}
                                 className="text-[11px] font-medium uppercase tracking-wider text-white/60 hover:text-white inline-flex items-center gap-1 transition-colors"
                              >
                                 <MapPin size={12} /> View Map
                              </button>
                           )}
                        </div>
                        <p className="text-sm text-white/75 leading-relaxed">
                           {currentFloor.subtitle}
                        </p>
                     </div>

                     {/* Curated Pieces in this Floor */}
                     <div className="space-y-2.5">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/50">
                           On This Floor
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
                           {floorHighlights.map((item) => (
                              <Link
                                 key={item.id}
                                 to={item.to}
                                 className="group flex items-center gap-3 p-2 border border-white/10 bg-[#141414] hover:border-white/30 transition-colors"
                              >
                                 <div className="w-11 h-11 shrink-0 bg-[#1C1C1C] overflow-hidden">
                                    <img
                                       src={item.image}
                                       alt={item.name}
                                       loading="lazy"
                                       className="w-full h-full object-cover object-top"
                                    />
                                 </div>
                                 <div className="min-w-0 flex-1">
                                    <p className="text-xs font-semibold text-white truncate">
                                       {item.name}
                                    </p>
                                    <p className="text-[11px] text-white/55 truncate">
                                       {item.category}
                                    </p>
                                 </div>
                                 <ArrowUpRight
                                    size={14}
                                    className="text-white/40 group-hover:text-[#D71920] shrink-0 mr-1 transition-colors"
                                 />
                              </Link>
                           ))}
                        </div>
                     </div>

                     {/* Store Address, Hours & Concierge */}
                     <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-white/10">
                        <div className="flex items-start gap-2.5">
                           <MapPin size={15} className="text-[#D71920] shrink-0 mt-0.5" />
                           <div>
                              <p className="text-[10px] font-semibold uppercase tracking-wider text-white/45">
                                 Address
                              </p>
                              <p className="text-xs font-medium text-white leading-relaxed mt-0.5">
                                 New Bus Stand, Near BOC Bank<br />
                                 Anuradhapura, 50000
                              </p>
                           </div>
                        </div>

                        <div className="space-y-3">
                           <div className="flex items-start gap-2.5">
                              <Clock size={15} className="text-white/55 shrink-0 mt-0.5" />
                              <div>
                                 <p className="text-[10px] font-semibold uppercase tracking-wider text-white/45">
                                    Hours
                                 </p>
                                 <p className="text-xs font-medium text-white/90 mt-0.5">
                                    Mon – Sat · 9 AM – 7 PM
                                 </p>
                              </div>
                           </div>

                           <div className="flex items-start gap-2.5">
                              <Phone size={15} className="text-white/55 shrink-0 mt-0.5" />
                              <div className="text-xs space-y-0.5">
                                 <a
                                    href="tel:0764800541"
                                    className="block font-medium text-white hover:text-[#D71920] transition-colors"
                                 >
                                    Store: 076 480 0541
                                 </a>
                                 <a
                                    href="tel:0781423168"
                                    className="block text-white/65 hover:text-white transition-colors"
                                 >
                                    WhatsApp: 078 142 3168
                                 </a>
                              </div>
                           </div>
                        </div>
                     </div>
                  </div>

                  {/* Direct Visit CTAs */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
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
            </div>
         </div>
      </section>
   );
}
