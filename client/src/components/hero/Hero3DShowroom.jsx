import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { useNavigate } from 'react-router-dom';
import { motion as Motion } from 'framer-motion';
import {
   ChevronLeft,
   ChevronRight,
   ArrowUpRight,
   Eye
} from 'lucide-react';
import { buildShowroomGarments } from './HeroGarmentModels';
import { HeroFallbackShowroom } from './HeroFallbackShowroom';
import { useTheme } from '../../context/ThemeContext';
import { cn } from '../../utils/cn';

const GARMENT_SPACES = 2.35;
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
   const { isWhiteMode } = useTheme();
   const mountRef = useRef(null);
   const containerRef = useRef(null);

   const [webglOk, setWebglOk] = useState(() => canUseWebGL());
   const [activeIndex, setActiveIndex] = useState(DEFAULT_INDEX);
   const [isDraggingUI, setIsDraggingUI] = useState(false);
   const [dragKindUI, setDragKindUI] = useState('spin');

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
         { id: 'shirt', defaultTitle: 'Grey Pinstripe Tailored Shirt', category: 'Shirts', tag: 'Tailored Poplin', fallbackImg: '/images/products/shirt-pinstripe-front.jpg', ...findMatch('Shirts', ['pinstripe', 'overshirt', 'camp-collar']) },
         { id: 'tank', defaultTitle: 'Let With The Flow Acid-Wash Tank', category: 'Tanks', tag: 'Signature Piece', fallbackImg: '/images/products/flow-tank-front.svg', ...findMatch('T-Shirts', ['flow', 'tank', 'sleeveless']) },
         { id: 'hoodie', defaultTitle: 'Crimson Signature Fleece Hoodie', category: 'Hoodies', tag: '480GSM Fleece', fallbackImg: '/images/products/hoodie-crimson.jpg', ...findMatch('Hoodies', ['hoodie', 'fleece']) },
         { id: 'jacket', defaultTitle: 'LA Varsity Contrast Bomber Jacket', category: 'Jackets', tag: 'Outerwear', fallbackImg: '/images/products/jacket-la-front.jpg', ...findMatch('Jackets', ['varsity', 'jacket', 'bomber']) },
         { id: 'polo', defaultTitle: 'Espresso Vertical-Stripe Knit Polo', category: 'Polos', tag: 'Fine Knit', fallbackImg: '/images/products/polo-espresso-front.jpg', ...findMatch('Premium Polos', ['espresso', 'ivory', 'polo', 'knit']) }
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

   const selectIndex = useCallback((idx) => {
      const clamped = Math.max(0, Math.min(itemCount - 1, idx));
      stateRef.current.activeIdx = clamped;
      stateRef.current.targetRailX = clamped * GARMENT_SPACES;
      stateRef.current.targetSpinY = 0;
      stateRef.current.spinVelY = 0;
      stateRef.current.targetTiltX = 0;
      setActiveIndex(clamped);
   }, [itemCount]);

   const stepIndex = useCallback((delta) => {
      const next = (stateRef.current.activeIdx + delta + itemCount) % itemCount;
      selectIndex(next);
   }, [selectIndex, itemCount]);

   const rotateByStep = useCallback((radians) => {
      stateRef.current.targetSpinY += radians;
   }, []);

   const handleNavigateToGarment = useCallback((item) => {
      navigate(item.href);
   }, [navigate]);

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
      renderer.toneMappingExposure = 0.94;
      renderer.shadowMap.enabled = false;
      mount.innerHTML = '';
      mount.appendChild(renderer.domElement);

      const scene = new THREE.Scene();

      // Studio PMREM reflection rig for realistic hardware & textile sheen (without shadows)
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const studioEnv = new RoomEnvironment();
      const envRenderTarget = pmremGenerator.fromScene(studioEnv, 0.045);
      scene.environment = envRenderTarget.texture;
      scene.environmentIntensity = 0.55;
      studioEnv.dispose();
      pmremGenerator.dispose();

      let baseCamZ = 3.85;
      let isMobileStage = false;
      const camera = new THREE.PerspectiveCamera(36, mount.clientWidth / mount.clientHeight, 0.1, 45);
      const updateCameraForViewport = () => {
         const w = mount.clientWidth || window.innerWidth;
         const h = mount.clientHeight || window.innerHeight;
         isMobileStage = w < 640;
         camera.aspect = w / h;
         baseCamZ = isMobileStage ? 4.65 : w < 1024 ? 4.15 : 3.78;
         camera.position.set(0, 0.44, baseCamZ);
         camera.updateProjectionMatrix();
         renderer.setSize(w, h);
      };
      updateCameraForViewport();

      // Studio softbox lighting (shadow-free)
      const hemi = new THREE.HemisphereLight(0xf6f7fb, 0x161618, 0.46);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xfff5e8, 1.45);
      keyLight.position.set(3.4, 4.6, 3.8);
      scene.add(keyLight);

      const fillLight = new THREE.DirectionalLight(0xbcc6d6, 0.46);
      fillLight.position.set(-4.2, 1.4, 2.8);
      scene.add(fillLight);

      const rimLight = new THREE.SpotLight(0xdce5f5, 1.25, 16, Math.PI / 3.0, 0.8, 1.1);
      rimLight.position.set(0, 2.8, -3.4);
      scene.add(rimLight);

      const focusSpot = new THREE.SpotLight(0xffffff, 2.05, 14, Math.PI / 4.2, 0.85, 1.0);
      focusSpot.position.set(0, 3.8, 2.5);
      scene.add(focusSpot);

      // Endless horizontal brushed platinum-silver hanging rail suited to both White & Red modes
      const railGroup = new THREE.Group();
      const silverRailMat = new THREE.MeshStandardMaterial({
         color: 0xd4d8e0,
         metalness: 0.90,
         roughness: 0.20,
         envMapIntensity: 1.25
      });

      const railBar = new THREE.Mesh(
         new THREE.CylinderGeometry(0.025, 0.025, 180, 24),
         silverRailMat
      );
      railBar.rotation.z = Math.PI / 2;
      railBar.position.set(0, 1.56, 0);
      scene.add(railBar);

      const garments = buildShowroomGarments();
      garments.forEach((g, idx) => {
         g.group.position.set(idx * GARMENT_SPACES, 1.56, 0);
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

         const chosenDragType = hitsActive ? 'spin' : 'rail';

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

         if (!st.isDragging && Math.abs(st.spinVelY) > 0.001) {
            st.targetSpinY += st.spinVelY * dt;
            st.spinVelY *= Math.exp(-3.4 * dt);
         } else if (!st.isDragging && !st.reducedMotion) {
            // Very slow continuous rotation & breeze poise when idle
            st.targetSpinY += dt * 0.105;
         }
         st.spinY = THREE.MathUtils.lerp(st.spinY, st.targetSpinY, st.reducedMotion ? 0.4 : 0.14);
         st.tiltX = THREE.MathUtils.lerp(st.tiltX, st.targetTiltX, 0.12);

         garments.forEach((g, idx) => {
            const worldX = idx * GARMENT_SPACES - st.railX;
            const distFromCenter = Math.abs(worldX);
            const isActive = idx === st.activeIdx;

            const activeScale = isMobileStage ? 1.05 : 1.18;
            const idleBase = isMobileStage ? 0.86 : 0.94;
            const idleMin = 0.72;
            const idleMax = isMobileStage ? 0.82 : 0.90;
            const targetScale = isActive ? activeScale : THREE.MathUtils.clamp(idleBase - distFromCenter * 0.05, idleMin, idleMax);
            g.group.scale.setScalar(THREE.MathUtils.lerp(g.group.scale.x, targetScale, 0.12));
            g.group.position.z = 0;

            if (!st.reducedMotion) {
               const swingForce = -railVelocity * 0.024 - g.physics.swingAngle * 24 - g.physics.swingVel * 4.2;
               g.physics.swingVel += swingForce * dt;
               g.physics.swingAngle = THREE.MathUtils.clamp(g.physics.swingAngle + g.physics.swingVel * dt, -0.26, 0.26);

               const idleSway = Math.sin(now * 0.0014 + idx * 1.4) * 0.018 + Math.sin(now * 0.0023 + idx * 0.8) * 0.006;
               g.group.rotation.z = g.physics.swingAngle + idleSway;

               if (isActive) {
                  const hoverNudge = !st.isDragging ? st.hoverX * 0.16 : 0;
                  g.group.rotation.y = st.spinY + hoverNudge;
                  g.group.rotation.x = st.tiltX;
               } else {
                  const neighborTurn = Math.sin(now * 0.00045 + idx * 1.2) * 0.14;
                  g.group.rotation.y = THREE.MathUtils.lerp(g.group.rotation.y, neighborTurn, 0.06);
                  g.group.rotation.x = THREE.MathUtils.lerp(g.group.rotation.x, 0, 0.1);
               }

               // Feed instantaneous rotational + linear velocity to GPU cloth wave shader
               const instRotVel = (g.group.rotation.y - g.physics.prevRotY) / Math.max(dt, 0.008);
               g.physics.prevRotY = g.group.rotation.y;
               g.physics.smoothSpinVel = THREE.MathUtils.lerp(g.physics.smoothSpinVel, instRotVel, 0.22);
               if (g.clothUniform) {
                  const motionEnergy = Math.min(1.0, Math.abs(g.physics.smoothSpinVel) * 0.2 + Math.abs(railVelocity) * 0.25);
                  g.clothUniform.value.set(g.physics.smoothSpinVel, railVelocity, now * 0.001, motionEnergy);
               }
            } else {
               g.group.rotation.z = 0;
               g.group.rotation.y = isActive ? st.targetSpinY : 0;
               g.group.rotation.x = 0;
               if (g.clothUniform) g.clothUniform.value.set(0, 0, 0, 0);
            }
         });

         if (!st.reducedMotion) {
            const targetCamX = !st.isDragging ? st.hoverX * 0.14 : 0;
            const targetCamY = 0.44 + (!st.isDragging ? st.hoverY * 0.08 : 0);
            const targetCamZ = baseCamZ - (st.isDragging && st.dragType === 'spin' ? 0.16 : 0);
            camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetCamX, 0.06);
            camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetCamY, 0.06);
            camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetCamZ, 0.08);
            camera.lookAt(0, 0.44, 0);
         }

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
         envRenderTarget.dispose();
         renderer.dispose();
      };
   }, [webglOk, navigate, selectIndex, showroomCatalog]);

   const activeItem = showroomCatalog[activeIndex] || showroomCatalog[DEFAULT_INDEX];

   return (
      <section
         ref={containerRef}
         aria-label="Interactive 3D Clothing Showroom"
         className="relative w-full min-h-[60dvh] sm:min-h-[68dvh] md:min-h-[88dvh] bg-transparent overflow-hidden flex flex-col justify-between select-none transition-colors duration-300"
      >
         {/* Soft Seam-Free Vignette Blending Smoothly into Page Flow */}
         <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
               background: isWhiteMode
                  ? 'radial-gradient(circle at 50% 42%, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0) 68%), linear-gradient(to bottom, transparent 78%, rgba(255,255,255,0.45) 100%)'
                  : 'radial-gradient(circle at 50% 42%, rgba(75,2,4,0.22) 0%, rgba(78,0,2,0) 68%), linear-gradient(to bottom, transparent 78%, rgba(48,0,2,0.34) 100%)'
            }}
         />

         {/* Oversized Monumental Editorial Backdrop Typography */}
         <div
            aria-hidden="true"
            className="absolute inset-0 flex items-center justify-center pointer-events-none px-1.5 sm:px-6 text-center z-0 overflow-hidden"
         >
            <h1
               className={cn(
                  "font-black tracking-tighter leading-[0.80] uppercase text-[clamp(3.9rem,20.8vw,6.5rem)] sm:text-[clamp(4.4rem,16vw,14.8rem)] max-w-[7.8ch] sm:max-w-[10ch]",
                  isWhiteMode ? "text-[#141414]/[0.08]" : "text-white/[0.16]"
               )}
            >
               Make it yours<span className="text-[#E53935]">.</span>
            </h1>
         </div>

         {/* Main 3D Stage */}
         <div className="relative z-10 flex-1 w-full min-h-[295px] sm:min-h-[380px] md:min-h-[480px] flex items-center justify-center pt-1.5 sm:pt-4">
            {webglOk ? (
               <div
                  ref={mountRef}
                  role="region"
                  tabIndex={0}
                  aria-label="3D Garment Rack. Drag the active garment to rotate 360 degrees. Use Left/Right arrows to switch items, A/D to rotate, Enter to view item."
                  onKeyDown={(e) => {
                     if (e.key === 'ArrowLeft') { e.preventDefault(); stepIndex(-1); }
                     if (e.key === 'ArrowRight') { e.preventDefault(); stepIndex(1); }
                     if (e.key === 'a' || e.key === 'A') { e.preventDefault(); rotateByStep(-Math.PI / 4); }
                     if (e.key === 'd' || e.key === 'D') { e.preventDefault(); rotateByStep(Math.PI / 4); }
                     if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleNavigateToGarment(activeItem);
                     }
                  }}
                  className={cn(
                     "w-full h-[43dvh] min-h-[295px] sm:h-[52dvh] sm:min-h-[380px] md:h-[66dvh] md:min-h-[480px] touch-pan-y outline-none",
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

         {/* Minimal Boxed Bottom Controls */}
         {webglOk && (
            <Motion.div
               initial={{ opacity: 0, y: 18 }}
               animate={{ opacity: 1, y: 0 }}
               transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
               className="relative z-20 w-full px-3 sm:px-5 pb-3 sm:pb-6 flex flex-col items-center gap-2 sm:gap-3"
            >
               <div className="flex items-center gap-1 overflow-x-auto max-w-full no-scrollbar border-b">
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
                              isCurrent
                                 ? (isWhiteMode ? "text-[#141414]" : "text-white")
                                 : (isWhiteMode ? "text-[#141414]/45 hover:text-[#141414]/80" : "text-white/60 hover:text-white")
                           )}
                        >
                           {item.category}
                           {isCurrent && (
                              <Motion.span
                                 layoutId="heroRackActiveUnderline"
                                 transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                                 className="absolute inset-x-3 bottom-0 h-[1.5px] bg-[#E53935]"
                              />
                           )}
                        </button>
                     );
                  })}
               </div>

               {/* Clean Dock: Prev | Piece Info | View | Shop | Next */}
               <div
                  className={cn(
                     "w-full max-w-xl backdrop-blur-md border flex items-stretch divide-x",
                     isWhiteMode
                        ? "bg-white/90 border-black/15 divide-black/10"
                        : "bg-[#380002]/90 border-white/20 divide-white/15"
                  )}
               >
                  <button
                     type="button"
                     onClick={() => stepIndex(-1)}
                     aria-label="Previous garment"
                     className={cn(
                        "w-10 sm:w-12 flex items-center justify-center shrink-0 transition-colors",
                        isWhiteMode
                           ? "bg-white/60 hover:bg-black/5 text-[#141414]"
                           : "bg-[#2C0001]/85 hover:bg-white/10 text-white"
                     )}
                  >
                     <ChevronLeft size={16} />
                  </button>

                  <button
                     type="button"
                     onClick={() => handleNavigateToGarment(activeItem)}
                     className={cn(
                        "flex-1 min-w-0 px-3 sm:px-4 py-2.5 flex items-center gap-3 text-left transition-colors",
                        isWhiteMode ? "hover:bg-black/5" : "hover:bg-white/10"
                     )}
                  >
                     <img
                        src={activeItem.image}
                        alt={activeItem.title}
                        className={cn(
                           "hidden sm:block w-10 h-12 object-cover object-top border shrink-0",
                           isWhiteMode ? "border-black/15 bg-black/5" : "border-white/20 bg-black/20"
                        )}
                     />
                     <div className="min-w-0">
                        <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#E53935]">
                           {activeItem.tag}
                        </span>
                        <p className={cn(
                           "text-xs sm:text-sm font-medium truncate mt-0.5",
                           isWhiteMode ? "text-[#141414]" : "text-white"
                        )}>
                           {activeItem.title}
                        </p>
                     </div>
                  </button>

                  <button
                     type="button"
                     onClick={() => handleNavigateToGarment(activeItem)}
                     className={cn(
                        "px-3 sm:px-4 text-[11px] font-semibold uppercase tracking-[0.12em] flex items-center gap-1.5 shrink-0 transition-colors",
                        isWhiteMode
                           ? "bg-white/75 hover:bg-black/5 text-[#141414]"
                           : "bg-[#2C0001]/85 hover:bg-white/10 text-white"
                     )}
                  >
                     <Eye size={13} />
                     <span>View</span>
                  </button>

                  <button
                     type="button"
                     onClick={() => navigate('/products')}
                     className={cn(
                        "px-3.5 sm:px-5 text-[11px] font-semibold uppercase tracking-[0.14em] flex items-center gap-1 shrink-0 transition-colors",
                        isWhiteMode
                           ? "ls-keep-dark ls-keep-white bg-[#141414] hover:bg-black text-white"
                           : "bg-white hover:bg-white/90 text-[#4E0002]"
                     )}
                  >
                     <span>Shop</span>
                     <ArrowUpRight size={14} />
                  </button>

                  <button
                     type="button"
                     onClick={() => stepIndex(1)}
                     aria-label="Next garment"
                     className={cn(
                        "w-10 sm:w-12 flex items-center justify-center shrink-0 transition-colors",
                        isWhiteMode
                           ? "bg-white/60 hover:bg-black/5 text-[#141414]"
                           : "bg-[#2C0001]/85 hover:bg-white/10 text-white"
                     )}
                  >
                     <ChevronRight size={16} />
                  </button>
               </div>
            </Motion.div>
         )}
      </section>
   );
}
