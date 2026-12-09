import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import {
   motion as Motion,
   AnimatePresence,
   useMotionValue,
   useSpring,
   useTransform,
   useAnimationFrame,
   useReducedMotion
} from 'framer-motion';
import { cn } from '../../utils/cn';

/**
 * Curated 7-piece editorial composition centered cleanly in the middle corridor
 * between translucent "MAKE IT" and "YOURS." typography.
 * Alternating CW/CCW rotations and staggered floating timings create depth without wobble.
 */
const HERO_GARMENT_SLOTS = [
   {
      key: 'shirts',
      name: 'Tailored Pinstripe Shirt',
      categoryLabel: 'SHIRTS',
      categorySlug: 'shirts',
      keywords: ['pinstripe', 'shirt', 'poplin', 'formal'],
      image: '/images/hero/pinstripe-shirt.webp',
      imgW: 552,
      imgH: 690,
      baseRotate: -10.5,
      entranceTwist: -8,
      z: 18,
      leftPct: '0.5%',
      topPct: '26%',
      mobileLeftPct: '1%',
      mobileTopPct: '18%',
      widthClass: 'w-[26%] sm:w-[19%] lg:w-[17.5%]',
      parallaxX: 10,
      parallaxY: 7,
      cursorRot: -1.4,
      pushX: -10,
      pushY: 3,
      floatSpeed: 0.56,
      floatAmpY: 3.6,
      floatAmpRot: 0.35,
      floatPhaseOffset: 0.0,
      badgeAlign: 'left-in'
   },
   {
      key: 'polos',
      name: 'Crimson Collar Knit Polo',
      categoryLabel: 'POLOS',
      categorySlug: 'polos',
      keywords: ['polo', 'stripe', 'monaco', 'knit'],
      image: '/images/hero/striped-polo.webp',
      imgW: 733,
      imgH: 900,
      baseRotate: 7.5,
      entranceTwist: 7,
      z: 24,
      leftPct: '14%',
      topPct: '30%',
      mobileLeftPct: '24%',
      mobileTopPct: '16%',
      widthClass: 'w-[27%] sm:w-[20%] lg:w-[18.5%]',
      parallaxX: 13,
      parallaxY: 9,
      cursorRot: 1.5,
      pushX: -6,
      pushY: -4,
      floatSpeed: 0.48,
      floatAmpY: 4.0,
      floatAmpRot: 0.32,
      floatPhaseOffset: 1.3,
      badgeAlign: 'center'
   },
   {
      key: 'denims',
      name: 'Panelled Wide Denims',
      categoryLabel: 'DENIMS',
      categorySlug: 'denims',
      keywords: ['denim', 'jean', 'baggy'],
      image: '/images/hero/wide-denims.webp',
      imgW: 357,
      imgH: 663,
      baseRotate: -9,
      entranceTwist: -7,
      z: 21,
      leftPct: '28.5%',
      topPct: '23%',
      mobileLeftPct: '77%',
      mobileTopPct: '15%',
      widthClass: 'w-[19%] sm:w-[13.5%] lg:w-[12.8%]',
      parallaxX: 15,
      parallaxY: 11,
      cursorRot: -1.6,
      pushX: -4,
      pushY: 5,
      floatSpeed: 0.52,
      floatAmpY: 4.2,
      floatAmpRot: 0.38,
      floatPhaseOffset: 2.5,
      badgeAlign: 'mobile-right-in'
   },
   {
      key: 'jackets',
      name: 'Monochrome Varsity Bomber',
      categoryLabel: 'JACKETS',
      categorySlug: 'jackets',
      keywords: ['varsity', 'bomber', 'dodgers', 'jacket'],
      image: '/images/hero/varsity-jacket.webp',
      imgW: 621,
      imgH: 684,
      baseRotate: 5,
      entranceTwist: 6,
      z: 32,
      leftPct: '38%',
      topPct: '25%',
      mobileLeftPct: '47%',
      mobileTopPct: '16%',
      widthClass: 'w-[30%] sm:w-[22.5%] lg:w-[21.5%]',
      parallaxX: 18,
      parallaxY: 12,
      cursorRot: 1.7,
      pushX: 0,
      pushY: -5,
      floatSpeed: 0.45,
      floatAmpY: 4.4,
      floatAmpRot: 0.3,
      floatPhaseOffset: 3.7,
      badgeAlign: 'center'
   },
   {
      key: 't-shirts',
      name: 'Heavyweight Boxy Graphic Tee',
      categoryLabel: 'T-SHIRTS',
      categorySlug: 't-shirts',
      keywords: ['tee', 't-shirt', 'tshirt', 'johnwin', 'contrast'],
      image: '/images/hero/johnwin-tee.webp',
      imgW: 743,
      imgH: 663,
      baseRotate: -7.5,
      entranceTwist: -7,
      z: 27,
      leftPct: '55%',
      topPct: '32%',
      mobileLeftPct: '9%',
      mobileTopPct: '47%',
      widthClass: 'w-[29%] sm:w-[21%] lg:w-[20%]',
      parallaxX: 14,
      parallaxY: 10,
      cursorRot: -1.5,
      pushX: 5,
      pushY: 4,
      floatSpeed: 0.61,
      floatAmpY: 3.8,
      floatAmpRot: 0.36,
      floatPhaseOffset: 4.8,
      badgeAlign: 'center'
   },
   {
      key: 'outerwear',
      name: 'Contrast Hooded Shell Jacket',
      categoryLabel: 'OUTERWEAR',
      categorySlug: 'hoodies',
      keywords: ['hoodie', 'hooded', 'shell', 'outerwear'],
      image: '/images/hero/hooded-jacket.webp',
      imgW: 900,
      imgH: 685,
      baseRotate: 8,
      entranceTwist: 7,
      z: 23,
      leftPct: '69%',
      topPct: '27%',
      mobileLeftPct: '39%',
      mobileTopPct: '46%',
      widthClass: 'w-[32%] sm:w-[23%] lg:w-[22%]',
      parallaxX: 12,
      parallaxY: 9,
      cursorRot: 1.6,
      pushX: 8,
      pushY: -4,
      floatSpeed: 0.50,
      floatAmpY: 4.1,
      floatAmpRot: 0.34,
      floatPhaseOffset: 5.9,
      badgeAlign: 'center'
   },
   {
      key: 'trousers',
      name: 'Relaxed Drawstring Chinos',
      categoryLabel: 'TROUSERS',
      categorySlug: 'trousers',
      keywords: ['trouser', 'chino', 'pant', 'short'],
      image: '/images/hero/white-trousers.webp',
      imgW: 356,
      imgH: 682,
      baseRotate: -9.5,
      entranceTwist: -8,
      z: 19,
      leftPct: '85.5%',
      topPct: '23%',
      mobileLeftPct: '74%',
      mobileTopPct: '43%',
      widthClass: 'w-[19%] sm:w-[13.5%] lg:w-[12.8%]',
      parallaxX: 9,
      parallaxY: 7,
      cursorRot: -1.4,
      pushX: 10,
      pushY: 3,
      floatSpeed: 0.58,
      floatAmpY: 3.7,
      floatAmpRot: 0.35,
      floatPhaseOffset: 2.1,
      badgeAlign: 'right-in'
   }
];

