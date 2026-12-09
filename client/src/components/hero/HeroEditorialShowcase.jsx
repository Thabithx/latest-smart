import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import {
   motion as Motion,
   AnimatePresence,
   useMotionValue,
   useAnimationFrame,
   useReducedMotion,
   useScroll,
   useTransform
} from 'framer-motion';
import { cn } from '../../utils/cn';
import { Magnetic } from '../ui/ScrollExtras';

const clamp = (val, min, max) => Math.min(max, Math.max(min, val));

/**
 * 5-piece foreground garment composition (white trousers excluded from Hero; the outer jacket is the hero piece).
 * Maintains identical horizontal order & overlapping composition across desktop and mobile,
 * with larger, slightly lowered garment scaling on mobile viewports.
 */
const HERO_GARMENT_SLOTS = [
   {
      key: 'shirts',
      name: 'Tailored Pinstripe Shirt',
      categoryLabel: 'SHIRTS',
      categorySlug: 'shirts',
      keywords: ['pinstripe', 'shirt', 'poplin', 'formal'],
      image: '/images/hero/pinstripe-shirt.webp?v=6',
      imgW: 550,
      imgH: 689,
      baseRotate: -10,
      entranceTwist: -14,
      z: 19,
      leftPct: '4%',
      topPct: '19%',
      centerX: 0.15,
      centerY: 0.48,
      mobileLeftPct: '1%',
      mobileTopPct: '26%',
      mobileCenterX: 0.135,
      mobileCenterY: 0.55,
      widthClass: 'w-[25.5%] sm:w-[22.5%] lg:w-[22%]',
      mass: 1.05,
      depthGain: 0.85,
      floatSpeed: 0.28,
      floatAmpY: 2.3,
      floatAmpRot: 0.16,
      floatPhaseOffset: 0.0,
      desktopAlign: 'left-in',
      mobileAlign: 'left-in'
   },
   {
      key: 'polos',
      name: 'Striped Knit Polo Tee',
      categoryLabel: 'T-SHIRTS',
      categorySlug: 't-shirts',
      keywords: ['t-shirt', 'tshirt', 'tee', 'polo', 'stripe', 'monaco', 'knit'],
      image: '/images/hero/striped-polo.webp?v=6',
      imgW: 640,
      imgH: 785,
      baseRotate: 7.5,
      entranceTwist: 12,
      z: 24,
      leftPct: '20.5%',
      topPct: '23%',
      centerX: 0.32,
      centerY: 0.52,
      mobileLeftPct: '19%',
      mobileTopPct: '30%',
      mobileCenterX: 0.325,
      mobileCenterY: 0.59,
      widthClass: 'w-[27%] sm:w-[23.5%] lg:w-[23%]',
      mass: 0.9,
      depthGain: 1.02,
      floatSpeed: 0.24,
      floatAmpY: 2.6,
      floatAmpRot: 0.15,
      floatPhaseOffset: 1.25,
      desktopAlign: 'center',
      mobileAlign: 'center'
   },
   {
      key: 'denims',
      name: 'Panelled Wide Denims',
      categoryLabel: 'DENIMS',
      categorySlug: 'denims',
      keywords: ['denim', 'jean', 'baggy'],
      image: '/images/hero/wide-denims.webp?v=6',
      imgW: 356,
      imgH: 663,
      baseRotate: -9,
      entranceTwist: -12,
      z: 21,
      leftPct: '38.5%',
      topPct: '14%',
      centerX: 0.47,
      centerY: 0.47,
      mobileLeftPct: '39%',
      mobileTopPct: '21%',
      mobileCenterX: 0.49,
      mobileCenterY: 0.54,
      widthClass: 'w-[19.5%] sm:w-[17%] lg:w-[17%]',
      mass: 1.22,
      depthGain: 0.88,
      floatSpeed: 0.26,
      floatAmpY: 2.8,
      floatAmpRot: 0.18,
      floatPhaseOffset: 2.5,
      desktopAlign: 'center',
      mobileAlign: 'center'
   },
   {
      key: 'jackets',
      name: 'Monochrome Varsity Bomber',
      categoryLabel: 'JACKETS',
      categorySlug: 'jackets',
      keywords: ['varsity', 'bomber', 'dodgers', 'jacket'],
      image: '/images/hero/varsity-jacket.webp?v=6',
      imgW: 620,
      imgH: 683,
      baseRotate: 5,
      entranceTwist: 10,
      z: 32,
      leftPct: '48.5%',
      topPct: '17%',
      centerX: 0.615,
      centerY: 0.5,
      mobileLeftPct: '47%',
      mobileTopPct: '24%',
      mobileCenterX: 0.625,
      mobileCenterY: 0.56,
      widthClass: 'w-[30.5%] sm:w-[27%] lg:w-[26.5%]',
      mass: 0.84,
      depthGain: 1.15,
      floatSpeed: 0.22,
      floatAmpY: 2.8,
      floatAmpRot: 0.14,
      floatPhaseOffset: 3.7,
      desktopAlign: 'center',
      mobileAlign: 'center'
   },
   {
      key: 'outerwear',
      name: 'Contrast Hooded Shell Jacket',
      categoryLabel: 'OUTERWEAR',
      categorySlug: 'hoodies',
      keywords: ['hoodie', 'hooded', 'shell', 'outerwear'],
      image: '/images/hero/hooded-jacket.webp?v=6',
      imgW: 640,
      imgH: 747,
      baseRotate: -6.5,
      entranceTwist: -13,
      z: 28,
      leftPct: '68%',
      topPct: '13%',
      centerX: 0.805,
      centerY: 0.5,
      mobileLeftPct: '66%',
      mobileTopPct: '21.5%',
      mobileCenterX: 0.8,
      mobileCenterY: 0.57,
      widthClass: 'w-[28.5%] sm:w-[25.5%] lg:w-[25%]',
      mass: 1.08,
      depthGain: 1.05,
      floatSpeed: 0.3,
      floatAmpY: 2.4,
      floatAmpRot: 0.17,
      floatPhaseOffset: 4.9,
      desktopAlign: 'right-in',
      mobileAlign: 'right-in'
   }
];

