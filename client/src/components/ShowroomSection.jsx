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
import { toOptimizedImageSrc } from '../utils/imageOptimizer';
import { cn } from '../utils/cn';

const SHOWROOM_FLOORS = [
   {
      id: 'floor-1',
      code: '01',
      label: '01 · First Floor',
      title: 'First Floor — Streetwear, Denim & Essentials',
      subtitle: 'Casual essentials, denim racks, outerwear, footwear, and everyday accessories.',
      image: '/images/showroom/floor-1.webp',
      alt: 'Latest Smart Anuradhapura First Floor showroom featuring casual apparel, denim, and accessories',
      sections: [
         'Denims',
         'Denim Shorts',
         'T-Shirts',
         'Tanks',
         'Jerseys',
         'Jackets',
         'Hoodies',
         'Shoes & Slides',
         'Caps',
         'Socks',
         'Belts',
         'Perfumes'
      ],
      keywords: ['denim', 'jean', 'tee', 'tank', 'jersey', 'jacket', 'hoodie', 'shoe', 'boot', 'slide', 'cap', 'sock', 'belt', 'perfume']
   },
   {
      id: 'floor-2',
      code: '02',
      label: '02 · Second Floor',
      title: 'Second Floor — Formal, Tailored & Smart Casual',
      subtitle: 'Structured menswear tailored for work, occasions, and refined everyday dressing.',
      image: '/images/showroom/floor-2.webp',
      alt: 'Latest Smart Anuradhapura Second Floor featuring formal shirts, trousers, casual shirts, and ties',
      sections: [
         'Formal Shirts',
         'Trousers',
         'T-Shirts',
         'Casual Shirts',
         'Ties'
      ],
      keywords: ['formal', 'shirt', 'trouser', 'chino', 't-shirt', 'tee', 'tie', 'polo']
   }
];

