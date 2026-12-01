import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import * as THREE from 'three';
import { useNavigate } from 'react-router-dom';
import { motion as Motion } from 'framer-motion';
import {
   ChevronLeft,
   ChevronRight,
   ArrowUpRight,
   RotateCw,
   Rotate3d,
   Plus,
   Check
} from 'lucide-react';
import { buildShowroomGarments } from './HeroGarmentModels';
import { HeroFallbackShowroom } from './HeroFallbackShowroom';
import { useCart } from '../../context/CartContext';
import { cn } from '../../utils/cn';

const GARMENT_SPACES = 2.65;
const DEFAULT_INDEX = 2; // Let With The Flow 3D Tank center stage

function canUseWebGL() {
   try {
      const canvas = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')));
   } catch {
      return false;
   }
}

export default function Hero3DShowroom({ products = [] }) {
   const navigate = useNavigate();
   const { addToCart } = useCart();
   const mountRef = useRef(null);
   const containerRef = useRef(null);

   const [webglOk, setWebglOk] = useState(() => canUseWebGL());
   const [activeIndex, setActiveIndex] = useState(DEFAULT_INDEX);
   const [isBackView, setIsBackView] = useState(false);
   const [autoSpin, setAutoSpin] = useState(false);
   const [interactionMode, setInteractionMode] = useState('rotate'); // 'rotate' | 'rail'
   const [isDraggingUI, setIsDraggingUI] = useState(false);
   const [dragKindUI, setDragKindUI] = useState('spin');
   const [quickAddedId, setQuickAddedId] = useState('');

   const showroomCatalog = useMemo(() => {
      const findMatch = (targetCategory, keywords) => {
         const catLower = targetCategory.toLowerCase();
         let found = products.find((p) =>
            keywords.some((kw) => (p.name || '').toLowerCase().includes(kw))
         );
         if (!found) {
            found = products.find((p) =>
               p.categories?.some((c) => c.name?.toLowerCase() === catLower) ||
               p.category?.name?.toLowerCase() === catLower
            );
         }
         if (found) {
            return {
               product: found,
               productId: found._id,
               title: found.name,
               image: found.images?.[0],
               href: `/products/${found._id}`
            };
         }
         return {
            product: null,
            productId: null,
            href: `/products?category=${encodeURIComponent(catLower)}`
         };
      };

      return [
         { id: 'tee', defaultTitle: 'Obsidian 320GSM Boxy Tee', category: 'T-Shirts', tag: '320GSM Cotton', fallbackImg: '/images/products/tee-black.jpg', ...findMatch('T-Shirts', ['boxy tee', 'obsidian 320gsm']) },
         { id: 'shirt', defaultTitle: 'Atelier Camp-Collar Overshirt', category: 'Shirts', tag: 'Japanese Twill', fallbackImg: '/images/products/shirt-bone.svg', ...findMatch('Shirts', ['overshirt', 'camp-collar']) },
         { id: 'tank', defaultTitle: 'Let With The Flow Acid-Wash Tank', category: 'Tanks', tag: 'Interactive 3D Model', fallbackImg: '/images/products/flow-tank-front.svg', ...findMatch('T-Shirts', ['flow', 'tank', 'sleeveless']) },
         { id: 'hoodie', defaultTitle: 'Crimson Signature Fleece Hoodie', category: 'Hoodies', tag: '480GSM Fleece', fallbackImg: '/images/products/hoodie-crimson.jpg', ...findMatch('Hoodies', ['hoodie', 'fleece']) },
         { id: 'jacket', defaultTitle: 'Stealth Technical Bomber Jacket', category: 'Jackets', tag: 'Outerwear', fallbackImg: '/images/products/jacket-black.svg', ...findMatch('Jackets', ['jacket', 'bomber']) },
         { id: 'polo', defaultTitle: 'Merino Blend Knit Polo', category: 'Polos', tag: 'Fine Knit', fallbackImg: '/images/products/polo-charcoal.svg', ...findMatch('Premium Polos', ['polo', 'knit']) }
      ].map((item) => ({
         ...item,
         title: item.title || item.defaultTitle,
         image: item.image || item.fallbackImg
      }));
   }, [products]);

   const itemCount = showroomCatalog.length;

   const stateRef = useRef({
      railX: DEFAULT_INDEX * GARMENT_SPACES,
      targetRailX: DEFAULT_INDEX * GARMENT_SPACES,
      activeIdx: DEFAULT_INDEX,
      spinY: 0,
      targetSpinY: 0,
      spinVelY: 0,
      tiltX: 0,
      targetTiltX: 0,
      autoSpin: false,
      mode: 'rotate',
      isDragging: false,
      dragType: 'spin', // 'spin' | 'rail'
      dragAxisLocked: null,
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
      dragDistance: 0,
      hoverX: 0,
      hoverY: 0,
      isVisible: true,
      reducedMotion: false
   });

   useEffect(() => {
      stateRef.current.autoSpin = autoSpin;
   }, [autoSpin]);

   useEffect(() => {
      stateRef.current.mode = interactionMode;
   }, [interactionMode]);

   const selectIndex = useCallback((idx) => {
      const clamped = Math.max(0, Math.min(itemCount - 1, idx));
      stateRef.current.activeIdx = clamped;
      stateRef.current.targetRailX = clamped * GARMENT_SPACES;
      stateRef.current.targetSpinY = 0;
      stateRef.current.spinVelY = 0;
      stateRef.current.targetTiltX = 0;
      setIsBackView(false);
      setActiveIndex(clamped);
   }, [itemCount]);

   const stepIndex = useCallback((delta) => {
      const next = (stateRef.current.activeIdx + delta + itemCount) % itemCount;
      selectIndex(next);
   }, [selectIndex, itemCount]);

   const toggleBackView = useCallback(() => {
      setAutoSpin(false);
      stateRef.current.spinVelY = 0;
      setIsBackView((prev) => {
         const next = !prev;
         const twoPi = Math.PI * 2;
         const baseTurns = Math.round(stateRef.current.targetSpinY / twoPi) * twoPi;
         stateRef.current.targetSpinY = next ? baseTurns + Math.PI : baseTurns;
         return next;
      });
   }, []);

   const toggleAutoSpin = useCallback(() => {
      setAutoSpin((prev) => !prev);
   }, []);

   const rotateByStep = useCallback((radians) => {
      setAutoSpin(false);
      stateRef.current.targetSpinY += radians;
      const norm = ((stateRef.current.targetSpinY % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      setIsBackView(norm > Math.PI * 0.5 && norm < Math.PI * 1.5);
   }, []);

   const handleNavigateToGarment = useCallback((item) => {
      navigate(item.href);
   }, [navigate]);

   const handleQuickAddActive = async (item) => {
      if (!item?.product) {
         navigate(item.href);
         return;
      }
      const sizes = item.product.sizes || ['M'];
      const defaultSize = sizes.includes('M') ? 'M' : sizes[0];
      const defaultColor = item.product.colors?.[0] || 'Charcoal';
      await addToCart(item.product, 1, defaultSize, defaultColor, { openDrawer: true });
      setQuickAddedId(item.id);
      setTimeout(() => setQuickAddedId(''), 1800);
   };

   useEffect(() => {
      if (!webglOk || !mountRef.current || !containerRef.current) return;

      const mount = mountRef.current;
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      stateRef.current.reducedMotion = prefersReducedMotion;

      let renderer;
      try {
         renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: true,
            powerPreference: 'high-performance'
         });
      } catch {
         requestAnimationFrame(() => setWebglOk(false));
         return;
      }

      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(mount.clientWidth, mount.clientHeight);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.28;
      mount.innerHTML = '';
      mount.appendChild(renderer.domElement);

      const scene = new THREE.Scene();

      const camera = new THREE.PerspectiveCamera(36, mount.clientWidth / mount.clientHeight, 0.1, 45);
      const updateCameraForViewport = () => {
         const w = mount.clientWidth || window.innerWidth;
         const h = mount.clientHeight || window.innerHeight;
         camera.aspect = w / h;
         camera.position.set(0, 0.22, w < 640 ? 5.95 : w < 1024 ? 5.35 : 4.85);
         camera.updateProjectionMatrix();
         renderer.setSize(w, h);
      };
      updateCameraForViewport();

      // Studio boutique lighting tuned for dark charcoal textiles & sculpted matte hangers
      const ambient = new THREE.AmbientLight(0xffffff, 0.92);
      scene.add(ambient);

      const keyLight = new THREE.DirectionalLight(0xfff9f3, 2.25);
      keyLight.position.set(2.4, 4.4, 4.4);
      scene.add(keyLight);

      const fillLight = new THREE.DirectionalLight(0xdbe2f4, 1.15);
      fillLight.position.set(-4.0, 1.6, 3.2);
      scene.add(fillLight);

      const frontSoftLight = new THREE.DirectionalLight(0xffffff, 0.72);
      frontSoftLight.position.set(0, -0.3, 4.5);
      scene.add(frontSoftLight);

      const rimLight = new THREE.SpotLight(0xeef2ff, 3.2, 16, Math.PI / 3.4, 0.7, 1.1);
      rimLight.position.set(0, 2.9, -2.7);
      scene.add(rimLight);

      const focusSpot = new THREE.SpotLight(0xffffff, 5.6, 13, Math.PI / 4.8, 0.58, 1.0);
      focusSpot.position.set(0, 3.5, 2.9);
      scene.add(focusSpot);

      // Endless horizontal brushed-steel hanging rail spanning infinitely beyond viewport edges
      const railGroup = new THREE.Group();
      const steelMat = new THREE.MeshStandardMaterial({ color: 0xb4b6be, metalness: 0.9, roughness: 0.22 });

      const railBar = new THREE.Mesh(
         new THREE.CylinderGeometry(0.024, 0.024, 180, 24),
         steelMat
      );
      railBar.rotation.z = Math.PI / 2;
      railBar.position.set(0, 1.48, 0);
      scene.add(railBar);

      const garments = buildShowroomGarments();
      garments.forEach((g, idx) => {
         g.group.position.set(idx * GARMENT_SPACES, 1.48, 0);
         railGroup.add(g.group);
      });
      scene.add(railGroup);

      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();

      const onPointerDown = (e) => {
         const rect = renderer.domElement.getBoundingClientRect();
         pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
         pointer.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
         raycaster.setFromCamera(pointer, camera);

         const activeGarment = garments[stateRef.current.activeIdx];
         const hitsActive = activeGarment
            ? raycaster.intersectObject(activeGarment.group, true).length > 0
            : false;

         const chosenDragType =
            stateRef.current.mode === 'rail'
               ? 'rail'
               : (hitsActive || stateRef.current.mode === 'rotate')
                  ? 'spin'
                  : 'rail';

         stateRef.current.dragType = chosenDragType;
         stateRef.current.isDragging = true;
         stateRef.current.dragAxisLocked = null;
         stateRef.current.startX = e.clientX;
         stateRef.current.startY = e.clientY;
         stateRef.current.lastX = e.clientX;
         stateRef.current.lastY = e.clientY;
         stateRef.current.dragDistance = 0;

         if (chosenDragType === 'spin') {
            stateRef.current.spinVelY = 0;
         }

         setDragKindUI(chosenDragType);
         setIsDraggingUI(true);
      };

      const onPointerMove = (e) => {
         const rect = renderer.domElement.getBoundingClientRect();
         stateRef.current.hoverX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
         stateRef.current.hoverY = -(((e.clientY - rect.top) / rect.height) * 2 - 1);

         if (!stateRef.current.isDragging) return;

         const dxTotal = Math.abs(e.clientX - stateRef.current.startX);
         const dyTotal = Math.abs(e.clientY - stateRef.current.startY);

         if (!stateRef.current.dragAxisLocked && (dxTotal > 6 || dyTotal > 6)) {
            stateRef.current.dragAxisLocked = dxTotal >= dyTotal ? 'x' : 'y';
         }

         const dx = e.clientX - stateRef.current.lastX;
         const dy = e.clientY - stateRef.current.lastY;
         stateRef.current.lastX = e.clientX;
         stateRef.current.lastY = e.clientY;
         stateRef.current.dragDistance += Math.abs(dx) + Math.abs(dy);

         if (stateRef.current.dragType === 'spin') {
            // 360° interactive spin with horizontal drag & subtle vertical inspection tilt
            const spinSensitivity = mount.clientWidth < 640 ? 0.016 : 0.013;
            const deltaYaw = dx * spinSensitivity;
            stateRef.current.targetSpinY += deltaYaw;
            stateRef.current.spinVelY = deltaYaw * 48;

            if (stateRef.current.dragAxisLocked === 'x') {
               stateRef.current.targetTiltX = THREE.MathUtils.clamp(
                  stateRef.current.targetTiltX + dy * 0.004,
                  -0.22,
                  0.22
               );
            }
            return;
         }

         if (stateRef.current.dragAxisLocked === 'y') return;

         const sensitivity = mount.clientWidth < 640 ? 0.011 : 0.0085;
         const nextTarget = THREE.MathUtils.clamp(
            stateRef.current.targetRailX - dx * sensitivity,
            -0.35,
            (garments.length - 1) * GARMENT_SPACES + 0.35
         );
         stateRef.current.targetRailX = nextTarget;
      };

      const onPointerUp = (e) => {
         if (!stateRef.current.isDragging) return;
         const wasTap = stateRef.current.dragDistance < 10;
         const finishedDragType = stateRef.current.dragType;
         stateRef.current.isDragging = false;
         stateRef.current.dragAxisLocked = null;
         stateRef.current.targetTiltX = 0;
         setIsDraggingUI(false);

         if (wasTap) {
            const rect = renderer.domElement.getBoundingClientRect();
            pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
            pointer.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
            raycaster.setFromCamera(pointer, camera);

            const hits = raycaster.intersectObjects(railGroup.children, true);
            const hitWithId = hits.find((h) => h.object?.userData?.garmentId);
            if (hitWithId) {
               const hitIdx = garments.findIndex((g) => g.id === hitWithId.object.userData.garmentId);
               if (hitIdx !== -1) {
                  if (hitIdx === stateRef.current.activeIdx) {
                     const targetItem = showroomCatalog[hitIdx];
                     if (targetItem) navigate(targetItem.href);
                  } else {
                     selectIndex(hitIdx);
                  }
                  return;
               }
            }
         }

         if (finishedDragType === 'rail') {
            const snapped = Math.round(stateRef.current.targetRailX / GARMENT_SPACES);
            selectIndex(THREE.MathUtils.clamp(snapped, 0, garments.length - 1));
         } else {
            const norm = ((stateRef.current.targetSpinY % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
            setIsBackView(norm > Math.PI * 0.5 && norm < Math.PI * 1.5);
         }
      };

      const dom = renderer.domElement;
      dom.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerUp);
      window.addEventListener('resize', updateCameraForViewport);

      const observer = new IntersectionObserver(
         ([entry]) => {
            stateRef.current.isVisible = entry.isIntersecting;
         },
         { threshold: 0.05 }
      );
      observer.observe(containerRef.current);

      let rafId = 0;
      let prevTime = performance.now();

      const animate = (now) => {
         rafId = requestAnimationFrame(animate);
         if (!stateRef.current.isVisible || document.hidden) return;

         const dt = Math.min(0.05, (now - prevTime) / 1000);
         prevTime = now;
         const st = stateRef.current;

         const prevRailX = st.railX;
         const stiffness = st.reducedMotion ? 0.35 : 0.12;
         st.railX += (st.targetRailX - st.railX) * stiffness;
         const railVelocity = (st.railX - prevRailX) / Math.max(dt, 0.008);
         railGroup.position.x = -st.railX;

         // Smooth 360° rotational inertia & optional turntable auto-spin
         if (!st.isDragging) {
            if (st.autoSpin && !st.reducedMotion) {
               st.targetSpinY += dt * 0.72;
            } else if (Math.abs(st.spinVelY) > 0.001) {
               st.targetSpinY += st.spinVelY * dt;
               st.spinVelY *= Math.exp(-3.4 * dt);
            }
         }
         st.spinY = THREE.MathUtils.lerp(st.spinY, st.targetSpinY, st.reducedMotion ? 0.4 : 0.14);
         st.tiltX = THREE.MathUtils.lerp(st.tiltX, st.targetTiltX, 0.12);

         garments.forEach((g, idx) => {
            const worldX = idx * GARMENT_SPACES - st.railX;
            const distFromCenter = Math.abs(worldX);
            const isActive = idx === st.activeIdx;

            const targetScale = isActive ? 1.1 : THREE.MathUtils.clamp(0.95 - distFromCenter * 0.06, 0.78, 0.9);
            g.group.scale.setScalar(THREE.MathUtils.lerp(g.group.scale.x, targetScale, 0.12));
            g.group.position.z = 0;

            if (!st.reducedMotion) {
               const swingForce = -railVelocity * 0.024 - g.physics.swingAngle * 24 - g.physics.swingVel * 4.2;
               g.physics.swingVel += swingForce * dt;
               g.physics.swingAngle = THREE.MathUtils.clamp(g.physics.swingAngle + g.physics.swingVel * dt, -0.26, 0.26);

               const idleSway = Math.sin(now * 0.0014 + idx * 1.4) * 0.012;
               g.group.rotation.z = g.physics.swingAngle + idleSway;

               if (isActive) {
                  const hoverNudge = !st.isDragging && !st.autoSpin ? st.hoverX * 0.16 : 0;
                  g.group.rotation.y = st.spinY + hoverNudge;
                  g.group.rotation.x = st.tiltX;
               } else {
                  g.group.rotation.y = THREE.MathUtils.lerp(g.group.rotation.y, 0, 0.1);
                  g.group.rotation.x = THREE.MathUtils.lerp(g.group.rotation.x, 0, 0.1);
               }
            } else {
               g.group.rotation.z = 0;
               g.group.rotation.y = isActive ? st.targetSpinY : 0;
               g.group.rotation.x = 0;
            }
         });

         renderer.render(scene, camera);
      };

      rafId = requestAnimationFrame(animate);

      return () => {
         cancelAnimationFrame(rafId);
         observer.disconnect();
         dom.removeEventListener('pointerdown', onPointerDown);
         window.removeEventListener('pointermove', onPointerMove);
         window.removeEventListener('pointerup', onPointerUp);
         window.removeEventListener('pointercancel', onPointerUp);
         window.removeEventListener('resize', updateCameraForViewport);
         renderer.dispose();
      };
   }, [webglOk, navigate, selectIndex, showroomCatalog]);

   const activeItem = showroomCatalog[activeIndex] || showroomCatalog[DEFAULT_INDEX];

   return (
      <section
         ref={containerRef}
         aria-label="Interactive 3D Clothing Showroom"
         className="relative w-full min-h-[calc(100dvh-10rem)] md:min-h-[86dvh] bg-[#141414] overflow-hidden flex flex-col justify-between border-b border-white/12 select-none"
      >
         {/* Soft Seamless Studio Stage Illumination fading into #1C1C1C */}
         <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
               background:
                  'radial-gradient(circle at 50% 42%, rgba(255,255,255,0.06) 0%, rgba(28,28,28,0) 64%), linear-gradient(to bottom, #141414 0%, #171717 65%, #1C1C1C 100%)'
            }}
         />

         {/* Oversized Editorial Backdrop Typography */}
         <div
            aria-hidden="true"
            className="absolute inset-0 flex items-center justify-center pointer-events-none px-4 text-center z-0 overflow-hidden"
         >
            <h1 className="font-black tracking-tighter leading-[0.88] text-white/[0.06] uppercase text-[clamp(3rem,10.5vw,9.2rem)] max-w-[14ch]">
               Wear your confidence<span className="text-[#D71920]/60">.</span>
            </h1>
         </div>

         {/* Minimal Flush Top Bar with Drag Mode Selector */}
         <div className="relative z-20 w-full px-3 sm:px-5 pt-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
               <span className="w-1.5 h-1.5 bg-[#D71920]" />
               <span className="text-[11px] font-medium uppercase tracking-[0.2em] text-white/65">
                  3D Showroom
               </span>
            </div>

            {webglOk && (
               <div className="flex items-center border border-white/12 bg-[#161616]/90 divide-x divide-white/12">
                  <button
                     type="button"
                     onClick={() => setInteractionMode('rotate')}
                     aria-pressed={interactionMode === 'rotate'}
                     className={cn(
                        "px-2.5 sm:px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider flex items-center gap-1.5 transition-colors",
                        interactionMode === 'rotate' ? "bg-white text-[#1C1C1C]" : "text-white/55 hover:text-white"
                     )}
                  >
                     <Rotate3d size={12} /> 360° Drag
                  </button>
                  <button
                     type="button"
                     onClick={() => setInteractionMode('rail')}
                     aria-pressed={interactionMode === 'rail'}
                     className={cn(
                        "px-2.5 sm:px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider transition-colors",
                        interactionMode === 'rail' ? "bg-white text-[#1C1C1C]" : "text-white/55 hover:text-white"
                     )}
                  >
                     Slide Rail
                  </button>
               </div>
            )}
         </div>

         {/* Main 3D Stage */}
         <div className="relative z-10 flex-1 w-full min-h-[300px] sm:min-h-[430px] flex items-center justify-center">
            {webglOk ? (
               <div
                  ref={mountRef}
                  role="region"
                  tabIndex={0}
                  aria-label="3D Garment Rack. Drag to rotate the garment 360 degrees. Use Left/Right arrows to switch items, A/D to rotate, R to flip, Enter to view item."
                  onKeyDown={(e) => {
                     if (e.key === 'ArrowLeft') { e.preventDefault(); stepIndex(-1); }
                     if (e.key === 'ArrowRight') { e.preventDefault(); stepIndex(1); }
                     if (e.key === 'a' || e.key === 'A') { e.preventDefault(); rotateByStep(-Math.PI / 4); }
                     if (e.key === 'd' || e.key === 'D') { e.preventDefault(); rotateByStep(Math.PI / 4); }
                     if (e.key === 'r' || e.key === 'R') { e.preventDefault(); toggleBackView(); }
                     if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleNavigateToGarment(activeItem);
                     }
                  }}
                  className={cn(
                     "w-full h-[40dvh] sm:h-[54dvh] md:h-[62dvh] touch-pan-y outline-none",
                     isDraggingUI
                        ? (dragKindUI === 'spin' ? "cursor-ew-resize" : "cursor-grabbing")
                        : "cursor-grab"
                  )}
               />
            ) : (
               <HeroFallbackShowroom
                  items={showroomCatalog}
                  onSelectProduct={handleNavigateToGarment}
               />
            )}
         </div>

         {/* Minimal Architectural Bottom Controls (Boxed, Zero Clutter) */}
         {webglOk && (
            <div className="relative z-20 w-full px-3 sm:px-5 pb-4 sm:pb-6 flex flex-col items-center gap-3">
               {/* Piece Selector Strip */}
               <div className="flex items-center gap-1 overflow-x-auto max-w-full no-scrollbar border-b border-white/10">
                  {showroomCatalog.map((item, idx) => {
                     const isCurrent = idx === activeIndex;
                     return (
                        <button
                           key={item.id}
                           type="button"
                           onClick={() => selectIndex(idx)}
                           aria-current={isCurrent ? 'true' : undefined}
                           className={cn(
                              "relative px-3 py-2 text-[11px] font-medium uppercase tracking-[0.12em] whitespace-nowrap transition-colors",
                              isCurrent ? "text-white" : "text-white/45 hover:text-white/80"
                           )}
                        >
                           {item.category}
                           {isCurrent && (
                              <Motion.span
                                 layoutId="heroRackActiveUnderline"
                                 transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                                 className="absolute inset-x-3 bottom-0 h-[1.5px] bg-[#D71920]"
                              />
                           )}
                        </button>
                     );
                  })}
               </div>

               {/* Boxed Control Dock */}
               <div className="w-full max-w-2xl bg-[#181818]/95 backdrop-blur-md border border-white/12 flex items-stretch divide-x divide-white/12">
                  <button
                     type="button"
                     onClick={() => stepIndex(-1)}
                     aria-label="Previous garment"
                     className="w-10 sm:w-12 bg-[#161616] hover:bg-[#222222] text-white/75 hover:text-white flex items-center justify-center shrink-0 transition-colors"
                  >
                     <ChevronLeft size={16} />
                  </button>

                  <button
                     type="button"
                     onClick={() => handleNavigateToGarment(activeItem)}
                     className="flex-1 min-w-0 px-3 sm:px-4 py-2.5 flex items-center gap-3 text-left hover:bg-[#1E1E1E] transition-colors"
                  >
                     <img
                        src={activeItem.image}
                        alt={activeItem.title}
                        className="hidden sm:block w-10 h-12 object-cover border border-white/10 shrink-0 bg-[#141414]"
                     />
                     <div className="min-w-0">
                        <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#D71920]">
                           {activeItem.tag}
                        </span>
                        <p className="text-xs sm:text-sm font-medium text-white truncate mt-0.5">
                           {activeItem.title}
                        </p>
                     </div>
                  </button>

                  {/* Continuous 360° Turntable Spin Toggle */}
                  <button
                     type="button"
                     onClick={toggleAutoSpin}
                     aria-pressed={autoSpin}
                     title="Auto rotate 360°"
                     className={cn(
                        "px-2.5 sm:px-3.5 text-[11px] font-medium uppercase tracking-wider flex items-center gap-1.5 shrink-0 transition-colors",
                        autoSpin
                           ? "bg-white text-[#1C1C1C]"
                           : "bg-[#161616] text-white/75 hover:text-white hover:bg-[#222222]"
                     )}
                  >
                     <Rotate3d size={13} className={cn(autoSpin && "animate-spin")} style={{ animationDuration: '4s' }} />
                     <span className="hidden sm:inline">360°</span>
                  </button>

                  {/* 180° Front/Back Flip Button */}
                  <button
                     type="button"
                     onClick={toggleBackView}
                     aria-pressed={isBackView}
                     title="Flip garment front / back"
                     className={cn(
                        "px-2.5 sm:px-3.5 text-[11px] font-medium uppercase tracking-wider flex items-center gap-1.5 shrink-0 transition-colors",
                        isBackView
                           ? "bg-white text-[#1C1C1C]"
                           : "bg-[#161616] text-white/75 hover:text-white hover:bg-[#222222]"
                     )}
                  >
                     <RotateCw size={13} className={cn("transition-transform duration-300", isBackView && "rotate-180")} />
                     <span className="hidden sm:inline">{isBackView ? 'Front' : 'Back'}</span>
                  </button>

                  {/* 1-Tap Quick Add from Hero */}
                  {activeItem.product && (
                     <button
                        type="button"
                        onClick={() => handleQuickAddActive(activeItem)}
                        aria-label={`Quick add ${activeItem.title}`}
                        className="px-3 sm:px-4 bg-[#161616] hover:bg-white hover:text-[#1C1C1C] text-white text-[11px] font-medium uppercase tracking-wider flex items-center gap-1 shrink-0 transition-colors"
                     >
                        {quickAddedId === activeItem.id ? (
                           <>
                              <Check size={13} className="text-[#D71920]" />
                              <span className="hidden xs:inline">Added</span>
                           </>
                        ) : (
                           <>
                              <Plus size={13} />
                              <span className="hidden xs:inline">Bag</span>
                           </>
                        )}
                     </button>
                  )}

                  {/* Open Piece Details */}
                  <button
                     type="button"
                     onClick={() => handleNavigateToGarment(activeItem)}
                     className="px-3 sm:px-5 bg-[#D71920] hover:bg-[#B8141A] text-white text-[11px] font-semibold uppercase tracking-[0.14em] flex items-center gap-1 shrink-0 transition-colors"
                  >
                     <span>View</span>
                     <ArrowUpRight size={14} />
                  </button>

                  <button
                     type="button"
                     onClick={() => stepIndex(1)}
                     aria-label="Next garment"
                     className="w-10 sm:w-12 bg-[#161616] hover:bg-[#222222] text-white/75 hover:text-white flex items-center justify-center shrink-0 transition-colors"
                  >
                     <ChevronRight size={16} />
                  </button>
               </div>
            </div>
         )}
      </section>
   );
}