function resolveSlotHref(slot, products) {
   const validProducts = Array.isArray(products) ? products.filter((p) => p && p._id) : [];
   const targetStem = slot.categorySlug.toLowerCase().replace(/s$/, '');

   for (const p of validProducts) {
      const catObjs = [
         p.category,
         ...(Array.isArray(p.categories) ? p.categories : [])
      ].filter(Boolean);

      for (const c of catObjs) {
         const slug = String(c?.slug || c?.name || '').trim().toLowerCase();
         if (!slug) continue;
         if (slug.replace(/s$/, '') === targetStem || slug.includes(targetStem)) {
            return `/products?category=${encodeURIComponent(c.slug || slug)}`;
         }
      }
   }

   return `/products?category=${encodeURIComponent(slot.categorySlug)}`;
}

function CategoryPointerLabel({ item, isMobileViewport }) {
   const align = isMobileViewport ? item.mobileAlign : item.desktopAlign;
   const alignClasses = {
      'left-in': 'left-2 sm:left-2 translate-x-0 items-start',
      'right-in': 'right-6 sm:right-5 translate-x-0 items-end',
      center: 'left-1/2 -translate-x-1/2 items-center'
   };

   return (
      <div
         style={{
            left: isMobileViewport ? item.mobileLeftPct : item.leftPct,
            top: isMobileViewport ? item.mobileTopPct : item.topPct
         }}
         className={cn('pointer-events-none absolute', item.widthClass)}
      >
         <Motion.div
            initial={{ opacity: 0, y: 8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 5, scale: 0.96 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
               'pointer-events-none absolute -top-9 sm:-top-10 flex flex-col whitespace-nowrap',
               alignClasses[align] || alignClasses.center
            )}
         >
            <span className="ls-hero-pill inline-flex items-center px-3 py-1 border text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.16em] shadow-[0_8px_20px_rgba(0,0,0,0.08)]">
               <span>{item.categoryLabel}</span>
            </span>

            <svg
               aria-hidden="true"
               viewBox="0 0 12 16"
               className="w-3 h-4 shrink-0"
               fill="none"
            >
               <line x1="6" y1="0" x2="6" y2="12" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1" />
               <circle cx="6" cy="13" r="1.75" fill="currentColor" />
            </svg>
         </Motion.div>
      </div>
   );
}