function resolveSlotHref(slot, products) {
   const validProducts = Array.isArray(products) ? products.filter((p) => p && p._id) : [];

   // Prefer exact garment name/category match from real catalog
   for (const p of validProducts) {
      const catNames = [
         p.category?.name,
         p.category?.slug,
         ...(Array.isArray(p.categories) ? p.categories.map((c) => `${c?.name || ''} ${c?.slug || ''}`) : []),
         p.productType,
         p.name
      ]
         .filter(Boolean)
         .join(' ')
         .toLowerCase();

      if (slot.keywords.some((kw) => catNames.includes(kw))) {
         return `/products/${p._id}`;
      }
   }

   // Next check if any catalog item shares the target category slug
   const hasCategoryMatch = validProducts.some((p) => {
      const slugs = [
         p.category?.slug,
         ...(Array.isArray(p.categories) ? p.categories.map((c) => c?.slug) : [])
      ].filter(Boolean);
      return slugs.some((s) => s.toLowerCase().includes(slot.categorySlug.replace(/s$/, '')));
   });

   return hasCategoryMatch ? `/products?category=${slot.categorySlug}` : '/products';
}

function CategoryPointerLabel({ label, badgeAlign }) {
   const alignClasses = {
      'left-in': 'left-4 sm:left-2 translate-x-0 items-start',
      'right-in': 'right-2 sm:right-0 translate-x-0 items-end',
      'mobile-right-in': 'right-2 sm:right-auto sm:left-1/2 sm:-translate-x-1/2 items-end sm:items-center',
      center: 'left-1/2 -translate-x-1/2 items-center'
   };

   return (
      <Motion.div
         initial={{ opacity: 0, y: 6, scale: 0.96 }}
         animate={{ opacity: 1, y: 0, scale: 1 }}
         exit={{ opacity: 0, y: 4, scale: 0.97 }}
         transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
         className={cn(
            'pointer-events-none absolute -top-9 sm:-top-10 z-50 flex flex-col whitespace-nowrap',
            alignClasses[badgeAlign] || alignClasses.center
         )}
      >
         <span className="ls-hero-pill inline-flex items-center gap-1.5 px-2.5 py-1 border text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.16em] shadow-[0_8px_20px_rgba(0,0,0,0.08)]">
            <span className="ls-hero-dot w-1.5 h-1.5 shrink-0" aria-hidden="true" />
            <span>{label}</span>
         </span>

         <svg
            aria-hidden="true"
            viewBox="0 0 12 16"
            className="w-3 h-4 shrink-0"
            fill="none"
         >
            <line x1="6" y1="0" x2="6" y2="12" stroke="#141414" strokeOpacity="0.45" strokeWidth="1" />
            <circle cx="6" cy="13" r="2" fill="#E5232A" />
         </svg>
      </Motion.div>
   );
}

