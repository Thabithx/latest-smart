import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import * as THREE from 'three';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ArrowUpRight, MoveHorizontal } from 'lucide-react';
import { buildShowroomGarments } from './HeroGarmentModels';
import { HeroFallbackShowroom } from './HeroFallbackShowroom';
import { cn } from '../../utils/cn';

const GARMENT_SPACES = 2.65;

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
   const mountRef = useRef(null);
   const containerRef = useRef(null);

   const [webglOk, setWebglOk] = useState(() => canUseWebGL());
   const [activeIndex, setActiveIndex] = useState(2);
   const [isDraggingUI, setIsDraggingUI] = useState(false);

   const showroomCatalog = useMemo(() => {
      const findMatch = (targetCategory, keywords) => {
         const catLower = targetCategory.toLowerCase();
         let found = products.find((p) =>
            p.categories?.some((c) => c.name?.toLowerCase() === catLower) ||
            p.category?.name?.toLowerCase() === catLower
         );
         if (!found) {
            found = products.find((p) => {
               const name = (p.name || '').toLowerCase();
               return keywords.some((kw) => name.includes(kw));
            });
         }
         if (found) {
            const effectivePrice = found.salePrice > 0 ? found.salePrice : found.price;
            return {
               productId: found._id,
               title: found.name,
               price: `LKR ${effectivePrice.toLocaleString()}`,
               image: found.images?.[0],
               href: `/products/${found._id}`
            };
         }
         return {
            productId: null,
            href: `/products?category=${encodeURIComponent(catLower)}`
         };
      };

      return [
         { id: 'tee', defaultTitle: 'Obsidian 320GSM Boxy Tee', category: 'T-Shirts', defaultPrice: 'LKR 5,800', tag: 'Essential Drop', fallbackImg: '/images/products/tee-black.jpg', ...findMatch('T-Shirts', ['tee', 't-shirt']) },
         { id: 'shirt', defaultTitle: 'Atelier Camp Overshirt', category: 'Shirts', defaultPrice: 'LKR 8,400', tag: 'Tailored Layer', fallbackImg: '/images/products/shirt-bone.svg', ...findMatch('Shirts', ['overshirt', 'camp-collar']) },
         { id: 'hoodie', defaultTitle: 'Crimson Signature Hoodie', category: 'Hoodies', defaultPrice: 'LKR 10,900', tag: 'Signature Piece', fallbackImg: '/images/products/hoodie-crimson.jpg', ...findMatch('Hoodies', ['hoodie', 'fleece']) },
         { id: 'jacket', defaultTitle: 'Stealth Bomber Jacket', category: 'Jackets', defaultPrice: 'LKR 18,500', tag: 'New Arrival', fallbackImg: '/images/products/jacket-black.svg', ...findMatch('Jackets', ['jacket', 'bomber']) },
         { id: 'polo', defaultTitle: 'Merino Blend Knit Polo', category: 'Premium Polos', defaultPrice: 'LKR 7,500', tag: 'Fine Knit', fallbackImg: '/images/products/polo-charcoal.svg', ...findMatch('Premium Polos', ['polo', 'knit']) }
      ].map((item) => ({
         ...item,
         title: item.title || item.defaultTitle,
         price: item.price || item.defaultPrice,
         image: item.image || item.fallbackImg
      }));
   }, [products]);

   const stateRef = useRef({
      railX: 2 * GARMENT_SPACES,
      targetRailX: 2 * GARMENT_SPACES,
      railVel: 0,
      activeIdx: 2,
      isDragging: false,
      dragAxisLocked: null,
      startX: 0,
      startY: 0,
      lastX: 0,
      dragDistance: 0,
      hoverX: 0,
      hoverY: 0,
      isVisible: true,
      reducedMotion: false
   });

   const selectIndex = useCallback((idx) => {
      const clamped = Math.max(0, Math.min(4, idx));
      stateRef.current.activeIdx = clamped;
      stateRef.current.targetRailX = clamped * GARMENT_SPACES;
      setActiveIndex(clamped);
   }, []);

   const stepIndex = useCallback((delta) => {
      const next = (stateRef.current.activeIdx + delta + 5) % 5;
      selectIndex(next);
   }, [selectIndex]);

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
      renderer.toneMappingExposure = 1.18;
      mount.innerHTML = '';
      mount.appendChild(renderer.domElement);

      const scene = new THREE.Scene();

      const camera = new THREE.PerspectiveCamera(38, mount.clientWidth / mount.clientHeight, 0.1, 40);
      const updateCameraForViewport = () => {
         const w = mount.clientWidth || window.innerWidth;
         const h = mount.clientHeight || window.innerHeight;
         camera.aspect = w / h;
         camera.position.set(0, 0.18, w < 640 ? 6.1 : w < 1024 ? 5.5 : 5.0);
         camera.updateProjectionMatrix();
         renderer.setSize(w, h);
      };
      updateCameraForViewport();

      const ambient = new THREE.AmbientLight(0xffffff, 0.65);
      scene.add(ambient);

      const keyLight = new THREE.DirectionalLight(0xfff8f2, 2.1);
      keyLight.position.set(2.2, 4.5, 4.2);
      scene.add(keyLight);

      const fillLight = new THREE.DirectionalLight(0xd4d8e8, 0.95);
      fillLight.position.set(-4.0, 1.5, 3.0);
      scene.add(fillLight);

      const rimLight = new THREE.SpotLight(0xD71920, 4.5, 14, Math.PI / 3.5, 0.65, 1.2);
      rimLight.position.set(0, 2.8, -2.5);
      scene.add(rimLight);

      const focusSpot = new THREE.SpotLight(0xffffff, 5.2, 12, Math.PI / 5.2, 0.55, 1.0);
      focusSpot.position.set(0, 3.4, 2.8);
      scene.add(focusSpot);

      const railGroup = new THREE.Group();
      const railBar = new THREE.Mesh(
         new THREE.CylinderGeometry(0.032, 0.032, 16, 20),
         new THREE.MeshStandardMaterial({ color: 0xa1a1aa, metalness: 0.9, roughness: 0.22 })
      );
      railBar.rotation.z = Math.PI / 2;
      railBar.position.y = 1.48;
      railGroup.add(railBar);

      const floorRing = new THREE.Mesh(
         new THREE.RingGeometry(0.68, 0.71, 48),
         new THREE.MeshBasicMaterial({ color: 0xD71920, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
      );
      floorRing.rotation.x = -Math.PI / 2;
      floorRing.position.set(0, -0.92, 0);
      scene.add(floorRing);

      const garments = buildShowroomGarments();
      garments.forEach((g, idx) => {
         g.group.position.set(idx * GARMENT_SPACES, 1.48, 0);
         railGroup.add(g.group);
      });
      scene.add(railGroup);

      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();

      const onPointerDown = (e) => {
         stateRef.current.isDragging = true;
         stateRef.current.dragAxisLocked = null;
         stateRef.current.startX = e.clientX;
         stateRef.current.startY = e.clientY;
         stateRef.current.lastX = e.clientX;
         stateRef.current.dragDistance = 0;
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

         if (stateRef.current.dragAxisLocked === 'y') return;

         const dx = e.clientX - stateRef.current.lastX;
         stateRef.current.lastX = e.clientX;
         stateRef.current.dragDistance += Math.abs(dx);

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
         stateRef.current.isDragging = false;
         stateRef.current.dragAxisLocked = null;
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

         const snapped = Math.round(stateRef.current.targetRailX / GARMENT_SPACES);
         selectIndex(THREE.MathUtils.clamp(snapped, 0, garments.length - 1));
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

         garments.forEach((g, idx) => {
            const worldX = idx * GARMENT_SPACES - st.railX;
            const distFromCenter = Math.abs(worldX);
            const isActive = idx === st.activeIdx;

            const targetScale = isActive ? 1.07 : THREE.MathUtils.clamp(1.0 - distFromCenter * 0.055, 0.84, 0.96);
            const targetZ = isActive ? 0.32 : -Math.min(0.45, distFromCenter * 0.14);
            g.group.scale.setScalar(THREE.MathUtils.lerp(g.group.scale.x, targetScale, 0.12));
            g.group.position.z = THREE.MathUtils.lerp(g.group.position.z, targetZ, 0.12);

            if (!st.reducedMotion) {
               const swingForce = -railVelocity * 0.025 - g.physics.swingAngle * 24 - g.physics.swingVel * 4.2;
               g.physics.swingVel += swingForce * dt;
               g.physics.swingAngle = THREE.MathUtils.clamp(g.physics.swingAngle + g.physics.swingVel * dt, -0.28, 0.28);

               const idleSway = Math.sin(now * 0.0014 + idx * 1.4) * 0.015;
               g.group.rotation.z = g.physics.swingAngle + idleSway;

               const targetTwist = isActive ? st.hoverX * 0.28 + Math.sin(now * 0.0011) * 0.06 : 0;
               g.group.rotation.y = THREE.MathUtils.lerp(g.group.rotation.y, targetTwist, 0.08);
            } else {
               g.group.rotation.z = 0;
               g.group.rotation.y = isActive ? 0.06 : 0;
            }
         });

         floorRing.material.opacity = st.isDragging ? 0.28 : 0.55;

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

   const activeItem = showroomCatalog[activeIndex] || showroomCatalog[2];

   return (
      <section
         ref={containerRef}
         aria-label="Interactive 3D Clothing Showroom"
         className="relative w-full min-h-[calc(100dvh-11.5rem)] md:min-h-[86dvh] bg-[#080808] overflow-hidden flex flex-col justify-between border-b border-white/10 select-none"
      >
         <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
               background: 'radial-gradient(circle at 50% 44%, rgba(255,255,255,0.055) 0%, rgba(8,8,8,0) 62%)'
            }}
         />

         <div
            aria-hidden="true"
            className="absolute inset-0 flex items-center justify-center pointer-events-none px-4 text-center z-0 overflow-hidden"
         >
            <h1 className="font-black tracking-tighter leading-[0.88] text-white/[0.08] uppercase text-[clamp(3.1rem,11vw,9.5rem)] max-w-[14ch]">
               Wear your confidence<span className="text-[#D71920]/60">.</span>
            </h1>
         </div>

         <div className="relative z-10 max-w-7xl w-full mx-auto px-4 sm:px-8 pt-5 sm:pt-7 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
               <span className="w-2 h-2 rounded-full bg-[#D71920]" />
               <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/75">
                  Digital Showroom
               </span>
            </div>
            <div className="hidden sm:flex items-center gap-2 text-[11px] font-medium text-white/50">
               <MoveHorizontal size={14} />
               <span>Drag rack or tap any garment</span>
            </div>
         </div>

         <div className="relative z-10 flex-1 w-full min-h-[290px] sm:min-h-[420px] flex items-center justify-center">
            {webglOk ? (
               <div
                  ref={mountRef}
                  role="region"
                  tabIndex={0}
                  aria-label="3D Garment Rack. Use left and right arrow keys to switch garments, or press Enter to view selected item."
                  onKeyDown={(e) => {
                     if (e.key === 'ArrowLeft') { e.preventDefault(); stepIndex(-1); }
                     if (e.key === 'ArrowRight') { e.preventDefault(); stepIndex(1); }
                     if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleNavigateToGarment(activeItem);
                     }
                  }}
                  className={cn(
                     "w-full h-[38dvh] sm:h-[52dvh] md:h-[60dvh] touch-pan-y outline-none",
                     isDraggingUI ? "cursor-grabbing" : "cursor-grab"
                  )}
               />
            ) : (
               <HeroFallbackShowroom
                  items={showroomCatalog}
                  onSelectProduct={handleNavigateToGarment}
               />
            )}
         </div>

         {webglOk && (
            <div className="relative z-20 max-w-7xl w-full mx-auto px-3 sm:px-8 pb-4 sm:pb-8 flex flex-col items-center gap-3 sm:gap-4">
               <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto max-w-full no-scrollbar py-0.5">
                  {showroomCatalog.map((item, idx) => {
                     const isCurrent = idx === activeIndex;
                     return (
                        <button
                           key={item.id}
                           type="button"
                           onClick={() => selectIndex(idx)}
                           aria-current={isCurrent ? 'true' : undefined}
                           className={cn(
                              "px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-full text-[10px] sm:text-[11px] font-bold uppercase tracking-wider whitespace-nowrap transition-colors min-h-[34px] sm:min-h-[36px]",
                              isCurrent
                                 ? "bg-white text-[#080808]"
                                 : "bg-[#171717]/90 text-white/60 hover:text-white border border-white/10"
                           )}
                        >
                           {item.category}
                        </button>
                     );
                  })}
               </div>

               <div className="w-full max-w-xl bg-[#171717]/95 backdrop-blur-md border border-white/15 rounded-2xl p-2.5 sm:p-4 flex items-center justify-between gap-2 sm:gap-3 shadow-2xl">
                  <button
                     type="button"
                     onClick={() => stepIndex(-1)}
                     aria-label="Previous garment"
                     className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-white/5 hover:bg-white/15 text-white flex items-center justify-center shrink-0 transition-colors"
                  >
                     <ChevronLeft size={17} />
                  </button>

                  <button
                     type="button"
                     onClick={() => handleNavigateToGarment(activeItem)}
                     className="flex-1 min-w-0 flex items-center gap-3 text-left group"
                  >
                     <img
                        src={activeItem.image}
                        alt={activeItem.title}
                        className="hidden sm:block w-11 h-14 object-cover rounded-lg border border-white/10 shrink-0 bg-[#080808]"
                     />
                     <div className="min-w-0">
                        <div className="flex items-center gap-2">
                           <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#D71920]">
                              {activeItem.tag}
                           </span>
                        </div>
                        <p className="text-xs sm:text-base font-bold text-white truncate group-hover:text-white/80">
                           {activeItem.title}
                        </p>
                        <p className="text-[11px] sm:text-xs font-semibold text-white/65">{activeItem.price}</p>
                     </div>
                  </button>

                  <button
                     type="button"
                     onClick={() => handleNavigateToGarment(activeItem)}
                     className="px-3 sm:px-5 min-h-[40px] sm:min-h-[44px] rounded-xl bg-[#D71920] hover:bg-[#B8141A] text-white text-[11px] sm:text-xs font-bold uppercase tracking-wider flex items-center gap-1 shrink-0 transition-colors"
                  >
                     <span>Shop</span>
                     <ArrowUpRight size={14} />
                  </button>

                  <button
                     type="button"
                     onClick={() => stepIndex(1)}
                     aria-label="Next garment"
                     className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-white/5 hover:bg-white/15 text-white flex items-center justify-center shrink-0 transition-colors"
                  >
                     <ChevronRight size={17} />
                  </button>
               </div>
            </div>
         )}
      </section>
   );
}