function HeroFloatingGarment({
   item,
   index,
   stageRef,
   pointerRef,
   sampleDelayedPointer,
   activeId,
   activeCenterX,
   clickedId,
   isMobileViewport,
   reducedMotion,
   imagesReady,
   onHoverStart,
   onHoverEnd,
   onActivate
}) {
   const isActive = activeId === item.key;
   const isClicked = clickedId === item.key;
   const anotherIsFocused = Boolean(activeId && activeId !== item.key);

   // Real-time liquid physics motion values (zero React re-renders per pointer frame)
   const physX = useMotionValue(0);
   const physY = useMotionValue(0);
   const physRotate = useMotionValue(item.baseRotate);
   const physSkewX = useMotionValue(0);
   const physTiltX = useMotionValue(0);
   const physTiltY = useMotionValue(0);

   // Individual under-damped spring state for weighty momentum + elastic settling
   const simRef = useRef({
      x: 0,
      vx: 0,
      y: 0,
      vy: 0,
      rot: item.baseRotate,
      vRot: 0,
      skewX: 0,
      vSkew: 0,
      tiltX: 0,
      vTiltX: 0,
      tiltY: 0,
      vTiltY: 0
   });

   const settleStartMs = (0.34 + index * 0.16 + 0.55) * 1000;

   useAnimationFrame((time, delta) => {
      if (reducedMotion) {
         physX.set(0);
         physY.set(0);
         physRotate.set(item.baseRotate);
         physSkewX.set(0);
         physTiltX.set(0);
         physTiltY.set(0);
         return;
      }

      const pState = pointerRef.current;
      // Skip all physics work while the hero is scrolled away or the tab is hidden
      if (!pState.inView) return;

      const dt = Math.min(delta, 40) / 1000;
      const sim = simRef.current;
      const stageEl = stageRef.current;
      const myCenterX = isMobileViewport ? item.mobileCenterX : item.centerX;

      let targetX = 0;
      let targetY = isActive ? -5 : 0;
      let targetRot = item.baseRotate;
      let targetSkew = 0;
      let targetTiltX = 0;
      let targetTiltY = 0;

      // Gently nudge neighbor garments laterally away from the focused card rather than clipping through it
      if (anotherIsFocused && typeof activeCenterX === 'number') {
         const deltaX = myCenterX - activeCenterX;
         if (Math.abs(deltaX) > 0.01) {
            targetX += deltaX > 0 ? 7 : -7;
         }
      }

      // 1. Gentle ambient drift at rest after individual card finishes entering
      if (!isActive && !isClicked && time > settleStartMs) {
         const sec = (time - settleStartMs) / 1000;
         const ramp = Math.min(1, sec / 1.1);
         targetY += ramp * Math.sin(sec * item.floatSpeed + item.floatPhaseOffset) * item.floatAmpY;
         targetRot += ramp * Math.sin(sec * (item.floatSpeed * 0.8) + item.floatPhaseOffset) * item.floatAmpRot;
      }

      // 2. Gentle ambient drift at rest; responsive liquid ripple & velocity physics activate on product hover or touch drag
      if (stageEl) {
         const rect = pState.cachedRect || stageEl.getBoundingClientRect();
         const cx = rect.left + rect.width * myCenterX;
         const cy = rect.top + rect.height * (isMobileViewport ? item.mobileCenterY : item.centerY);

         const dx = pState.x - cx;
         const dy = pState.y - cy;
         const dist = Math.hypot(dx, dy);
         const radius = isMobileViewport ? 225 : 340;
         const proximity = pState.active ? Math.exp(-(dist * dist) / (2 * radius * radius)) : 0;
         const interactiveEngaged =
            Boolean(activeId) || pState.isTouchDragging || Math.hypot(pState.inertiaVx, pState.inertiaVy) > 12;

         if (interactiveEngaged) {
            const rippleDelayMs = clamp(dist * 0.36, 0, 230);
            const delayed = sampleDelayedPointer(performance.now() - rippleDelayMs);
            const waveStrength = Math.exp(-(dist * dist) / (2 * (radius * 1.45) ** 2));

            const velX = delayed ? delayed.vx : pState.vx;
            const velY = delayed ? delayed.vy : pState.vy;

            const cursorPullGain = (0.04 + proximity * 0.08) * item.depthGain;
            if (pState.active) {
               targetX += clamp(dx * cursorPullGain, -24, 24);
               targetY += clamp(dy * (cursorPullGain * 0.8), -20, 20);
            }

            const activeVelX = velX + pState.inertiaVx * (0.45 + waveStrength * 0.75);
            const activeVelY = velY + pState.inertiaVy * (0.45 + waveStrength * 0.75);
            const activeSpeed = Math.hypot(activeVelX, activeVelY);

            targetX += clamp(activeVelX * 0.018 * (0.35 + waveStrength) * item.depthGain, -28, 28);
            targetY += clamp(activeVelY * 0.015 * (0.35 + waveStrength) * item.depthGain, -24, 24);

            const swayTorque = clamp((activeVelX / 960) * 7.2 * (0.35 + proximity * 0.75), -7.2, 7.2);
            const radialSpin = pState.active ? clamp((dx / radius) * 3.4 * proximity, -3.2, 3.2) : 0;
            const organicWobble =
               activeSpeed > 40
                  ? Math.sin(time * 0.0048 + item.floatPhaseOffset) * clamp(activeSpeed * 0.0022 * (0.35 + waveStrength), 0, 2.0)
                  : 0;

            targetRot += swayTorque + radialSpin + organicWobble;
            targetSkew = clamp(activeVelX * 0.003 * (0.35 + waveStrength), -3.5, 3.5);

            if (pState.active) {
               targetTiltY = clamp((dx / radius) * (isActive ? 8.5 : 4.2) * (0.4 + proximity), -8.5, 8.5);
               targetTiltX = clamp((-dy / radius) * (isActive ? 7.5 : 3.8) * (0.4 + proximity), -7.5, 7.5);
            }
         } else if (pState.active) {
            // Unhovered passive mouse drift over empty canvas: calm subtle parallax, zero shake
            const subtleGain = 0.012 * (0.3 + proximity) * item.depthGain;
            targetX += clamp(dx * subtleGain, -6, 6);
            targetY += clamp(dy * subtleGain, -5, 5);
         }
      }

      // 3. Under-damped spring integration (weighted momentum + elastic settling)
      const kPos = 54;
      const cPos = 9.4;
      const kRot = 62;
      const cRot = 9.8;
      const invMass = 1 / item.mass;

      sim.vx += ((targetX - sim.x) * kPos - sim.vx * cPos) * invMass * dt;
      sim.x += sim.vx * dt;

      sim.vy += ((targetY - sim.y) * kPos - sim.vy * cPos) * invMass * dt;
      sim.y += sim.vy * dt;

      sim.vRot += ((targetRot - sim.rot) * kRot - sim.vRot * cRot) * invMass * dt;
      sim.rot += sim.vRot * dt;

      sim.vSkew += ((targetSkew - sim.skewX) * 68 - sim.vSkew * 11.2) * invMass * dt;
      sim.skewX += sim.vSkew * dt;

      sim.vTiltX += ((targetTiltX - sim.tiltX) * 74 - sim.vTiltX * 12) * dt;
      sim.tiltX += sim.vTiltX * dt;

      sim.vTiltY += ((targetTiltY - sim.tiltY) * 74 - sim.vTiltY * 12) * dt;
      sim.tiltY += sim.vTiltY * dt;

      physX.set(sim.x);
      physY.set(sim.y);
      physRotate.set(sim.rot);
      physSkewX.set(sim.skewX);
      physTiltX.set(sim.tiltX);
      physTiltY.set(sim.tiltY);
   });

   const entranceDelay = 0.12 + index * 0.11;
   const hiddenState = { opacity: 0, scale: 0.9, y: 34, rotate: item.entranceTwist * 0.6, filter: 'blur(10px)' };
   const shownState = { opacity: 1, scale: 1, y: 0, rotate: 0, filter: 'blur(0px)' };

   return (
      <div
         style={{
            left: isMobileViewport ? item.mobileLeftPct : item.leftPct,
            top: isMobileViewport ? item.mobileTopPct : item.topPct,
            // Preserve natural stacking order permanently so back garments never snap/pop through foreground overlaps
            zIndex: item.z
         }}
         className={cn('absolute origin-center', item.widthClass)}
      >
         {/* Outer layer: Dedicated staggered liquid entrance */}
         <Motion.div
            // Garments wait until every hero image is decoded, then glide in together on a
            // critically-damped spring (no overshoot) with a soft blur-fade instead of a hard pop.
            initial={reducedMotion ? shownState : hiddenState}
            animate={reducedMotion || imagesReady ? shownState : hiddenState}
            transition={
               reducedMotion
                  ? { duration: 0 }
                  : {
                       opacity: { delay: entranceDelay, duration: 0.9, ease: [0.33, 0, 0.2, 1] },
                       filter: { delay: entranceDelay, duration: 1.0, ease: [0.33, 0, 0.2, 1] },
                       scale: { delay: entranceDelay, type: 'spring', stiffness: 70, damping: 17, mass: 1 },
                       y: { delay: entranceDelay, type: 'spring', stiffness: 70, damping: 17, mass: 1 },
                       rotate: { delay: entranceDelay, type: 'spring', stiffness: 60, damping: 16, mass: 1 }
                    }
            }
            className="relative w-full will-change-transform"
         >
            {/* Inner layer: Real-time liquid cursor physics, ripple lag, inertia & 3D tilt */}
            <Motion.div
               style={{
                  x: physX,
                  y: physY,
                  rotate: physRotate,
                  skewX: physSkewX,
                  rotateX: physTiltX,
                  rotateY: physTiltY,
                  transformPerspective: 1200,
                  transformStyle: 'preserve-3d'
               }}
               animate={{
                  scale: isClicked ? 1.055 : isActive ? 1.04 : anotherIsFocused ? 0.98 : 1
               }}
               transition={{ type: 'spring', stiffness: 120, damping: 20, mass: 0.9 }}
               className="relative w-full will-change-transform"
            >
               <button
                  type="button"
                  onPointerEnter={(e) => {
                     if (e.pointerType === 'mouse') onHoverStart(item.key);
                  }}
                  onPointerLeave={(e) => {
                     if (e.pointerType === 'mouse') onHoverEnd(item.key);
                  }}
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
                     fetchPriority={item.key === 'outerwear' || item.key === 'jackets' ? 'high' : 'auto'}
                     decoding="async"
                     style={{
                        filter: isActive || isClicked
                           ? 'drop-shadow(0 8px 14px rgba(0, 0, 0, 0.10))'
                           : 'none'
                     }}
                     className="w-full h-auto object-contain select-none pointer-events-none bg-transparent transition-[filter] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  />
               </button>
            </Motion.div>
         </Motion.div>
      </div>
   );
}