export function ShowroomSection({ products = [] }) {
   const { isWhiteMode } = useTheme();
   const [floorIndex, setFloorIndex] = useState(0);
   const [showMap, setShowMap] = useState(false);

   const currentFloor = SHOWROOM_FLOORS[floorIndex] || SHOWROOM_FLOORS[0];

   const floorHighlight = useMemo(() => {
      const matched = products.find((p) =>
         currentFloor.keywords.some(
            (kw) =>
               (p.name || '').toLowerCase().includes(kw) ||
               (p.productType || '').toLowerCase().includes(kw) ||
               (p.category?.name || '').toLowerCase().includes(kw)
         )
      );
      if (!matched) return null;
      return {
         id: matched._id,
         to: `/products/${matched._id}`,
         name: matched.name,
         category: matched.productType || matched.category?.name || currentFloor.label,
         image: toOptimizedImageSrc(matched.images?.[0] || getProductFallbackImage(matched))
      };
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
                     Anuradhapura Flagship · 2 Floors
                  </p>
                  <h2 className="text-2xl sm:text-4xl font-semibold tracking-[-0.025em] text-white uppercase mt-1 flex flex-wrap items-baseline gap-2.5">
                     <BrandMark /> <span>Physical Space</span>
                  </h2>
               </div>

               <nav
                  aria-label="Showroom floors"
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
               <div className="lg:col-span-7 relative aspect-[16/11] sm:aspect-[16/10] lg:aspect-auto lg:min-h-[480px] bg-[#141414] border-b lg:border-b-0 lg:border-r border-white/12 overflow-hidden">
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
                           width="1000"
                           height="750"
                           loading="lazy"
                           decoding="async"
                           className="w-full h-full object-cover"
                        />
                        <div
                           aria-hidden="true"
                           className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/15"
                        />

                        {/* Clean Caption & Floor Switch Arrows */}
                        <div
                           data-on-photo="true"
                           className="ls-keep-dark ls-keep-white absolute inset-x-0 bottom-0 p-4 sm:p-6 flex items-end justify-between gap-4"
                        >
                           <div className="min-w-0">
                              <span className="inline-block text-[10px] font-bold uppercase tracking-[0.2em] text-white/75">
                                 Floor {currentFloor.code} / 02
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

               {/* Right: Calm Structured Info & Floor Directory */}
               <div className="lg:col-span-5 p-5 sm:p-7 lg:p-8 flex flex-col justify-between gap-6 bg-[#181818]">
                  <div className="space-y-5">
                     {/* Active Floor Overview */}
                     <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                           <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D71920]">
                              {showMap ? 'Location Pin' : `Floor ${currentFloor.code} Directory`}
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

                     {/* Available Items on Selected Floor */}
                     <div className="space-y-2.5">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/50">
                           Available on {currentFloor.label.replace(/^0\d · /, '')}
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                           {currentFloor.sections.map((itemName) => (
                              <Link
                                 key={itemName}
                                 to={`/products?category=${encodeURIComponent(itemName.toLowerCase())}`}
                                 className="px-2.5 py-1 text-[11px] font-medium border border-white/12 bg-[#141414] text-white/85 hover:border-[#D71920] hover:text-white transition-colors"
                              >
                                 {itemName}
                              </Link>
                           ))}
                        </div>
                     </div>

                     {/* Concise Summary of Both Floors in Info Section */}
                     <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-white/10 text-[11px]">
                        <button
                           type="button"
                           onClick={() => handleSelectFloor(0)}
                           className={cn(
                              'text-left p-2.5 border transition-colors',
                              floorIndex === 0 && !showMap
                                 ? 'border-[#D71920]/60 bg-[#141414]'
                                 : 'border-white/10 bg-[#141414]/60 hover:border-white/25'
                           )}
                        >
                           <p className="font-bold uppercase tracking-wider text-[#D71920]">1st Floor</p>
                           <p className="text-white/70 mt-1 leading-relaxed">
                              Denims, Denim Shorts, T-Shirts, Tanks, Jerseys, Jackets, Hoodies, Shoes &amp; Slides, Caps, Socks, Belts, Perfumes
                           </p>
                        </button>
                        <button
                           type="button"
                           onClick={() => handleSelectFloor(1)}
                           className={cn(
                              'text-left p-2.5 border transition-colors',
                              floorIndex === 1 && !showMap
                                 ? 'border-[#D71920]/60 bg-[#141414]'
                                 : 'border-white/10 bg-[#141414]/60 hover:border-white/25'
                           )}
                        >
                           <p className="font-bold uppercase tracking-wider text-[#D71920]">2nd Floor</p>
                           <p className="text-white/70 mt-1 leading-relaxed">
                              Formal Shirts, Trousers, T-Shirts, Casual Shirts, Ties
                           </p>
                        </button>
                     </div>

                     {floorHighlight && (
                        <Link
                           to={floorHighlight.to}
                           className="group flex items-center gap-3 p-2 border border-white/10 bg-[#141414] hover:border-white/30 transition-colors"
                        >
                           <div className="w-11 h-11 shrink-0 bg-[#1C1C1C] overflow-hidden">
                              <img
                                 src={floorHighlight.image}
                                 alt={floorHighlight.name}
                                 width="44"
                                 height="44"
                                 loading="lazy"
                                 decoding="async"
                                 className="w-full h-full object-cover object-top"
                              />
                           </div>
                           <div className="min-w-0 flex-1">
                              <p className="text-[10px] font-semibold uppercase tracking-wider text-white/45">
                                 Featured Piece
                              </p>
                              <p className="text-xs font-semibold text-white truncate">
                                 {floorHighlight.name}
                              </p>
                           </div>
                           <ArrowUpRight
                              size={14}
                              className="text-white/40 group-hover:text-[#D71920] shrink-0 mr-1 transition-colors"
                           />
                        </Link>
                     )}

                     {/* Store Address, Hours & Concierge */}
                     <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-white/10">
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
                                    href="tel:0720902629"
                                    className="block font-medium text-white hover:text-[#D71920] transition-colors"
                                 >
                                    Phone: 072 090 2629
                                 </a>
                                 <a
                                    href="https://wa.me/94720902629"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="block text-white/65 hover:text-white transition-colors"
                                 >
                                    WhatsApp: 072 090 2629
                                 </a>
                              </div>
                           </div>
                        </div>
                     </div>
                  </div>

                  {/* Direct Visit CTAs */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                     <a
                        href="https://www.google.com/maps/search/?api=1&query=New+Bus+Stand+Near+BOC+Bank+Anuradhapura+50000+Sri+Lanka"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-brand w-full"
                     >
                        <Navigation size={14} /> Get Directions
                     </a>
                     <a
                        href="https://wa.me/94720902629"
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