function HeroFloatingGarment({
   item,
   index,
   smoothMouseX,
   smoothMouseY,
   activeId,
   clickedId,
   isMobileViewport,
   reducedMotion,
   onHoverStart,
   onHoverEnd,
   onActivate
}) {
   const btnRef = useRef(null);

   const isActive = activeId === item.key;
   const isClicked = clickedId === item.key;
   const anotherIsFocused = Boolean(activeId && activeId !== item.key);

   const floatY = useMotionValue(0);
   const floatRot = useMotionValue(0);
   const tiltX = useMotionValue(0);
   const tiltY = useMotionValue(0);

   // Viscous damped springs create fluid liquid response with zero harsh wobble
   const smoothTiltX = useSpring(tiltX, { stiffness: 115, damping: 22, mass: 0.85 });
   const smoothTiltY = useSpring(tiltY, { stiffness: 115, damping: 22, mass: 0.85 });

   const settleDelayMs = (0.85 + index * 0.08) * 1000;

   useAnimationFrame((time) => {
      if (reducedMotion || isActive || isClicked) {
         floatY.set(0);
         floatRot.set(0);
         return;
      }

      if (time < settleDelayMs) return;
      const sec = (time - settleDelayMs) / 1000;
      const ramp = Math.min(1, sec / 1.2);
      floatY.set(ramp * Math.sin(sec * item.floatSpeed + item.floatPhaseOffset) * item.floatAmpY);
      floatRot.set(ramp * Math.sin(sec * (item.floatSpeed * 0.78) + item.floatPhaseOffset) * item.floatAmpRot);
   });

   const parallaxX = useTransform(smoothMouseX, (vx) => {
      const base = reducedMotion ? 0 : vx * item.parallaxX;
      return anotherIsFocused ? base + item.pushX : base;
   });
   const parallaxY = useTransform([smoothMouseY, floatY], ([vy, fy]) => {
      const base = (reducedMotion ? 0 : vy * item.parallaxY) + fy;
      return anotherIsFocused ? base + item.pushY : base;
   });
   const dynamicRotate = useTransform([smoothMouseX, floatRot], ([vx, fRot]) => {
      if (reducedMotion) return 0;
      return vx * item.cursorRot + fRot;
   });

   const handleCardPointerMove = (e) => {
      if (reducedMotion || e.pointerType !== 'mouse' || !btnRef.current) return;
      const rect = btnRef.current.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      tiltY.set(nx * 6);
      tiltX.set(-ny * 5);
   };

   const handleCardPointerEnter = (e) => {
      if (e.pointerType !== 'mouse') return;
      onHoverStart(item.key);
   };

   const handleCardPointerLeave = (e) => {
      if (e.pointerType !== 'mouse') return;
      tiltX.set(0);
      tiltY.set(0);
      onHoverEnd(item.key);
   };

   const zOrder = isClicked ? 60 : isActive ? 50 : item.z;

   return (
      <Motion.div
         style={{
            left: isMobileViewport ? item.mobileLeftPct : item.leftPct,
            top: isMobileViewport ? item.mobileTopPct : item.topPct,
            zIndex: zOrder
         }}
         initial={
            reducedMotion
               ? { opacity: 1, scale: 1, y: 0, rotate: item.baseRotate }
               : { opacity: 0, scale: 0.78, y: 24, rotate: item.baseRotate + item.entranceTwist }
         }
         animate={{
            // Always opaque so translucent background text never bleeds harshly through foreground cutouts
            opacity: 1,
            scale: isClicked ? 1.09 : isActive ? 1.06 : anotherIsFocused ? 0.965 : 1,
            y: isActive ? -8 : 0,
            rotate: item.baseRotate
         }}
         transition={{
            opacity: { duration: 0.35, ease: [0.22, 1, 0.36, 1] },
            scale: { type: 'spring', stiffness: 145, damping: 24, mass: 0.9 },
            y: {
               delay: isActive ? 0 : 0.22 + index * 0.08,
               type: 'spring',
               stiffness: 120,
               damping: 22,
               mass: 0.95
            },
            rotate: { delay: 0.22 + index * 0.08, type: 'spring', stiffness: 105, damping: 21, mass: 0.95 }
         }}
         className={cn('absolute will-change-transform origin-center', item.widthClass)}
      >
         <Motion.div
            style={{
               x: parallaxX,
               y: parallaxY,
               rotate: dynamicRotate,
               transformPerspective: 1200
            }}
            className="relative w-full"
         >
            <Motion.div
               style={{
                  rotateX: smoothTiltX,
                  rotateY: smoothTiltY,
                  transformStyle: 'preserve-3d'
               }}
               className="relative w-full"
            >
               <button
                  ref={btnRef}
                  type="button"
                  onPointerEnter={handleCardPointerEnter}
                  onPointerMove={handleCardPointerMove}
                  onPointerLeave={handleCardPointerLeave}
                  onFocus={() => onHoverStart(item.key)}
                  onBlur={() => onHoverEnd(item.key)}
                  onClick={(e) => onActivate(e, item)}
                  aria-label={`${item.name} — ${item.categoryLabel}. Browse collection`}
                  aria-pressed={isActive}
                  className="group relative block w-full bg-transparent border-0 p-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E5232A]"
               >
                  <img
                     src={item.image}
                     alt={`${item.name} (${item.categoryLabel})`}
                     width={item.imgW}
                     height={item.imgH}
                     draggable={false}
                     loading="eager"
                     fetchPriority="high"
                     decoding="async"
                     style={{
                        filter: isActive || isClicked
                           ? 'drop-shadow(0 26px 38px rgba(0, 0, 0, 0.24))'
                           : anotherIsFocused
                              ? 'drop-shadow(0 10px 14px rgba(0, 0, 0, 0.10))'
                              : 'drop-shadow(0 15px 22px rgba(0, 0, 0, 0.14))'
                     }}
                     className="w-full h-auto object-contain select-none pointer-events-none transition-[filter] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  />
               </button>

               <AnimatePresence>
                  {isActive && (
                     <CategoryPointerLabel
                        label={item.categoryLabel}
                        badgeAlign={item.badgeAlign}
                     />
                  )}
               </AnimatePresence>
            </Motion.div>
         </Motion.div>
      </Motion.div>
   );
}