export function HeroEditorialShowcase({ products = [] }) {
   const navigate = useNavigate();
   const reducedMotion = useReducedMotion();
   const sectionRef = useRef(null);
   const stageRef = useRef(null);
   const navTimeoutRef = useRef(0);

   const pointerRef = useRef({
      active: false,
      isTouchDragging: false,
      x: 0,
      y: 0,
      lastX: 0,
      lastY: 0,
      lastTime: 0,
      now: 0,
      vx: 0,
      vy: 0,
      inertiaVx: 0,
      inertiaVy: 0,
      downX: 0,
      downY: 0,
      dragged: false,
      cachedRect: null,
      inView: true,
      history: []
   });

   const [activeId, setActiveId] = useState(null);
   const [clickedId, setClickedId] = useState(null);
   const [imagesReady, setImagesReady] = useState(false);

   // Scroll parallax: headline lines drift apart and the garment stage rises as the hero scrolls away
   const { scrollYProgress: heroScroll } = useScroll({ target: sectionRef, offset: ['start start', 'end start'] });
   const makeItX = useTransform(heroScroll, [0, 1], ['0%', reducedMotion ? '0%' : '-14%']);
   const yoursX = useTransform(heroScroll, [0, 1], ['0%', reducedMotion ? '0%' : '14%']);
   const stageY = useTransform(heroScroll, [0, 1], [0, reducedMotion ? 0 : -70]);
   const heroFade = useTransform(heroScroll, [0, 0.85], [1, reducedMotion ? 1 : 0.35]);

   // Decode every garment image before the entrance starts so nothing pops in half-loaded
   useEffect(() => {
      let cancelled = false;
      const done = () => {
         if (!cancelled) setImagesReady(true);
      };
      const fallback = window.setTimeout(done, 2200);
      Promise.all(
         HERO_GARMENT_SLOTS.map((slot) => {
            const img = new Image();
            img.src = slot.image;
            return (img.decode ? img.decode() : Promise.resolve()).catch(() => {});
         })
      ).then(done);
      return () => {
         cancelled = true;
         window.clearTimeout(fallback);
      };
   }, []);
   const [isMobileViewport, setIsMobileViewport] = useState(() =>
      typeof window !== 'undefined' ? window.innerWidth < 640 : false
   );

   useEffect(() => {
      let rafId = 0;
      const measure = () => {
         rafId = 0;
         if (stageRef.current) {
            pointerRef.current.cachedRect = stageRef.current.getBoundingClientRect();
         }
      };
      const scheduleMeasure = () => {
         if (!rafId) rafId = window.requestAnimationFrame(measure);
      };
      const onResize = () => {
         setIsMobileViewport(window.innerWidth < 640);
         scheduleMeasure();
      };
      measure();
      window.addEventListener('resize', onResize, { passive: true });
      window.addEventListener('scroll', scheduleMeasure, { passive: true });

      // Pause the per-frame garment physics when the hero is off-screen or the tab is hidden
      let intersecting = true;
      const syncActive = () => {
         pointerRef.current.inView = intersecting && document.visibilityState !== 'hidden';
      };
      let observer = null;
      if (typeof IntersectionObserver !== 'undefined' && sectionRef.current) {
         observer = new IntersectionObserver(
            ([entry]) => {
               intersecting = entry.isIntersecting;
               syncActive();
               if (intersecting) scheduleMeasure();
            },
            { rootMargin: '80px 0px' }
         );
         observer.observe(sectionRef.current);
      }
      document.addEventListener('visibilitychange', syncActive);

      return () => {
         window.removeEventListener('resize', onResize);
         window.removeEventListener('scroll', scheduleMeasure);
         document.removeEventListener('visibilitychange', syncActive);
         if (observer) observer.disconnect();
         if (rafId) window.cancelAnimationFrame(rafId);
         if (navTimeoutRef.current) clearTimeout(navTimeoutRef.current);
      };
   }, []);

   useAnimationFrame((time, delta) => {
      const p = pointerRef.current;
      if (!p.inView) return;
      const dt = Math.min(delta, 40) / 1000;
      p.now = performance.now();
      p.vx *= Math.exp(-5.5 * dt);
      p.vy *= Math.exp(-5.5 * dt);
      p.inertiaVx *= Math.exp(-3.1 * dt);
      p.inertiaVy *= Math.exp(-3.1 * dt);
      if (Math.abs(p.inertiaVx) < 1) p.inertiaVx = 0;
      if (Math.abs(p.inertiaVy) < 1) p.inertiaVy = 0;
   });

   const sampleDelayedPointer = useCallback((targetMs) => {
      const hist = pointerRef.current.history;
      if (hist.length === 0) return null;
      for (let i = hist.length - 1; i >= 0; i--) {
         if (hist[i].t <= targetMs) return hist[i];
      }
      return hist[0];
   }, []);

   const recordPointerSample = useCallback((clientX, clientY) => {
      const now = performance.now();
      const p = pointerRef.current;
      if (!p.cachedRect && stageRef.current) {
         p.cachedRect = stageRef.current.getBoundingClientRect();
      }
      const dt = p.lastTime ? Math.max(4, now - p.lastTime) / 1000 : 0.016;
      const instVx = p.lastTime ? (clientX - p.lastX) / dt : 0;
      const instVy = p.lastTime ? (clientY - p.lastY) / dt : 0;

      p.vx = clamp(p.vx * 0.65 + instVx * 0.35, -1800, 1800);
      p.vy = clamp(p.vy * 0.65 + instVy * 0.35, -1800, 1800);
      p.x = clientX;
      p.y = clientY;
      p.lastX = clientX;
      p.lastY = clientY;
      p.lastTime = now;
      p.now = now;

      p.history.push({ t: now, x: clientX, y: clientY, vx: p.vx, vy: p.vy });
      if (p.history.length > 36) {
         p.history.shift();
      }
   }, []);

   const handleSectionPointerDown = useCallback(
      (e) => {
         if (reducedMotion) return;
         const p = pointerRef.current;
         if (stageRef.current) {
            p.cachedRect = stageRef.current.getBoundingClientRect();
         }
         p.active = true;
         p.isTouchDragging = e.pointerType !== 'mouse';
         p.dragged = false;
         p.downX = e.clientX;
         p.downY = e.clientY;
         p.lastX = e.clientX;
         p.lastY = e.clientY;
         p.lastTime = performance.now();
         p.vx = 0;
         p.vy = 0;
         p.inertiaVx = 0;
         p.inertiaVy = 0;
         recordPointerSample(e.clientX, e.clientY);
      },
      [reducedMotion, recordPointerSample]
   );

   const handleSectionPointerMove = useCallback(
      (e) => {
         if (reducedMotion) return;
         const p = pointerRef.current;
         if (e.pointerType !== 'mouse' && !p.active) return;
         if (!p.active) {
            if (stageRef.current) {
               p.cachedRect = stageRef.current.getBoundingClientRect();
            }
            p.active = true;
            p.lastX = e.clientX;
            p.lastY = e.clientY;
            p.lastTime = performance.now();
         }
         if (e.pointerType !== 'mouse' && Math.hypot(e.clientX - p.downX, e.clientY - p.downY) > 10) {
            p.dragged = true;
         }
         recordPointerSample(e.clientX, e.clientY);
      },
      [reducedMotion, recordPointerSample]
   );

   const handleSectionPointerEnd = useCallback((e) => {
      const p = pointerRef.current;
      if (e.pointerType !== 'mouse') {
         p.inertiaVx = clamp(p.vx * 0.85, -1400, 1400);
         p.inertiaVy = clamp(p.vy * 0.85, -1400, 1400);
      }
      p.active = false;
      p.isTouchDragging = false;
      p.vx = 0;
      p.vy = 0;
      p.lastTime = 0;
   }, []);

   const heroItems = useMemo(
      () =>
         HERO_GARMENT_SLOTS.map((slot) => ({
            ...slot,
            href: resolveSlotHref(slot, products)
         })),
      [products]
   );

   const activeItem = useMemo(
      () => heroItems.find((it) => it.key === activeId) || null,
      [heroItems, activeId]
   );

   const activeCenterX = activeItem
      ? isMobileViewport
         ? activeItem.mobileCenterX
         : activeItem.centerX
      : null;

   const handleHoverStart = useCallback((key) => {
      setActiveId(key);
   }, []);

   const handleHoverEnd = useCallback((key) => {
      setActiveId((prev) => (prev === key ? null : prev));
   }, []);

   const handleActivateGarment = useCallback(
      (e, item) => {
         if (pointerRef.current.dragged) {
            e.preventDefault();
            pointerRef.current.dragged = false;
            return;
         }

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
         onPointerDown={handleSectionPointerDown}
         onPointerMove={handleSectionPointerMove}
         onPointerUp={handleSectionPointerEnd}
         onPointerCancel={handleSectionPointerEnd}
         onPointerLeave={handleSectionPointerEnd}
         onClick={(e) => {
            if (e.target === sectionRef.current) setActiveId(null);
         }}
         className="ls-editorial-hero relative w-full bg-[#FFFFFF] overflow-hidden select-none touch-pan-y min-h-[54svh] sm:min-h-[78svh] lg:min-h-[calc(100svh-90px)] flex flex-col items-center justify-center px-2 sm:px-6 lg:px-8 py-8 sm:py-8 lg:py-9 border-b border-black/10 transition-colors duration-300"
      >
         <div className="relative w-full max-w-[1320px] mx-auto flex flex-col items-center justify-center">
            {/* Editorial Motto & Interactive Garment Stage */}
            <div className="relative w-full flex flex-col items-center justify-center">
               <h1
                  className="w-full flex flex-col items-center text-center uppercase pointer-events-none select-none"
                  style={{ fontFamily: "'Anton', 'Impact', 'Arial Narrow', sans-serif" }}
               >
                  <span className="visually-hidden">Latest Smart Clothing — </span>
                  <Motion.span style={{ x: makeItX, opacity: heroFade }} className="block overflow-hidden w-full leading-[0.82]">
                     <Motion.span
                        initial={reducedMotion ? { y: '0%' } : { y: '108%' }}
                        animate={{ y: '0%' }}
                        transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
                        className="ls-editorial-make-it block text-[#7A7A7A] font-normal tracking-[-0.02em] text-[24vw] sm:text-[18.5vw] lg:text-[clamp(7.5rem,14vw,12.5rem)]"
                     >
                        MAKE IT
                     </Motion.span>
                  </Motion.span>

                  {/* Center corridor with generous space for larger, lowered mobile garments */}
                  <span aria-hidden="true" className="block h-[30vw] sm:h-[22.5vw] lg:h-[14.5rem]" />

                  <Motion.span style={{ x: yoursX, opacity: heroFade }} className="block overflow-hidden w-full leading-[0.82]">
                     <Motion.span
                        initial={reducedMotion ? { y: '0%' } : { y: '108%' }}
                        animate={{ y: '0%' }}
                        transition={{ delay: 0.18, duration: 0.76, ease: [0.16, 1, 0.3, 1] }}
                        className="ls-editorial-yours block text-[#D5D5D5] font-normal tracking-[-0.02em] text-[24vw] sm:text-[18.5vw] lg:text-[clamp(7.5rem,14vw,12.5rem)]"
                     >
                        YOURS.
                     </Motion.span>
                  </Motion.span>
               </h1>

               {/* Floating 6-Piece Liquid Physics Stage (static natural overlap prevents pop-through) */}
               <Motion.div style={{ y: stageY }} className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div
                     ref={stageRef}
                     className="relative w-full max-w-[1180px] h-full pointer-events-auto"
                  >
                     {heroItems.map((item, idx) => (
                        <HeroFloatingGarment
                           key={item.key}
                           item={item}
                           index={idx}
                           stageRef={stageRef}
                           pointerRef={pointerRef}
                           sampleDelayedPointer={sampleDelayedPointer}
                           activeId={activeId}
                           activeCenterX={activeCenterX}
                           clickedId={clickedId}
                           isMobileViewport={isMobileViewport}
                           reducedMotion={Boolean(reducedMotion)}
                           imagesReady={imagesReady}
                           onHoverStart={handleHoverStart}
                           onHoverEnd={handleHoverEnd}
                           onActivate={handleActivateGarment}
                        />
                     ))}
                  </div>
               </Motion.div>

               {/* Always-on-top boxed category badge overlay so back items reveal labels cleanly without z-index popping */}
               <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-[70]">
                  <div className="relative w-full max-w-[1180px] h-full">
                     <AnimatePresence>
                        {activeItem && (
                           <CategoryPointerLabel
                              key={activeItem.key}
                              item={activeItem}
                              isMobileViewport={isMobileViewport}
                           />
                        )}
                     </AnimatePresence>
                  </div>
               </div>
            </div>

            {/* Direct CTA anchored crisply below "YOURS." */}
            <Motion.div
               initial={reducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
               animate={{ opacity: 1, y: 0 }}
               transition={{ delay: reducedMotion ? 0 : 0.95, duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
               className="relative z-40 mt-5 sm:mt-6 flex justify-center"
            >
               <Magnetic>
               <Link
                  to="/products"
                  className="ls-hero-shop-btn group inline-flex items-center gap-3 px-7 py-3.5 text-xs font-bold uppercase tracking-[0.2em] border transition-colors duration-300"
               >
                  <span>Shop Collection</span>
                  <ArrowRight size={14} className="transition-transform duration-300 group-hover:translate-x-1" />
               </Link>
               </Magnetic>
            </Motion.div>
         </div>
      </section>
   );
}

export default HeroEditorialShowcase;
