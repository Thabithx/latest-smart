import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
   motion as Motion,
   AnimatePresence,
   useMotionValue,
   useSpring,
   useTransform,
   useAnimationFrame,
   useReducedMotion
} from 'framer-motion';
import { toOptimizedImageSrc } from '../../utils/imageOptimizer';
import { cn } from '../../utils/cn';

/**
 * Verified catalog fallback records mirroring live DB items so initial SSR/cold paint
 * preserves real product URLs and transparent cutouts with zero layout shift.
 */
const SEED_TRANSPARENT_PRODUCTS = [
   {
      _id: '6b1703e17b7a97526e1ad319',
      name: 'Contrast Polo',
      category: { name: 'T-Shirt', slug: 't-shirt' },
      images: [
         'https://pub-e00c6eb1eb394a7595729efe36707d47.r2.dev/latest-smart/products/1796729088317-722ecec7de39.webp',
         'https://pub-e00c6eb1eb394a7595729efe36707d47.r2.dev/latest-smart/products/1796729088376-c687992510cf.webp'
      ]
   },
   {
      _id: '6b1678aa50ff30a6122832ee',
      name: 'Monaco Stripe Polo T-Shirt',
      category: { name: 'T-Shirt', slug: 't-shirt' },
      images: [
         'https://pub-e00c6eb1eb394a7595729efe36707d47.r2.dev/latest-smart/products/1796732904259-f506ee8c0921.webp',
         'https://pub-e00c6eb1eb394a7595729efe36707d47.r2.dev/latest-smart/products/1796732925244-a5ed9a9fa018.webp'
      ]
   }
];

/**
 * Editorial floating composition geometry modeled on the overlapping poster layout.
 * Alternates counterclockwise & clockwise rotations with staggered parallax depths
 * and keeps all clickable centers + mobile pills safely inside viewport bounds.
 */
const SLOT_BLUEPRINTS = [
   {
      key: 'left',
      baseRotate: -13,
      entranceTwist: -10,
      z: 20,
      leftPct: '7%',
      topPct: '23%',
      mobileLeftPct: '3%',
      mobileTopPct: '24%',
      widthClass: 'w-[31%] sm:w-[25%] lg:w-[23.5%]',
      parallaxX: 11,
      parallaxY: 9,
      cursorRot: -1.8,
      pushX: -12,
      pushY: 4,
      floatSpeed: 0.78,
      floatAmpY: 4.5,
      floatAmpRot: 0.55,
      floatPhaseOffset: 0.0,
      labelPlacement: 'left',
      mobileLabelPlacement: 'top-left'
   },
   {
      key: 'center',
      // Focal centerpiece: slightly larger & foreground prominent
      baseRotate: 8.5,
      entranceTwist: 9,
      z: 30,
      leftPct: '26.5%',
      topPct: '12%',
      mobileLeftPct: '22%',
      mobileTopPct: '14%',
      widthClass: 'w-[35%] sm:w-[29%] lg:w-[27.5%]',
      parallaxX: 19,
      parallaxY: 14,
      cursorRot: 2.1,
      pushX: 0,
      pushY: -6,
      floatSpeed: 0.66,
      floatAmpY: 5.5,
      floatAmpRot: 0.48,
      floatPhaseOffset: 1.7,
      labelPlacement: 'upper-left',
      mobileLabelPlacement: 'top-center'
   },
   {
      key: 'mid-right',
      baseRotate: -8,
      entranceTwist: -8,
      z: 22,
      leftPct: '49.5%',
      topPct: '15%',
      mobileLeftPct: '48%',
      mobileTopPct: '17%',
      widthClass: 'w-[31%] sm:w-[24.5%] lg:w-[23%]',
      parallaxX: 14,
      parallaxY: 10,
      cursorRot: -1.6,
      pushX: 8,
      pushY: -4,
      floatSpeed: 0.85,
      floatAmpY: 4.2,
      floatAmpRot: 0.6,
      floatPhaseOffset: 3.1,
      labelPlacement: 'upper-right',
      mobileLabelPlacement: 'top-center'
   },
   {
      key: 'far-right',
      baseRotate: 13.5,
      entranceTwist: 11,
      z: 15,
      leftPct: '66.5%',
      topPct: '20%',
      mobileLeftPct: '65%',
      mobileTopPct: '22%',
      widthClass: 'w-[31%] sm:w-[25%] lg:w-[24%]',
      parallaxX: 9,
      parallaxY: 8,
      cursorRot: 1.9,
      pushX: 14,
      pushY: 3,
      floatSpeed: 0.61,
      floatAmpY: 4.8,
      floatAmpRot: 0.5,
      floatPhaseOffset: 4.6,
      labelPlacement: 'right',
      mobileLabelPlacement: 'top-right'
   },
   {
      key: 'lower-right',
      baseRotate: -12,
      entranceTwist: -11,
      z: 26,
      leftPct: '56.5%',
      topPct: '49%',
      mobileLeftPct: '47%',
      mobileTopPct: '51%',
      widthClass: 'w-[27%] sm:w-[20%] lg:w-[19%]',
      parallaxX: 16,
      parallaxY: 12,
      cursorRot: -2.2,
      pushX: 10,
      pushY: 10,
      floatSpeed: 0.72,
      floatAmpY: 4.6,
      floatAmpRot: 0.65,
      floatPhaseOffset: 2.3,
      labelPlacement: 'bottom-right',
      mobileLabelPlacement: 'bottom-right'
   }
];

