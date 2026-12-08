import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { useNavigate } from 'react-router-dom';
import { motion as Motion } from 'framer-motion';
import {
   ChevronLeft,
   ChevronRight,
   ArrowUpRight
} from 'lucide-react';
import { buildShowroomGarments, SHOWROOM_GARMENT_SPECS } from './HeroGarmentModels';
import { HeroFallbackShowroom } from './HeroFallbackShowroom';
import { useTheme } from '../../context/ThemeContext';
import { toOptimizedImageSrc } from '../../utils/imageOptimizer';
import { cn } from '../../utils/cn';

const GARMENT_SPACES = 1.56;
const DEFAULT_INDEX = 2; // Boxy Tee center stage

function canUseWebGL() {
   try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      if (!gl) return false;
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return true;
   } catch {
      return false;
   }
}

export default function Hero3DShowroom({ products = [] }) {
   const navigate = useNavigate();
   const { isWhiteMode } = useTheme();
   const mountRef = useRef(null);
   const containerRef = useRef(null);
   const garmentsRef = useRef([]);

   const [webglOk, setWebglOk] = useState(() => canUseWebGL());
   const [activeIndex, setActiveIndex] = useState(DEFAULT_INDEX);
   const [isDraggingUI, setIsDraggingUI] = useState(false);
   const [dragKindUI, setDragKindUI] = useState('spin');

   const showroomCatalog = useMemo(() => {
      const findMatch = (targetCategory, keywords) => {
         const catLower = targetCategory.toLowerCase();
         let found = products.find((p) =>
            keywords.some(
               (kw) =>
                  (p.name || '').toLowerCase().includes(kw) ||
                  (p.productType || '').toLowerCase().includes(kw)
            )
         );
         if (!found) {
            found = products.find((p) =>
               p.categories?.some((c) => c.name?.toLowerCase() === catLower) ||
               p.category?.name?.toLowerCase() === catLower ||
               p.productType?.toLowerCase() === catLower
            );
         }
         if (found) {
            return {
               product: found,
               productId: found._id,
               title: found.name,
               image: toOptimizedImageSrc(found.images?.[0]),
               href: `/products/${found._id}`
            };
         }
         return {
            product: null,
            productId: null,
            href: `/products?category=${encodeURIComponent(catLower)}`
         };
      };

      return SHOWROOM_GARMENT_SPECS.map((spec) => {
         const matched = findMatch(spec.category, spec.keywords || []);
         return {
            ...spec,
            ...matched,
            title: matched.title || spec.defaultTitle,
            image: matched.image || spec.fallbackImg
         };
      });
   }, [products]);

   const itemCount = showroomCatalog.length;

   const stateRef = useRef({
      railX: DEFAULT_INDEX * GARMENT_SPACES,
      targetRailX: DEFAULT_INDEX * GARMENT_SPACES,
      railDragVel: 0,
      wheelAccum: 0,
      wheelLastEventAt: 0,
      wheelCooldownAt: 0,
      activeIdx: DEFAULT_INDEX,
      spinY: 0,
      targetSpinY: 0,
      spinVelY: 0,
      tiltX: 0,
      targetTiltX: 0,
      isDragging: false,
      dragType: 'spin',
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

   const ensureModelForIndex = useCallback((idx) => {
      const garments = garmentsRef.current;
      if (!garments?.length) return;
      garments[idx]?.ensureLoaded?.();
   }, []);

   const selectIndex = useCallback((idx) => {
      const clamped = Math.max(0, Math.min(itemCount - 1, idx));
      stateRef.current.activeIdx = clamped;
      stateRef.current.targetRailX = clamped * GARMENT_SPACES;
      stateRef.current.targetSpinY = 0;
      stateRef.current.spinVelY = 0;
      stateRef.current.targetTiltX = 0;
      setActiveIndex(clamped);
      ensureModelForIndex(clamped);
   }, [itemCount, ensureModelForIndex]);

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
      const container = containerRef.current;
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      stateRef.current.reducedMotion = prefersReducedMotion;

      let renderer;
      let envRenderTarget = null;
      let rafId = 0;
      let observer = null;
      let mountResizeObserver = null;
      let onContextLost = null;
      let cancelled = false;
      let prefetchTimer = 0;

      try {
         const maxDpr = window.innerWidth < 640 ? 2 : 2.25;
         renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: true,
            powerPreference: 'high-performance'
         });
         renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
         renderer.setSize(mount.clientWidth || window.innerWidth || 390, mount.clientHeight || 320, false);
         renderer.domElement.style.width = '100%';
         renderer.domElement.style.height = '100%';
         renderer.domElement.style.display = 'block';
         renderer.toneMapping = THREE.ACESFilmicToneMapping;
         renderer.toneMappingExposure = 0.88;
         renderer.shadowMap.enabled = false;
         mount.innerHTML = '';
         mount.appendChild(renderer.domElement);

         onContextLost = (ev) => {
            ev.preventDefault();
            cancelAnimationFrame(rafId);
            setWebglOk(false);
         };
         renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);
      } catch {
         requestAnimationFrame(() => setWebglOk(false));
         return;
      }

      const scene = new THREE.Scene();

      try {
         const pmremGenerator = new THREE.PMREMGenerator(renderer);
         const studioEnv = new RoomEnvironment();
         envRenderTarget = pmremGenerator.fromScene(studioEnv, 0.04);
         scene.environment = envRenderTarget.texture;
         scene.environmentIntensity = 0.24;
         studioEnv.dispose();
         pmremGenerator.dispose();
      } catch {
         // Continue cleanly on older Safari GPUs without PMREM
      }

      let baseCamZ = 3.85;
      let camLookY = 0.44;
      let isMobileStage = false;
      let lastCanvasW = 0;
      let lastCanvasH = 0;
      const camera = new THREE.PerspectiveCamera(35, mount.clientWidth / Math.max(1, mount.clientHeight), 0.1, 45);
      const updateCameraForViewport = (force = false) => {
         const w = mount.clientWidth || window.innerWidth;
         const h = mount.clientHeight || window.innerHeight;
         if (w <= 0 || h <= 0) return;
         // Ignore small vertical address-bar resizes during mobile scroll so WebGL backbuffer never flashes/glitches
         if (!force && lastCanvasW > 0 && Math.abs(w - lastCanvasW) < 2 && Math.abs(h - lastCanvasH) < 96) {
            return;
         }
         lastCanvasW = w;
         lastCanvasH = h;
         isMobileStage = w < 640;
         camera.fov = isMobileStage ? 39 : 35;
         camera.aspect = w / Math.max(1, h);
         baseCamZ = isMobileStage ? 3.72 : w < 1024 ? 3.85 : 3.45;
         camLookY = isMobileStage ? 0.34 : 0.52;
         if (force) {
            camera.position.set(0, camLookY, baseCamZ);
         }
         camera.updateProjectionMatrix();
         renderer.setSize(w, h, false);
         renderer.render(scene, camera);
      };
      updateCameraForViewport(true);

      // Dark cinematic chiaroscuro 4-point lighting: raking key + dramatic cool silhouette rim + low ambient shadow fill
      scene.add(new THREE.HemisphereLight(0xdce6fa, 0x090a0f, 0.22));

      const keyLight = new THREE.DirectionalLight(0xffe6c7, 2.55);
      keyLight.position.set(4.4, 4.0, 2.2);
      scene.add(keyLight);

      const coolRimLight = new THREE.DirectionalLight(0x9bb8f5, 1.85);
      coolRimLight.position.set(-4.4, 2.9, -3.8);
      scene.add(coolRimLight);

      const frontSubtleFill = new THREE.DirectionalLight(0xd8e2f5, 0.28);
      frontSubtleFill.position.set(-2.0, 0.8, 3.8);
      scene.add(frontSubtleFill);

      const topRimSpot = new THREE.SpotLight(0xffffff, 3.1, 16, Math.PI / 3.4, 0.72, 1.0);
      topRimSpot.position.set(0, 3.8, -3.4);
      scene.add(topRimSpot);

      const heroAccentSpot = new THREE.SpotLight(0xfff4e6, 1.1, 14, Math.PI / 3.6, 0.90, 1.05);
      heroAccentSpot.position.set(1.4, 2.5, 4.2);
      scene.add(heroAccentSpot);

      const railGroup = new THREE.Group();
      const silverRailMat = new THREE.MeshStandardMaterial({
         color: 0xd4d8e0,
         metalness: 0.90,
         roughness: 0.22,
         envMapIntensity: 1.15
      });

      const railBar = new THREE.Mesh(
         new THREE.CylinderGeometry(0.025, 0.025, 180, 18),
         silverRailMat
      );
      railBar.rotation.z = Math.PI / 2;
      railBar.position.set(0, 1.56, 0);
      scene.add(railBar);

      const maxAniso = renderer.capabilities?.getMaxAnisotropy?.() || 4;
      const garments = buildShowroomGarments({ maxAnisotropy: maxAniso });
      garmentsRef.current = garments;
      garments.forEach((g, idx) => {
         g.group.position.set(idx * GARMENT_SPACES, 1.56, 0);
         railGroup.add(g.group);
      });
      scene.add(railGroup);

      // Progressive bandwidth-conscious loading:
      // 1) Load active garment immediately (~165KB)
      // 2) Unless Data Saver is enabled, sequentially warm remaining models when browser is idle
      const activeFirst = garments[stateRef.current.activeIdx] || garments[DEFAULT_INDEX];
      const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
      const isConstrainedNetwork = Boolean(conn?.saveData || conn?.effectiveType === '2g' || conn?.effectiveType === 'slow-2g');

      activeFirst?.ensureLoaded?.().then(() => {
         if (cancelled || isConstrainedNetwork) return;
         const order = [];
         for (let offset = 1; offset < garments.length; offset++) {
            const right = stateRef.current.activeIdx + offset;
            const left = stateRef.current.activeIdx - offset;
            if (right < garments.length) order.push(right);
            if (left >= 0) order.push(left);
         }
         const loadNext = async () => {
            if (cancelled || order.length === 0) return;
            const nextIdx = order.shift();
            if (!garments[nextIdx]?.isLoaded?.()) {
               await garments[nextIdx]?.ensureLoaded?.();
            }
            if (!cancelled && order.length > 0) {
               prefetchTimer = window.setTimeout(loadNext, 180);
            }
         };
         if ('requestIdleCallback' in window) {
            window.requestIdleCallback(() => {
               if (!cancelled) loadNext();
            }, { timeout: 1500 });
         } else {
            prefetchTimer = window.setTimeout(loadNext, 350);
         }
      });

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
            const spinSensitivity = mount.clientWidth < 640 ? 0.011 : 0.0085;
            const deltaYaw = dx * spinSensitivity;
            stateRef.current.targetSpinY += deltaYaw;
            stateRef.current.spinVelY = deltaYaw * 24;

            if (stateRef.current.dragAxisLocked === 'x') {
               stateRef.current.targetTiltX = THREE.MathUtils.clamp(
                  stateRef.current.targetTiltX + dy * 0.0035,
                  -0.22,
                  0.22
               );
            }
            return;
         }

         if (stateRef.current.dragAxisLocked === 'y') return;

         const sensitivity = mount.clientWidth < 640 ? 0.0068 : 0.0052;
         const deltaRail = -dx * sensitivity;
         stateRef.current.railDragVel = THREE.MathUtils.lerp(stateRef.current.railDragVel, deltaRail * 26, 0.35);
         const nextTarget = THREE.MathUtils.clamp(
            stateRef.current.targetRailX + deltaRail,
            -0.35,
            (garments.length - 1) * GARMENT_SPACES + 0.35
         );
         stateRef.current.targetRailX = nextTarget;
      };

      const onPointerUp = (e) => {
         if (!stateRef.current.isDragging) return;
         const wasTap = stateRef.current.dragDistance < 10;
         const finishedDragType = stateRef.current.dragType;
         const releaseVel = stateRef.current.railDragVel;
         stateRef.current.isDragging = false;
         stateRef.current.dragAxisLocked = null;
         stateRef.current.targetTiltX = 0;
         stateRef.current.railDragVel = 0;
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
            const momentumTarget = stateRef.current.targetRailX + releaseVel * 0.055;
            const snapped = Math.round(momentumTarget / GARMENT_SPACES);
            selectIndex(THREE.MathUtils.clamp(snapped, 0, garments.length - 1));
         }
      };

      const onWheel = (e) => {
         // Passive listener keeps vertical page scrolling on compositor thread with 1-item-per-swipe pacing
         if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 8) return;
         const st = stateRef.current;
         const nowMs = performance.now();
         if (nowMs - st.wheelLastEventAt > 160) {
            st.wheelAccum = 0;
         }
         st.wheelLastEventAt = nowMs;
         if (nowMs < st.wheelCooldownAt) return;
         st.wheelAccum += e.deltaX;
         if (Math.abs(st.wheelAccum) >= 115) {
            const dir = st.wheelAccum > 0 ? 1 : -1;
            st.wheelAccum = 0;
            st.wheelCooldownAt = nowMs + 620;
            selectIndex(st.activeIdx + dir);
         }
      };

      const dom = renderer.domElement;
      dom.addEventListener('pointerdown', onPointerDown);
      dom.addEventListener('wheel', onWheel, { passive: true });
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerUp);
      window.addEventListener('resize', updateCameraForViewport);

      observer = new IntersectionObserver(
         ([entry]) => {
            stateRef.current.isVisible = entry.isIntersecting;
         },
         { rootMargin: '240px 0px', threshold: 0 }
      );
      observer.observe(container);

      if (typeof ResizeObserver !== 'undefined') {
         mountResizeObserver = new ResizeObserver(() => updateCameraForViewport(false));
         mountResizeObserver.observe(mount);
      }

      let prevTime = performance.now();

      const animate = (now) => {
         rafId = requestAnimationFrame(animate);
         if (!stateRef.current.isVisible || document.hidden) return;

         const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
         prevTime = now;
         const st = stateRef.current;

         const prevRailX = st.railX;
         const railAlpha = st.reducedMotion ? 0.5 : 1 - Math.exp(-8.0 * dt);
         const spinAlpha = st.reducedMotion ? 0.5 : 1 - Math.exp(-9.8 * dt);
         const tiltAlpha = 1 - Math.exp(-10.0 * dt);
         const scaleAlpha = 1 - Math.exp(-8.5 * dt);
         const camAlpha = 1 - Math.exp(-7.5 * dt);

         st.railX += (st.targetRailX - st.railX) * railAlpha;
         const railVelocity = (st.railX - prevRailX) / Math.max(dt, 0.008);
         railGroup.position.x = -st.railX;

         if (!st.isDragging && Math.abs(st.spinVelY) > 0.001) {
            st.targetSpinY += st.spinVelY * dt;
            st.spinVelY *= Math.exp(-4.2 * dt);
         } else if (!st.isDragging && !st.reducedMotion) {
            st.targetSpinY += dt * 0.09;
         }
         st.spinY = THREE.MathUtils.lerp(st.spinY, st.targetSpinY, spinAlpha);
         st.tiltX = THREE.MathUtils.lerp(st.tiltX, st.targetTiltX, tiltAlpha);

         garments.forEach((g, idx) => {
            const worldX = idx * GARMENT_SPACES - st.railX;
            const distFromCenter = Math.abs(worldX);
            const isActive = idx === st.activeIdx;

            const activeScale = isMobileStage ? 1.24 : 1.18;
            const idleBase = isMobileStage ? 0.96 : 0.94;
            const targetScale = isActive
               ? activeScale
               : THREE.MathUtils.clamp(idleBase - distFromCenter * 0.05, 0.72, isMobileStage ? 0.88 : 0.90);
            g.group.scale.setScalar(THREE.MathUtils.lerp(g.group.scale.x, targetScale, scaleAlpha));
            g.group.position.z = 0;

            if (!st.reducedMotion) {
               const swingForce = -railVelocity * 0.024 - g.physics.swingAngle * 24 - g.physics.swingVel * 4.2;
               g.physics.swingVel += swingForce * dt;
               g.physics.swingAngle = THREE.MathUtils.clamp(g.physics.swingAngle + g.physics.swingVel * dt, -0.24, 0.24);

               const idleSway = Math.sin(now * 0.0014 + idx * 1.4) * 0.016;
               g.group.rotation.z = g.physics.swingAngle + idleSway;

               if (isActive) {
                  const hoverNudge = !st.isDragging ? st.hoverX * 0.16 : 0;
                  g.group.rotation.y = st.spinY + hoverNudge;
                  g.group.rotation.x = st.tiltX;
               } else {
                  const neighborTurn = Math.sin(now * 0.00045 + idx * 1.2) * 0.14;
                  const neighborAlpha = 1 - Math.exp(-5.0 * dt);
                  g.group.rotation.y = THREE.MathUtils.lerp(g.group.rotation.y, neighborTurn, neighborAlpha);
                  g.group.rotation.x = THREE.MathUtils.lerp(g.group.rotation.x, 0, tiltAlpha);
               }

               const instRotVel = (g.group.rotation.y - g.physics.prevRotY) / Math.max(dt, 0.008);
               g.physics.prevRotY = g.group.rotation.y;
               g.physics.smoothSpinVel = THREE.MathUtils.lerp(g.physics.smoothSpinVel, instRotVel, Math.min(1, dt * 14));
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
            const targetCamY = camLookY + (!st.isDragging ? st.hoverY * 0.08 : 0);
            const targetCamZ = baseCamZ - (st.isDragging && st.dragType === 'spin' ? 0.16 : 0);
            camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetCamX, camAlpha);
            camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetCamY, camAlpha);
            camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetCamZ, camAlpha);
            camera.lookAt(0, camLookY, 0);
         }

         renderer.render(scene, camera);
      };

      rafId = requestAnimationFrame(animate);

      return () => {
         cancelled = true;
         clearTimeout(prefetchTimer);
         cancelAnimationFrame(rafId);
         observer?.disconnect();
         mountResizeObserver?.disconnect();
         if (onContextLost) dom.removeEventListener('webglcontextlost', onContextLost);
         dom.removeEventListener('pointerdown', onPointerDown);
         dom.removeEventListener('wheel', onWheel);
         window.removeEventListener('pointermove', onPointerMove);
         window.removeEventListener('pointerup', onPointerUp);
         window.removeEventListener('pointercancel', onPointerUp);
         window.removeEventListener('resize', updateCameraForViewport);

         scene.traverse((obj) => {
            if (obj.isMesh) {
               obj.geometry?.dispose?.();
               const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
               mats.forEach((m) => {
                  if (!m) return;
                  m.map?.dispose?.();
                  m.normalMap?.dispose?.();
                  m.roughnessMap?.dispose?.();
                  m.bumpMap?.dispose?.();
                  m.occlusionMap?.dispose?.();
                  m.dispose?.();
               });
            }
         });
         envRenderTarget?.dispose();
         renderer.dispose();
      };
   }, [webglOk, navigate, selectIndex, showroomCatalog]);

   const activeItem = showroomCatalog[activeIndex] || showroomCatalog[DEFAULT_INDEX];

   return (
      <section
         ref={containerRef}
         aria-label="Interactive 3D Clothing Showroom"
         style={{
            background: isWhiteMode
               ? 'radial-gradient(circle at 50% 42%, #F6F6F7 0%, #EAEBED 65%, #DEDFE2 100%)'
               : 'radial-gradient(circle at 50% 42%, #520205 0%, #3A0002 68%, #220001 100%)'
         }}
         className={cn(
            'rounded-none relative w-full m-0 p-0 min-h-[68svh] sm:min-h-[64svh] md:min-h-[calc(100svh-93px)] overflow-hidden flex flex-col justify-between select-none transition-colors duration-300 border-b',
            isWhiteMode ? 'border-black/10' : 'border-white/15'
         )}
      >

         {/* Upper 3D Stage — Stable svh prevents mobile/desktop scroll resize glitches */}
         <div className="relative z-10 flex-1 w-full min-h-[380px] sm:min-h-[360px] md:min-h-[calc(100svh-205px)] flex items-center justify-center m-0 p-0 overflow-hidden">
            <div
               aria-hidden="true"
               className="absolute inset-0 flex items-center justify-center pointer-events-none px-2 sm:px-6 pb-4 text-center z-0 overflow-hidden"
            >
               <h1
                  className={cn(
                     'font-black tracking-tighter leading-[0.82] uppercase text-[clamp(3.85rem,20.5vw,5.75rem)] sm:text-[clamp(3.8rem,12vw,9.8rem)] max-w-[7.4ch] sm:max-w-[10.5ch]',
                     isWhiteMode ? 'text-[#141414]/[0.08]' : 'text-white/[0.16]'
                  )}
               >
                  Make it yours<span className={isWhiteMode ? 'text-[#E53935]/28' : 'text-[#E53935]/38'}>.</span>
               </h1>
            </div>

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
                     'relative z-10 w-full h-[52svh] min-h-[380px] sm:h-[48svh] sm:min-h-[360px] md:h-[calc(100svh-205px)] md:min-h-[480px] touch-pan-y outline-none will-change-transform',
                     isDraggingUI
                        ? (dragKindUI === 'spin' ? 'cursor-ew-resize' : 'cursor-grabbing')
                        : 'cursor-grab'
                  )}
               />
            ) : (
               <div className="relative z-10 w-full h-full">
                  <HeroFallbackShowroom
                     items={showroomCatalog}
                     onSelectProduct={handleNavigateToGarment}
                  />
               </div>
            )}
         </div>

         {webglOk && (
            <Motion.div
               initial={{ opacity: 0, y: 14 }}
               animate={{ opacity: 1, y: 0 }}
               transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
               className="relative z-20 w-full px-3 sm:px-5 pb-3 sm:pb-5 flex flex-col items-center gap-2.5"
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
                              'relative px-3 py-2 text-[11px] font-medium uppercase tracking-[0.12em] whitespace-nowrap transition-colors',
                              isCurrent
                                 ? (isWhiteMode ? 'text-[#141414]' : 'text-white')
                                 : (isWhiteMode ? 'text-[#141414]/45 hover:text-[#141414]/80' : 'text-white/60 hover:text-white')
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

               {/* Minimal Centered Dock: Prev | Shop | Next */}
               <div
                  className={cn(
                     'backdrop-blur-md border inline-flex items-stretch divide-x',
                     isWhiteMode
                        ? 'bg-white/90 border-black/15 divide-black/10'
                        : 'bg-[#380002]/90 border-white/20 divide-white/15'
                  )}
               >
                  <button
                     type="button"
                     onClick={() => stepIndex(-1)}
                     aria-label="Previous garment"
                     className={cn(
                        'w-11 h-11 flex items-center justify-center shrink-0 transition-colors',
                        isWhiteMode
                           ? 'bg-white/60 hover:bg-black/5 text-[#141414]'
                           : 'bg-[#2C0001]/85 hover:bg-white/10 text-white'
                     )}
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
                           : 'bg-white hover:bg-white/90 text-[#4E0002]'
                     )}
                  >
                     <span>Shop Collection</span>
                     <ArrowUpRight size={14} />
                  </button>

                  <button
                     type="button"
                     onClick={() => stepIndex(1)}
                     aria-label="Next garment"
                     className={cn(
                        'w-11 h-11 flex items-center justify-center shrink-0 transition-colors',
                        isWhiteMode
                           ? 'bg-white/60 hover:bg-black/5 text-[#141414]'
                           : 'bg-[#2C0001]/85 hover:bg-white/10 text-white'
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
