import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

let sharedLoader = null;
let sharedWeaveBump = null;

function getSharedWeaveBumpTexture(maxAniso = 4) {
   if (sharedWeaveBump) return sharedWeaveBump;
   if (typeof document === 'undefined') return null;

   const size = 128;
   const canvas = document.createElement('canvas');
   canvas.width = size;
   canvas.height = size;
   const ctx = canvas.getContext('2d');
   if (!ctx) return null;

   const imgData = ctx.createImageData(size, size);
   const data = imgData.data;
   for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
         // Fine diagonal cotton twill / knit weave relief
         const warp = Math.sin((x + y * 0.5) * Math.PI * 0.5) * 0.5;
         const weft = Math.sin((y - x * 0.25) * Math.PI * 0.5) * 0.5;
         const grain = (((x * 37 + y * 17) % 13) - 6) * 1.4;
         const v = Math.max(0, Math.min(255, Math.round(128 + (warp + weft) * 38 + grain)));
         const idx = (y * size + x) * 4;
         data[idx] = v;
         data[idx + 1] = v;
         data[idx + 2] = v;
         data[idx + 3] = 255;
      }
   }
   ctx.putImageData(imgData, 0, 0);

   const tex = new THREE.CanvasTexture(canvas);
   tex.wrapS = THREE.RepeatWrapping;
   tex.wrapT = THREE.RepeatWrapping;
   tex.repeat.set(16, 16);
   tex.anisotropy = Math.min(8, Math.max(1, maxAniso));
   tex.needsUpdate = true;
   sharedWeaveBump = tex;
   return tex;
}

function getSharedGltfLoader() {
   if (sharedLoader) return sharedLoader;
   const dracoLoader = new DRACOLoader();
   dracoLoader.setDecoderPath('/draco/');
   dracoLoader.preload();

   const loader = new GLTFLoader();
   loader.setDRACOLoader(dracoLoader);
   sharedLoader = loader;
   return loader;
}

/**
 * GPU vertex cloth drape wave shader (pinned smoothly at top hanger line).
 */