function formatCategoryBadge(product) {
   const raw =
      product?.category?.name ||
      product?.categories?.[0]?.name ||
      product?.productType ||
      'COLLECTION';
   return String(raw).trim().toUpperCase();
}

/**
 * Resolves up to 5 floating hero slots exclusively from genuine store products & URLs.
 * As new products & categories (T-Shirts, Tank Tops, Hoodies, Shorts) are added in Admin,
 * distinct products fill the composition cleanly without generating substitute clothing.
 */
function buildHeroItems(products) {
   const sourceList = (products?.length ? products : SEED_TRANSPARENT_PRODUCTS)
      .filter((p) => p && p._id && Array.isArray(p.images) && p.images.some(Boolean));

   if (sourceList.length === 0) return [];

   const items = [];
   const usedPairs = new Set();

   for (let i = 0; i < sourceList.length && items.length < SLOT_BLUEPRINTS.length; i++) {
      const p = sourceList[i];
      const img = p.images.find(Boolean);
      if (!img) continue;
      usedPairs.add(`${p._id}|${img}`);
      items.push({
         uid: `hero-slot-${items.length}-${p._id}`,
         productId: p._id,
         name: p.name,
         categoryLabel: formatCategoryBadge(p),
         image: toOptimizedImageSrc(img),
         fallbackImg: img,
         href: `/products/${p._id}`,
         slot: SLOT_BLUEPRINTS[items.length]
      });
   }

   // Fill remaining slots using distinct genuine front/back transparent angles if <5 products exist
   let angleOffset = 1;
   while (items.length < SLOT_BLUEPRINTS.length && angleOffset < 3) {
      let addedInRound = false;
      for (let i = 0; i < sourceList.length && items.length < SLOT_BLUEPRINTS.length; i++) {
         const p = sourceList[i];
         const img = p.images[angleOffset];
         if (!img) continue;
         const sig = `${p._id}|${img}`;
         if (usedPairs.has(sig)) continue;
         usedPairs.add(sig);
         items.push({
            uid: `hero-slot-${items.length}-${p._id}-v${angleOffset}`,
            productId: p._id,
            name: p.name,
            categoryLabel: formatCategoryBadge(p),
            image: toOptimizedImageSrc(img),
            fallbackImg: img,
            href: `/products/${p._id}`,
            slot: SLOT_BLUEPRINTS[items.length]
         });
         addedInRound = true;
      }
      if (!addedInRound) break;
      angleOffset++;
   }

   return items;
}