export function HeroEditorialShowcase({ products = [] }) {
   const navigate = useNavigate();
   const reducedMotion = useReducedMotion();
   const sectionRef = useRef(null);
   const rafPendingRef = useRef(false);
   const nextCoordsRef = useRef({ x: 0, y: 0 });
   const navTimeoutRef = useRef(0);

   const mouseX = useMotionValue(0);
   const mouseY = useMotionValue(0);
   // Silky liquid-spring pointer damping
   const smoothMouseX = useSpring(mouseX, { stiffness: 52, damping: 20, mass: 0.9 });
   const smoothMouseY = useSpring(mouseY, { stiffness: 52, damping: 20, mass: 0.9 });

   const [activeId, setActiveId] = useState(null);
   const [clickedId, setClickedId] = useState(null);
   const [isMobileViewport, setIsMobileViewport] = useState(() =>
      typeof window !== 'undefined' ? window.innerWidth < 640 : false
   );

   useEffect(() => {
      const onResize = () => setIsMobileViewport(window.innerWidth < 640);
      window.addEventListener('resize', onResize, { passive: true });
      return () => {
         window.removeEventListener('resize', onResize);
         if (navTimeoutRef.current) clearTimeout(navTimeoutRef.current);
      };
   }, []);

   const heroItems = useMemo(
      () =>
         HERO_GARMENT_SLOTS.map((slot) => ({
            ...slot,
            href: resolveSlotHref(slot, products)
         })),
      [products]
   );

   const handlePointerMoveSection = useCallback(
      (e) => {
         if (reducedMotion || e.pointerType !== 'mouse' || !sectionRef.current) return;
         const rect = sectionRef.current.getBoundingClientRect();
         if (!rect.width || !rect.height) return;
         nextCoordsRef.current = {
            x: ((e.clientX - rect.left) / rect.width) * 2 - 1,
            y: ((e.clientY - rect.top) / rect.height) * 2 - 1
         };
         if (rafPendingRef.current) return;
         rafPendingRef.current = true;
         requestAnimationFrame(() => {
            rafPendingRef.current = false;
            mouseX.set(nextCoordsRef.current.x);
            mouseY.set(nextCoordsRef.current.y);
         });
      },
      [reducedMotion, mouseX, mouseY]
   );

   const handlePointerLeaveSection = useCallback(() => {
      mouseX.set(0);
      mouseY.set(0);
   }, [mouseX, mouseY]);

   const handleHoverStart = useCallback((key) => {
      setActiveId(key);
   }, []);

   const handleHoverEnd = useCallback((key) => {
      setActiveId((prev) => (prev === key ? null : prev));
   }, []);

   const handleActivateGarment = useCallback(
      (e, item) => {
         const isTouchLike =
            (e.nativeEvent && e.nativeEvent.pointerType === 'touch') ||
            isMobileViewport;

         if (isTouchLike && activeId !== item.key) {
            e.preventDefault();
            setActiveId(item.key);
            return;
         }

         setActiveId(item.key);
         setClickedId(item.key);
         if (navTimeoutRef.current) clearTimeout(navTimeoutRef.current);
         navTimeoutRef.current = window.setTimeout(() => {
            navigate(item.href);
         }, reducedMotion ? 0 : 180);
      },
      [activeId, isMobileViewport, navigate, reducedMotion]
   );

   return (
      <section
         ref={sectionRef}
         aria-label="Latest Smart Hero Showcase"
         onPointerMove={handlePointerMoveSection}
         onPointerLeave={handlePointerLeaveSection}
         onClick={(e) => {
            if (e.target === sectionRef.current) setActiveId(null);
         }}
         className="ls-editorial-hero relative w-full bg-[#FFFFFF] overflow-hidden select-none min-h-[68svh] sm:min-h-[78svh] lg:min-h-[calc(100svh-90px)] flex flex-col items-center justify-center px-2 sm:px-6 lg:px-8 py-8 sm:py-8 lg:py-9 border-b border-black/10"
      >
         <div className="relative w-full max-w-[1320px] mx-auto flex flex-col items-center justify-center">
            {/* Editorial Motto & Center Clothing Stage Wrapper */}
            <div className="relative w-full flex flex-col items-center justify-center">
               <h1
                  className="w-full flex flex-col items-center text-center uppercase pointer-events-none select-none"
                  style={{ fontFamily: "'Anton', 'Impact', 'Arial Narrow', sans-serif" }}
               >
                  <span className="block overflow-hidden w-full leading-[0.82]">
                     <Motion.span
                        initial={reducedMotion ? { y: '0%' } : { y: '108%' }}
                        animate={{ y: '0%' }}
                        transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
                        className="ls-editorial-make-it block text-[#E5232A]/55 font-normal tracking-[-0.02em] text-[24vw] sm:text-[18.5vw] lg:text-[clamp(7.5rem,14vw,12.5rem)]"
                     >
                        MAKE IT
                     </Motion.span>
                  </span>

                  {/* Open Center Corridor reserving dedicated breathing space for the floating garments */}
                  <span aria-hidden="true" className="block h-[54vw] sm:h-[28.5vw] lg:h-[20rem]" />

                  <span className="block overflow-hidden w-full leading-[0.82]">
                     <Motion.span
                        initial={reducedMotion ? { y: '0%' } : { y: '108%' }}
                        animate={{ y: '0%' }}
                        transition={{ delay: 0.14, duration: 0.76, ease: [0.16, 1, 0.3, 1] }}
                        className="ls-editorial-yours block text-[#A0A0A0]/30 font-normal tracking-[-0.02em] text-[24vw] sm:text-[18.5vw] lg:text-[clamp(7.5rem,14vw,12.5rem)]"
                     >
                        YOURS.
                     </Motion.span>
                  </span>
               </h1>

               {/* Floating Garment Composition Layer centered cleanly in the middle corridor */}
               <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="relative w-full max-w-[1140px] h-full pointer-events-auto">
                     {heroItems.map((item, idx) => (
                        <HeroFloatingGarment
                           key={item.key}
                           item={item}
                           index={idx}
                           smoothMouseX={smoothMouseX}
                           smoothMouseY={smoothMouseY}
                           activeId={activeId}
                           clickedId={clickedId}
                           isMobileViewport={isMobileViewport}
                           reducedMotion={Boolean(reducedMotion)}
                           onHoverStart={handleHoverStart}
                           onHoverEnd={handleHoverEnd}
                           onActivate={handleActivateGarment}
                        />
                     ))}
                  </div>
               </div>
            </div>

            {/* Direct CTA anchored crisply below "YOURS." */}
            <Motion.div
               initial={reducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
               animate={{ opacity: 1, y: 0 }}
               transition={{ delay: reducedMotion ? 0 : 0.42, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
               className="relative z-40 mt-6 sm:mt-8 flex justify-center"
            >
               <Link
                  to="/products"
                  className="ls-hero-shop-btn group inline-flex items-center gap-3 px-7 py-3.5 text-xs font-bold uppercase tracking-[0.2em] border transition-colors duration-300"
               >
                  <span>Shop Collection</span>
                  <ArrowRight size={14} className="transition-transform duration-300 group-hover:translate-x-1" />
               </Link>
            </Motion.div>
         </div>
      </section>
   );
}

export default HeroEditorialShowcase;