function attachClothWaveShader(material, clothUniform, minY, maxY, stiffnessFactor = 1.0) {
   if (!material || material.userData?.clothShaderAttached) return;
   material.userData = { ...material.userData, clothShaderAttached: true };
   material.customProgramCacheKey = () => `ls-cloth-${minY.toFixed(2)}-${maxY.toFixed(2)}-${stiffnessFactor}`;
   material.onBeforeCompile = (shader) => {
      shader.uniforms.uCloth = clothUniform;
      shader.uniforms.uClothBounds = { value: new THREE.Vector2(minY, maxY) };
      shader.uniforms.uClothAmpScale = { value: stiffnessFactor };
      shader.vertexShader = shader.vertexShader
         .replace(
            '#include <common>',
            `#include <common>
            uniform vec4 uCloth;
            uniform vec2 uClothBounds;
            uniform float uClothAmpScale;`
         )
         .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
            float clothH = max(0.001, uClothBounds.y - uClothBounds.x);
            float dropT = clamp((uClothBounds.y - transformed.y) / clothH, 0.0, 1.0);
            float drape = pow(dropT, 1.55) * uClothAmpScale;
            float lagYaw = clamp(-uCloth.x * 0.052, -0.42, 0.42) * drape;
            float cs = cos(lagYaw);
            float sn = sin(lagYaw);
            float rpx = transformed.x * cs - transformed.z * sn;
            float rpz = transformed.x * sn + transformed.z * cs;
            transformed.x = rpx;
            transformed.z = rpz;
            float breeze = 0.006 + 0.0022 * sin(uCloth.z * 0.95 + transformed.x * 2.8);
            float amp = (breeze + clamp(abs(uCloth.x) * 0.005 + abs(uCloth.y) * 0.012, 0.0, 0.026)) * drape;
            float wPhase = uCloth.z * 2.15 + transformed.x * 5.8 + transformed.y * 3.8;
            transformed.z += sin(wPhase) * amp;
            transformed.x += cos(wPhase * 0.8) * amp * 0.52 - clamp(uCloth.y * 0.030, -0.10, 0.10) * drape;`
         );
   };
   material.needsUpdate = true;
}

/**
 * Contoured internal coat hanger sized per garment silhouette so arms sit completely
 * inside shoulders and collars/hoods sit cleanly around the neck stem without piercing cloth.
 */
function createCoatHanger(
   steelMat,
   bodyMat,
   { shoulderSpan = 0.36, hookDrop = 0.24, slopeDrop = 0.13, hookZ = 0, finDepth = 0.022 } = {}
) {
   const hangerGroup = new THREE.Group();

   const hookCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.055, -0.02),
      new THREE.Vector3(0.055, 0.042, 0),
      new THREE.Vector3(0.055, -0.025, hookZ * 0.35),
      new THREE.Vector3(0, -0.095, hookZ * 0.7),
      new THREE.Vector3(0, -hookDrop, hookZ)
   ]);
   hangerGroup.add(new THREE.Mesh(new THREE.TubeGeometry(hookCurve, 20, 0.013, 10, false), steelMat));

   const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.026, 0.048, 12), bodyMat);
   ferrule.position.set(0, -hookDrop, hookZ);
   hangerGroup.add(ferrule);

   const topY = -hookDrop - 0.028;
   const tipY = topY - slopeDrop;
   const halfSpan = shoulderSpan;

   const finShape = new THREE.Shape();
   finShape.moveTo(-halfSpan, tipY);
   finShape.quadraticCurveTo(-halfSpan * 0.62, topY - slopeDrop * 0.48, -0.08, topY - 0.022);
   finShape.quadraticCurveTo(0, topY + 0.008, 0.08, topY - 0.022);
   finShape.quadraticCurveTo(halfSpan * 0.62, topY - slopeDrop * 0.48, halfSpan, tipY);
   finShape.quadraticCurveTo(halfSpan + 0.010, tipY - 0.030, halfSpan - 0.028, tipY - 0.032);
   finShape.quadraticCurveTo(halfSpan * 0.46, tipY + 0.020, 0, topY - 0.072);
   finShape.quadraticCurveTo(-halfSpan * 0.46, tipY + 0.020, -halfSpan + 0.028, tipY - 0.032);
   finShape.quadraticCurveTo(-halfSpan - 0.010, tipY - 0.030, -halfSpan, tipY);

   const halfDepth = finDepth / 2;
   const finGeo = new THREE.ExtrudeGeometry(finShape, {
      depth: finDepth,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.005,
      bevelSegments: 2,
      curveSegments: 14
   });
   finGeo.translate(0, 0, hookZ - halfDepth);
   hangerGroup.add(new THREE.Mesh(finGeo, bodyMat));

   return hangerGroup;
}

/**
 * Crisp trouser / denim twin pinch-clamp hanger for bottoms.
 */
function createClampHanger(steelMat, bodyMat, { barWidth = 0.45 } = {}) {
   const hangerGroup = new THREE.Group();

   const hookCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.055, -0.02),
      new THREE.Vector3(0.055, 0.042, 0),
      new THREE.Vector3(0.055, -0.025, 0),
      new THREE.Vector3(0, -0.095, 0),
      new THREE.Vector3(0, -0.22, 0)
   ]);
   hangerGroup.add(new THREE.Mesh(new THREE.TubeGeometry(hookCurve, 18, 0.013, 10, false), steelMat));

   const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.05, 12), steelMat);
   collar.position.set(0, -0.22, 0);
   hangerGroup.add(collar);

   const bar = new THREE.Mesh(new THREE.BoxGeometry(barWidth, 0.042, 0.030), bodyMat);
   bar.position.set(0, -0.255, 0);
   hangerGroup.add(bar);

   [-1, 1].forEach((side) => {
      const clampX = side * (barWidth * 0.35);
      const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.050, 0.092, 0.044), steelMat);
      clamp.position.set(clampX, -0.275, 0);
      hangerGroup.add(clamp);
   });

   return hangerGroup;
}

/**
 * Tiny instant low-poly proxy silhouette shown before each GLB streams in (~200 triangles).
 */
function createQuickProxySilhouette(kind, tintColor) {
   const proxyGroup = new THREE.Group();
   const mat = new THREE.MeshStandardMaterial({
      color: tintColor,
      roughness: 0.9,
      metalness: 0.04
   });

   if (kind === 'bottom') {
      [-1, 1].forEach((side) => {
         const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.135, 1.48, 12), mat);
         leg.scale.set(1, 1, 0.72);
         leg.position.set(side * 0.155, -1.06, 0);
         proxyGroup.add(leg);
      });
      const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.22, 14), mat);
      waist.scale.set(1.05, 1, 0.56);
      waist.position.set(0, -0.39, 0);
      proxyGroup.add(waist);
   } else {
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.37, 1.32, 14), mat);
      torso.scale.set(1.22, 1, 0.42);
      torso.position.set(0, -0.96, 0);
      proxyGroup.add(torso);
   }

   return proxyGroup;
}

/**
 * Measures the true shoulder / waistband anchor bounds on the scaled GLB scene so collars & hoods
 * rise cleanly around the hook while hanger wings stay tucked accurately inside shoulder seams.
 */
function measureAnchorBand(model, totalBox, fracMin, fracMax) {
   const fullH = Math.max(0.0001, totalBox.max.y - totalBox.min.y);
   const yLo = totalBox.min.y + fullH * fracMin;
   const yHi = totalBox.min.y + fullH * fracMax;

   let minX = Infinity;
   let maxX = -Infinity;
   let maxY = -Infinity;
   let minZ = Infinity;
   let maxZ = -Infinity;
   let hits = 0;

   const v = new THREE.Vector3();
   model.traverse((obj) => {
      if (!obj.isMesh || !obj.geometry?.attributes?.position) return;
      const pos = obj.geometry.attributes.position;
      const step = pos.count > 12000 ? 2 : 1;
      for (let i = 0; i < pos.count; i += step) {
         v.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld);
         if (v.y >= yLo && v.y <= yHi) {
            if (v.x < minX) minX = v.x;
            if (v.x > maxX) maxX = v.x;
            if (v.y > maxY) maxY = v.y;
            if (v.z < minZ) minZ = v.z;
            if (v.z > maxZ) maxZ = v.z;
            hits++;
         }
      }
   });

   if (hits === 0) {
      const fallbackCenter = new THREE.Vector3();
      totalBox.getCenter(fallbackCenter);
      return { centerX: fallbackCenter.x, centerZ: fallbackCenter.z, topY: totalBox.max.y };
   }

   return {
      centerX: (minX + maxX) / 2,
      centerZ: (minZ + maxZ) / 2,
      topY: maxY
   };
}

function attachLazyGlbGarment({ spec, garmentBody, clothUniform, onModelUpdate, maxAnisotropy = 4 }) {
   const proxyGroup = createQuickProxySilhouette(spec.kind, spec.proxyColor || 0x2a2c32);
   garmentBody.add(proxyGroup);

   let state = 'idle';
   let promise = null;

   const ensureLoaded = () => {
      if (state === 'loaded') return Promise.resolve();
      if (state === 'loading' && promise) return promise;

      state = 'loading';
      promise = new Promise((resolve) => {
         const loader = getSharedGltfLoader();
         loader.load(
            spec.modelUrl,
            (gltf) => {
               const model = gltf.scene;
               model.updateMatrixWorld(true);

               const rawBox = new THREE.Box3().setFromObject(model);
               const rawSize = new THREE.Vector3();
               rawBox.getSize(rawSize);

               const targetHeight = spec.targetHeight || (spec.kind === 'bottom' ? 1.62 : 1.50);
               const scale = rawSize.y > 0.0001 ? targetHeight / rawSize.y : 1;

               model.scale.setScalar(scale);
               model.updateMatrixWorld(true);

               const scaledBox = new THREE.Box3().setFromObject(model);
               const [fracMin, fracMax] = spec.anchorBand || (spec.kind === 'bottom' ? [0.94, 1.0] : [0.86, 0.94]);
               const anchor = measureAnchorBand(model, scaledBox, fracMin, fracMax);

               const pinY = spec.pinY ?? -0.255;
               model.position.x -= anchor.centerX;
               model.position.y += pinY - anchor.topY;
               model.position.z -= anchor.centerZ + (spec.zOffset || 0);

               model.traverse((obj) => {
                  if (obj.isMesh) {
                     obj.userData.garmentId = spec.id;
                     obj.castShadow = false;
                     obj.receiveShadow = false;

                     obj.geometry?.computeBoundingBox();
                     const bb = obj.geometry?.boundingBox;
                     const localMinY = bb ? bb.min.y : -0.5;
                     const localMaxY = bb ? bb.max.y : 0.8;

                     if (obj.material) {
                        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
                        mats.forEach((m) => {
                           [m.map, m.normalMap, m.roughnessMap, m.bumpMap, m.aoMap].forEach((tex) => {
                              if (!tex) return;
                              tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
                              tex.needsUpdate = true;
                           });
                           if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
                           // Procedural micro-weave fabric relief for crisp textile definition
                           if (!m.normalMap && !m.bumpMap && 'bumpMap' in m) {
                              const weaveTex = getSharedWeaveBumpTexture(maxAnisotropy);
                              if (weaveTex) {
                                 m.bumpMap = weaveTex;
                                 m.bumpScale = spec.kind === 'bottom' ? 0.010 : 0.0068;
                              }
                           }
                           // Sculpted knit relief & balanced dark cinematic lighting response
                           const isTee = spec.id === 'tshirt';
                           const isDarkGarment = spec.id === 'tank' || spec.id === 'tshirt' || spec.id === 'jeans' || spec.id === 'trousers';
                           m.envMapIntensity = isTee ? 0.56 : isDarkGarment ? 0.48 : 0.42;
                           if ('roughness' in m) {
                              m.roughness = isTee
                                 ? 0.64
                                 : spec.id === 'shirt'
                                    ? 0.58
                                    : Math.max(0.55, Math.min(0.86, m.roughness ?? 0.78));
                           }
                           if ('sheen' in m) {
                              m.sheen = Math.max(m.sheen || 0, 0.28);
                              m.sheenRoughness = 0.65;
                           }
                           if (isTee && m.normalMap && m.normalScale?.set) {
                              m.normalScale.set(0.88, 0.88);
                           }
                           m.needsUpdate = true;
                           attachClothWaveShader(
                              m,
                              clothUniform,
                              localMinY,
                              localMaxY,
                              spec.kind === 'bottom' ? 0.62 : 0.90
                           );
                        });
                     }
                  }
               });

               garmentBody.remove(proxyGroup);
               proxyGroup.traverse((child) => {
                  if (child.isMesh) {
                     child.geometry?.dispose();
                     child.material?.dispose();
                  }
               });
               garmentBody.add(model);
               state = 'loaded';
               onModelUpdate?.(spec.id);
               resolve();
            },
            undefined,
            () => {
               state = 'error';
               resolve();
            }
         );
      });

      return promise;
   };

   return { ensureLoaded, isLoaded: () => state === 'loaded' };
}

// Ordered so T-Shirts sit center stage (index 2) with Tanks on index 0
export const SHOWROOM_GARMENT_SPECS = [
   {
      id: 'tank',
      defaultTitle: 'Essential Black Tank Top',
      category: 'Tanks',
      tag: 'Ribbed Cotton',
      kind: 'top',
      modelUrl: '/models/black-tank-v3.glb',
      targetHeight: 1.28,
      // Shoulder straps align snugly inside contoured hanger at upper band
      anchorBand: [0.91, 0.99],
      pinY: -0.225,
      hookDrop: 0.235,
      shoulderSpan: 0.24,
      slopeDrop: 0.06,
      finDepth: 0.018,
      proxyColor: 0x202226,
      fallbackImg: '/images/products/flow-tank-front.svg',
      keywords: ['flow', 'tank', 'sleeveless']
   },
   {
      id: 'shirt',
      defaultTitle: 'Tailored Mens Shirt',
      category: 'Shirts',
      tag: 'Fine Cotton Poplin',
      kind: 'top',
      modelUrl: '/models/shirt.glb',
      targetHeight: 1.54,
      anchorBand: [0.83, 0.89],
      pinY: -0.215,
      hookDrop: 0.24,
      shoulderSpan: 0.35,
      slopeDrop: 0.13,
      finDepth: 0.020,
      proxyColor: 0x9aa0a8,
      fallbackImg: '/images/products/shirt-pinstripe-front.webp',
      keywords: ['shirt', 'pinstripe', 'formal', 'casual', 'overshirt']
   },
   {
      id: 'tshirt',
      defaultTitle: 'Signature Boxy Tee',
      category: 'T-Shirts',
      tag: 'Heavyweight Cotton',
      kind: 'top',
      modelUrl: '/models/tshirt-v2.glb',
      targetHeight: 1.48,
      anchorBand: [0.85, 0.91],
      pinY: -0.215,
      hookDrop: 0.24,
      shoulderSpan: 0.38,
      slopeDrop: 0.13,
      finDepth: 0.020,
      proxyColor: 0x26282e,
      fallbackImg: '/images/products/tee-black.webp',
      keywords: ['boxy tee', 'tee', 't-shirt', 'obsidian']
   },
   {
      id: 'hoodie',
      defaultTitle: 'Boxy Fleece Hoodie',
      category: 'Hoodies',
      tag: 'Heavyweight Fleece',
      kind: 'top',
      modelUrl: '/models/hoodie.glb',
      targetHeight: 1.54,
      // Keep shoulders lifted slightly above a narrow, slim internal hanger fin so arms never poke through outer fleece
      anchorBand: [0.65, 0.71],
      pinY: -0.465,
      hookDrop: 0.495,
      shoulderSpan: 0.21,
      slopeDrop: 0.145,
      finDepth: 0.014,
      hookZ: -0.018,
      proxyColor: 0xd6d2c8,
      fallbackImg: '/images/products/hoodie-crimson.webp',
      keywords: ['hoodie', 'fleece']
   },
   {
      id: 'jeans',
      defaultTitle: 'Wide Baggy Denims',
      category: 'Denims',
      tag: 'Heavy Selvedge Denim',
      kind: 'bottom',
      modelUrl: '/models/jeans.glb',
      targetHeight: 1.62,
      anchorBand: [0.95, 1.0],
      pinY: -0.26,
      shoulderSpan: 0.44,
      proxyColor: 0x2b3648,
      fallbackImg: '/images/products/chinos-black.svg',
      keywords: ['denim', 'jean', 'baggy', 'cannon', 'dotted denim']
   },
   {
      id: 'trousers',
      defaultTitle: 'Tailored Dress Trousers',
      category: 'Trousers',
      tag: 'Formal Tailoring',
      kind: 'bottom',
      modelUrl: '/models/trousers.glb',
      targetHeight: 1.62,
      anchorBand: [0.95, 1.0],
      pinY: -0.26,
      shoulderSpan: 0.46,
      proxyColor: 0x2c2a28,
      fallbackImg: '/images/products/chinos-black.svg',
      keywords: ['trouser', 'chino', 'pant', 'formal']
   }
];

/**
 * Builds the 6 curated compressed-GLB garments with calibrated hangers and on-demand progressive loading.
 */
export function buildShowroomGarments({ onModelUpdate, maxAnisotropy = 4 } = {}) {
   const steelHookMat = new THREE.MeshStandardMaterial({
      color: 0xd2d6de,
      metalness: 0.88,
      roughness: 0.22,
      envMapIntensity: 1.15
   });

   const contouredPolymerMat = new THREE.MeshStandardMaterial({
      color: 0x16171b,
      metalness: 0.08,
      roughness: 0.45
   });

   return SHOWROOM_GARMENT_SPECS.map((spec) => {
      const clothUniform = { value: new THREE.Vector4(0, 0, 0, 0) };
      const root = new THREE.Group();

      const hanger = spec.kind === 'bottom'
         ? createClampHanger(steelHookMat, contouredPolymerMat, { barWidth: spec.shoulderSpan || 0.45 })
         : createCoatHanger(steelHookMat, contouredPolymerMat, {
            shoulderSpan: spec.shoulderSpan || 0.36,
            hookDrop: spec.hookDrop || 0.24,
            slopeDrop: spec.slopeDrop || 0.13,
            hookZ: spec.hookZ || 0,
            finDepth: spec.finDepth || 0.020
         });
      root.add(hanger);

      const garmentBody = new THREE.Group();
      const loaderHandle = attachLazyGlbGarment({
         spec,
         garmentBody,
         clothUniform,
         onModelUpdate,
         maxAnisotropy
      });
      root.add(garmentBody);

      root.traverse((obj) => {
         if (obj.isMesh) {
            obj.userData.garmentId = spec.id;
            obj.castShadow = false;
            obj.receiveShadow = false;
         }
      });

      return {
         ...spec,
         group: root,
         clothUniform,
         ensureLoaded: loaderHandle.ensureLoaded,
         isLoaded: loaderHandle.isLoaded,
         physics: {
            swingAngle: 0,
            swingVel: 0,
            smoothSpinVel: 0,
            prevRotY: 0
         }
      };
   });
}