function CategoryPointerLabel({ label, placement, mobilePlacement }) {
   const placementStyles = {
      left: {
         desktopWrap: 'sm:right-[86%] sm:top-[16%] sm:left-auto sm:bottom-auto sm:translate-x-0 sm:flex-row',
         svgClass: 'hidden sm:block w-8 h-3 shrink-0',
         line: { x1: 2, y1: 6, x2: 30, y2: 6, dotX: 30, dotY: 6 }
      },
      'upper-left': {
         desktopWrap: 'sm:right-[68%] sm:-top-3 sm:left-auto sm:bottom-auto sm:translate-x-0 sm:flex-row',
         svgClass: 'hidden sm:block w-7 h-5 shrink-0 translate-y-2',
         line: { x1: 2, y1: 4, x2: 26, y2: 18, dotX: 26, dotY: 18 }
      },
      'upper-right': {
         desktopWrap: 'sm:left-[72%] sm:-top-3 sm:right-auto sm:bottom-auto sm:translate-x-0 sm:flex-row-reverse',
         svgClass: 'hidden sm:block w-7 h-5 shrink-0 translate-y-2',
         line: { x1: 26, y1: 4, x2: 2, y2: 18, dotX: 2, dotY: 18 }
      },
      right: {
         desktopWrap: 'sm:left-[84%] sm:top-[22%] sm:right-auto sm:bottom-auto sm:translate-x-0 sm:flex-row-reverse',
         svgClass: 'hidden sm:block w-8 h-3 shrink-0',
         line: { x1: 30, y1: 6, x2: 2, y2: 6, dotX: 2, dotY: 6 }
      },
      'bottom-right': {
         desktopWrap: 'sm:left-[76%] sm:bottom-[14%] sm:top-auto sm:right-auto sm:translate-x-0 sm:flex-row-reverse',
         svgClass: 'hidden sm:block w-8 h-3 shrink-0',
         line: { x1: 30, y1: 6, x2: 2, y2: 6, dotX: 2, dotY: 6 }
      }
   };

   // Keep all mobile pills well inside [0, viewportWidth] even under tilt & pointer parallax
   const mobilePosMap = {
      'top-left': 'left-4 -top-8',
      'top-center': 'left-1/2 -translate-x-1/2 -top-8',
      'top-right': 'right-3 -top-8',
      'bottom-right': 'right-2 -bottom-8'
   };

   const cfg = placementStyles[placement] || placementStyles.right;
   const mobClass = mobilePosMap[mobilePlacement] || mobilePosMap['top-center'];

   return (
      <Motion.div
         initial={{ opacity: 0, y: 7, scale: 0.94 }}
         animate={{ opacity: 1, y: 0, scale: 1 }}
         exit={{ opacity: 0, y: 5, scale: 0.96 }}
         transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
         className={cn(
            'pointer-events-none absolute z-50 flex items-center gap-1 whitespace-nowrap',
            mobClass,
            cfg.desktopWrap
         )}
      >
         <span className="ls-hero-pill inline-flex items-center gap-1.5 px-2.5 py-1 border text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.14em] shadow-[0_8px_22px_rgba(0,0,0,0.09)]">
            <span className="ls-hero-dot w-1.5 h-1.5 sm:w-2 sm:h-2 shrink-0" aria-hidden="true" />
            <span>{label}</span>
         </span>

         <svg
            aria-hidden="true"
            viewBox="0 0 32 22"
            className={cfg.svgClass}
            fill="none"
         >
            <line
               x1={cfg.line.x1}
               y1={cfg.line.y1}
               x2={cfg.line.x2}
               y2={cfg.line.y2}
               stroke="#999999"
               strokeWidth="1"
            />
            <circle cx={cfg.line.dotX} cy={cfg.line.dotY} r="2" fill="#141414" />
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
   const { slot } = item;
   const btnRef = useRef(null);
   const wobbleStartTimeRef = useRef(-1);
   const latestFrameTimeRef = useRef(0);

   const isActive = activeId === item.uid;
   const isClicked = clickedId === item.uid;
   const anotherIsFocused = Boolean(activeId && activeId !== item.uid);

   const floatY = useMotionValue(0);
   const floatRot = useMotionValue(0);
   const wobbleRot = useMotionValue(0);
   const tiltX = useMotionValue(0);
   const tiltY = useMotionValue(0);

   const smoothTiltX = useSpring(tiltX, { stiffness: 200, damping: 22, mass: 0.55 });
   const smoothTiltY = useSpring(tiltY, { stiffness: 200, damping: 22, mass: 0.55 });

   const settleDelayMs = (0.95 + index * 0.11) * 1000;

   useAnimationFrame((time) => {
      latestFrameTimeRef.current = time;

      if (!reducedMotion && wobbleStartTimeRef.current >= 0) {
         const wobbleSec = (time - wobbleStartTimeRef.current) / 1000;
         if (wobbleSec >= 0.68) {
            wobbleStartTimeRef.current = -1;
            wobbleRot.set(0);
         } else {
            wobbleRot.set(Math.exp(-5.6 * wobbleSec) * Math.sin(wobbleSec * 24) * -3.1);
         }
      } else {
         wobbleRot.set(0);
      }

      if (reducedMotion || isActive || isClicked) {
         floatY.set(0);
         floatRot.set(0);
         return;
      }

      if (time < settleDelayMs) return;
      const sec = (time - settleDelayMs) / 1000;
      const ramp = Math.min(1, sec / 1.0);
      floatY.set(ramp * Math.sin(sec * slot.floatSpeed + slot.floatPhaseOffset) * slot.floatAmpY);
      floatRot.set(ramp * Math.sin(sec * (slot.floatSpeed * 0.82) + slot.floatPhaseOffset) * slot.floatAmpRot);
   });

   const parallaxX = useTransform(smoothMouseX, (vx) => {
      const base = reducedMotion ? 0 : vx * slot.parallaxX;
      return anotherIsFocused ? base + slot.pushX : base;
   });
   const parallaxY = useTransform([smoothMouseY, floatY], ([vy, fy]) => {
      const base = (reducedMotion ? 0 : vy * slot.parallaxY) + fy;
      return anotherIsFocused ? base + slot.pushY : base;
   });
   const dynamicRotate = useTransform([smoothMouseX, floatRot, wobbleRot], ([vx, fRot, wRot]) => {
      if (reducedMotion) return 0;
      return vx * slot.cursorRot + fRot + wRot;
   });

   const handleCardPointerMove = (e) => {
      if (reducedMotion || e.pointerType !== 'mouse' || !btnRef.current) return;
      const rect = btnRef.current.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      tiltY.set(nx * 8.5);
      tiltX.set(-ny * 7.5);
   };

   const handleCardPointerEnter = (e) => {
      if (e.pointerType !== 'mouse') return;
      onHoverStart(item.uid);
      if (!reducedMotion) {
         wobbleStartTimeRef.current = latestFrameTimeRef.current;
      }
   };

   const handleCardPointerLeave = (e) => {
      if (e.pointerType !== 'mouse') return;
      tiltX.set(0);
      tiltY.set(0);
      onHoverEnd(item.uid);
   };

   const zOrder = isClicked ? 60 : isActive ? 50 : slot.z;

   return (
      <Motion.div
         style={{
            left: isMobileViewport ? slot.mobileLeftPct : slot.leftPct,
            top: isMobileViewport ? slot.mobileTopPct : slot.topPct,
            zIndex: zOrder
         }}
         initial={
            reducedMotion
               ? { opacity: 1, scale: 1, y: 0, rotate: slot.baseRotate }
               : { opacity: 0, scale: 0.75, y: 26, rotate: slot.baseRotate + slot.entranceTwist }
         }
         animate={{
            // Always keep neighbors at opacity 1 so bold red backdrop letters never bleed through cutouts
            opacity: 1,
            scale: isClicked ? 1.11 : isActive ? 1.065 : anotherIsFocused ? 0.955 : 1,
            y: 0,
            rotate: slot.baseRotate
         }}
         transition={{
            opacity: { duration: 0.25 },
            scale: { type: 'spring', stiffness: 240, damping: 22, mass: 0.75 },
            y: { delay: 0.28 + index * 0.11, type: 'spring', stiffness: 120, damping: 18, mass: 0.9 },
            rotate: { delay: 0.28 + index * 0.11, type: 'spring', stiffness: 115, damping: 17, mass: 0.9 }
         }}
         className={cn('absolute will-change-transform origin-center', slot.widthClass)}
      >
         <Motion.div
            style={{
               x: parallaxX,
               y: parallaxY,
               rotate: dynamicRotate,
               transformPerspective: 1100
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
                  onFocus={() => onHoverStart(item.uid)}
                  onBlur={() => onHoverEnd(item.uid)}
                  onClick={(e) => onActivate(e, item)}
                  aria-label={`${item.name} — ${item.categoryLabel}. View product details`}
                  aria-pressed={isActive}
                  className="group relative block w-full bg-transparent border-0 p-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E5232A]"
               >
                  <img
                     src={item.image}
                     alt={`${item.name} (${item.categoryLabel})`}
                     draggable={false}
                     loading="eager"
                     fetchPriority="high"
                     decoding="async"
                     onError={(e) => {
                        if (item.fallbackImg && e.currentTarget.src !== item.fallbackImg) {
                           e.currentTarget.src = item.fallbackImg;
                        }
                     }}
                     style={{
                        filter: isActive || isClicked
                           ? 'drop-shadow(0 28px 36px rgba(0, 0, 0, 0.24))'
                           : anotherIsFocused
                              ? 'drop-shadow(0 10px 14px rgba(0, 0, 0, 0.10))'
                              : 'drop-shadow(0 16px 22px rgba(0, 0, 0, 0.14))'
                     }}
                     className="w-full h-auto object-contain select-none pointer-events-none transition-[filter] duration-300"
                  />
               </button>

               <AnimatePresence>
                  {isActive && (
                     <CategoryPointerLabel
                        label={item.categoryLabel}
                        placement={slot.labelPlacement}
                        mobilePlacement={slot.mobileLabelPlacement}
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
   const smoothMouseX = useSpring(mouseX, { stiffness: 75, damping: 22, mass: 0.7 });
   const smoothMouseY = useSpring(mouseY, { stiffness: 75, damping: 22, mass: 0.7 });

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

   const heroItems = useMemo(() => buildHeroItems(products), [products]);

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

   const handleHoverStart = useCallback((uid) => {
      setActiveId(uid);
   }, []);

   const handleHoverEnd = useCallback((uid) => {
      setActiveId((prev) => (prev === uid ? null : prev));
   }, []);

   const handleActivateGarment = useCallback(
      (e, item) => {
         const isTouchLike =
            (e.nativeEvent && e.nativeEvent.pointerType === 'touch') ||
            isMobileViewport;

         if (isTouchLike && activeId !== item.uid) {
            e.preventDefault();
            setActiveId(item.uid);
            return;
         }

         setActiveId(item.uid);
         setClickedId(item.uid);
         if (navTimeoutRef.current) clearTimeout(navTimeoutRef.current);
         navTimeoutRef.current = window.setTimeout(() => {
            navigate(item.href);
         }, reducedMotion ? 0 : 190);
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
         className="ls-editorial-hero relative w-full bg-[#FFFFFF] overflow-hidden select-none min-h-[60svh] sm:min-h-[76svh] lg:min-h-[calc(100svh-93px)] flex items-center justify-center px-2 sm:px-6 lg:px-8 py-12 sm:py-10 border-b border-black/10"
      >
         <div className="relative w-full max-w-[1380px] mx-auto flex flex-col items-center justify-center">
            {/* Phase 1: Oversized Extra-Bold Condensed Anton Poster Typography */}
            <h1
               className="w-full flex flex-col items-center text-center uppercase pointer-events-none select-none"
               style={{ fontFamily: "'Anton', 'Impact', 'Arial Narrow', sans-serif" }}
            >
               <span className="block overflow-hidden w-full leading-[0.83]">
                  <Motion.span
                     initial={reducedMotion ? { y: '0%' } : { y: '108%' }}
                     animate={{ y: '0%' }}
                     transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
                     className="ls-editorial-make-it block text-[#E5232A] font-normal tracking-[-0.02em] text-[29vw] sm:text-[24vw] lg:text-[clamp(11rem,23vw,21rem)]"
                  >
                     MAKE IT
                  </Motion.span>
               </span>

               <span aria-hidden="true" className="block h-[20vw] sm:h-[12vw] lg:h-[8.5rem]" />

               <span className="block overflow-hidden w-full leading-[0.83]">
                  <Motion.span
                     initial={reducedMotion ? { y: '0%' } : { y: '108%' }}
                     animate={{ y: '0%' }}
                     transition={{ delay: 0.14, duration: 0.76, ease: [0.16, 1, 0.3, 1] }}
                     className="ls-editorial-yours block text-[#D5D5D5] font-normal tracking-[-0.02em] text-[29vw] sm:text-[24vw] lg:text-[clamp(11rem,23vw,21rem)]"
                  >
                     YOURS.
                  </Motion.span>
               </span>
            </h1>

            {/* Overlapping Central Transparent Clothing Cutouts Layer */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none py-8 sm:py-6">
               <div className="relative w-full max-w-[1060px] h-full min-h-[300px] sm:min-h-[440px] lg:min-h-[540px] pointer-events-auto">
                  {heroItems.map((item, idx) => (
                     <HeroFloatingGarment
                        key={item.uid}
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
      </section>
   );
}

export default HeroEditorialShowcase;
