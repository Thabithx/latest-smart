import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

let sharedLoader = null;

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
 * Minimal procedural weave texture kept at 128px so fallback proxy swatches & matte trims stay lightweight.
 */
function createFabricTexture(type = 'cotton') {
   const size = 128;
   const canvas = document.createElement('canvas');
   canvas.width = size;
   canvas.height = size;
   const ctx = canvas.getContext('2d');
   if (!ctx) return null;

   ctx.fillStyle = '#808080';
   ctx.fillRect(0, 0, size, size);
   const imgData = ctx.getImageData(0, 0, size, size);
   const data = imgData.data;

   for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
         const idx = (y * size + x) * 4;
         let val = 128;
         if (type === 'twill') {
            val += ((x + y) % 8 < 4 ? 18 : -16) + ((x % 4 === 0) ? 6 : -3);
         } else if (type === 'fleece') {
            val += Math.sin(x * 0.28) * 10 + Math.cos(y * 0.34) * 10;
         } else {
            val += (((x % 4 < 2) ^ (y % 4 < 2)) ? 12 : -12);
         }
         val = Math.max(0, Math.min(255, val));
         data[idx] = val;
         data[idx + 1] = val;
         data[idx + 2] = val;
         data[idx + 3] = 255;
      }
   }

   ctx.putImageData(imgData, 0, 0);
   const tex = new THREE.CanvasTexture(canvas);
   tex.wrapS = THREE.RepeatWrapping;
   tex.wrapT = THREE.RepeatWrapping;
   tex.repeat.set(6, 6);
   return tex;
}

/**
 * GPU vertex cloth drape wave shader (zero CPU vertex mutation).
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
            float drape = pow(dropT, 1.5) * uClothAmpScale;
            float lagYaw = clamp(-uCloth.x * 0.055, -0.45, 0.45) * drape;
            float cs = cos(lagYaw);
            float sn = sin(lagYaw);
            float rpx = transformed.x * cs - transformed.z * sn;
            float rpz = transformed.x * sn + transformed.z * cs;
            transformed.x = rpx;
            transformed.z = rpz;
            float breeze = 0.0065 + 0.0025 * sin(uCloth.z * 0.95 + transformed.x * 2.8);
            float amp = (breeze + clamp(abs(uCloth.x) * 0.005 + abs(uCloth.y) * 0.012, 0.0, 0.028)) * drape;
            float wPhase = uCloth.z * 2.15 + transformed.x * 5.8 + transformed.y * 3.8;
            transformed.z += sin(wPhase) * amp;
            transformed.x += cos(wPhase * 0.8) * amp * 0.55 - clamp(uCloth.y * 0.032, -0.11, 0.11) * drape;`
         );
   };
   material.needsUpdate = true;
}

/**
 * Lightweight coat hanger for tops, jackets, shirts & hoodies.
 */
function createCoatHanger(steelMat, bodyMat, { shoulderSpan = 0.68 } = {}) {
   const hangerGroup = new THREE.Group();

   const hookCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.055, -0.02),
      new THREE.Vector3(0.055, 0.042, 0),
      new THREE.Vector3(0.055, -0.025, 0),
      new THREE.Vector3(0, -0.095, 0),
      new THREE.Vector3(0, -0.22, 0)
   ]);
   hangerGroup.add(new THREE.Mesh(new THREE.TubeGeometry(hookCurve, 18, 0.014, 10, false), steelMat));

   const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 0.06, 12), bodyMat);
   ferrule.position.set(0, -0.22, 0);
   hangerGroup.add(ferrule);

   const halfSpan = shoulderSpan;
   const finShape = new THREE.Shape();
   finShape.moveTo(-halfSpan, -0.45);
   finShape.quadraticCurveTo(-halfSpan * 0.65, -0.34, -0.14, -0.245);
   finShape.quadraticCurveTo(0, -0.215, 0.14, -0.245);
   finShape.quadraticCurveTo(halfSpan * 0.65, -0.34, halfSpan, -0.45);
   finShape.quadraticCurveTo(halfSpan + 0.02, -0.495, halfSpan - 0.04, -0.495);
   finShape.quadraticCurveTo(halfSpan * 0.48, -0.415, 0, -0.385);
   finShape.quadraticCurveTo(-halfSpan * 0.48, -0.415, -halfSpan + 0.04, -0.495);
   finShape.quadraticCurveTo(-halfSpan - 0.02, -0.495, -halfSpan, -0.45);

   const finGeo = new THREE.ExtrudeGeometry(finShape, {
      depth: 0.034,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 2,
      curveSegments: 14
   });
   finGeo.translate(0, 0, -0.017);
   hangerGroup.add(new THREE.Mesh(finGeo, bodyMat));

   return hangerGroup;
}

/**
 * Clean trouser / denim pinch-clamp bar hanger for bottoms.
 */
function createClampHanger(steelMat, bodyMat, { barWidth = 0.56 } = {}) {
   const hangerGroup = new THREE.Group();

   const hookCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.055, -0.02),
      new THREE.Vector3(0.055, 0.042, 0),
      new THREE.Vector3(0.055, -0.025, 0),
      new THREE.Vector3(0, -0.095, 0),
      new THREE.Vector3(0, -0.22, 0)
   ]);
   hangerGroup.add(new THREE.Mesh(new THREE.TubeGeometry(hookCurve, 18, 0.014, 10, false), steelMat));

   const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.03, 0.055, 12), steelMat);
   collar.position.set(0, -0.22, 0);
   hangerGroup.add(collar);

   const bar = new THREE.Mesh(new THREE.BoxGeometry(barWidth, 0.045, 0.032), bodyMat);
   bar.position.set(0, -0.26, 0);
   hangerGroup.add(bar);

   [-1, 1].forEach((side) => {
      const clampX = side * (barWidth * 0.36);
      const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.095, 0.048), steelMat);
      clamp.position.set(clampX, -0.28, 0);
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
         const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.145, 1.52, 12), mat);
         leg.scale.set(1, 1, 0.72);
         leg.position.set(side * 0.165, -1.08, 0);
         proxyGroup.add(leg);
      });
      const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.30, 0.24, 14), mat);
      waist.scale.set(1.18, 1, 0.56);
      waist.position.set(0, -0.40, 0);
      proxyGroup.add(waist);
   } else {
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.40, 1.38, 14), mat);
      torso.scale.set(1.32, 1, 0.44);
      torso.position.set(0, -1.01, 0);
      proxyGroup.add(torso);
   }

   return proxyGroup;
}

function attachLazyGlbGarment({
   spec,
   garmentBody,
   clothUniform,
   cottonTex,
   onModelUpdate
}) {
   const proxyGroup = createQuickProxySilhouette(spec.kind, spec.proxyColor || 0x2a2c32);
   garmentBody.add(proxyGroup);

   let state = 'idle'; // 'idle' | 'loading' | 'loaded' | 'error'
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

               const targetHeight = spec.targetHeight || (spec.kind === 'bottom' ? 1.66 : 1.54);
               const scale = rawSize.y > 0.0001 ? targetHeight / rawSize.y : 1;

               model.scale.setScalar(scale);
               model.updateMatrixWorld(true);

               const scaledBox = new THREE.Box3().setFromObject(model);
               const scaledCenter = new THREE.Vector3();
               scaledBox.getCenter(scaledCenter);

               const pinY = spec.pinY ?? (spec.kind === 'bottom' ? -0.30 : -0.28);
               model.position.x -= scaledCenter.x;
               model.position.y += pinY - scaledBox.max.y;
               model.position.z -= scaledCenter.z;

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
                           if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
                           if (spec.id === 'tank') {
                              if (cottonTex) {
                                 m.bumpMap = m.bumpMap || cottonTex;
                                 m.bumpScale = 0.014;
                                 m.roughnessMap = m.roughnessMap || cottonTex;
                              }
                              m.roughness = 0.94;
                              m.metalness = 0.0;
                              m.envMapIntensity = 0.34;
                              m.color?.setHex?.(0x636770);
                           } else {
                              m.envMapIntensity = Math.min(m.envMapIntensity ?? 0.55, 0.55);
                              if ('roughness' in m && m.roughness < 0.35) {
                                 m.roughness = Math.max(m.roughness, 0.65);
                              }
                           }
                           attachClothWaveShader(
                              m,
                              clothUniform,
                              localMinY,
                              localMaxY,
                              spec.kind === 'bottom' ? 0.65 : 0.92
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

export const SHOWROOM_GARMENT_SPECS = [
   {
      id: 'tshirt',
      defaultTitle: 'Signature Boxy Tee',
      category: 'T-Shirts',
      tag: 'Heavyweight Cotton',
      kind: 'top',
      modelUrl: '/models/tshirt.glb',
      targetHeight: 1.50,
      pinY: -0.28,
      shoulderSpan: 0.68,
      proxyColor: 0x26282e,
      fallbackImg: '/images/products/tee-black.webp',
      keywords: ['boxy tee', 'tee', 't-shirt', 'obsidian']
   },
   {
      id: 'shirt',
      defaultTitle: 'Tailored Mens Shirt',
      category: 'Shirts',
      tag: 'Fine Cotton Poplin',
      kind: 'top',
      modelUrl: '/models/shirt.glb',
      targetHeight: 1.54,
      pinY: -0.28,
      shoulderSpan: 0.70,
      proxyColor: 0x9aa0a8,
      fallbackImg: '/images/products/shirt-pinstripe-front.webp',
      keywords: ['shirt', 'pinstripe', 'formal', 'casual', 'overshirt']
   },
   {
      id: 'tank',
      defaultTitle: 'Acid-Wash Muscle Tank',
      category: 'Tanks',
      tag: 'Signature Piece',
      kind: 'top',
      modelUrl: '/models/tank.glb',
      targetHeight: 1.54,
      pinY: -0.27,
      shoulderSpan: 0.52,
      proxyColor: 0x454850,
      fallbackImg: '/images/products/flow-tank-front.svg',
      keywords: ['flow', 'tank', 'sleeveless']
   },
   {
      id: 'hoodie',
      defaultTitle: 'Boxy Fleece Hoodie',
      category: 'Hoodies',
      tag: 'Heavyweight Fleece',
      kind: 'top',
      modelUrl: '/models/hoodie.glb',
      targetHeight: 1.58,
      pinY: -0.29,
      shoulderSpan: 0.72,
      proxyColor: 0x5c181d,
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
      targetHeight: 1.66,
      pinY: -0.29,
      shoulderSpan: 0.56,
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
      targetHeight: 1.66,
      pinY: -0.29,
      shoulderSpan: 0.52,
      proxyColor: 0x2c2a28,
      fallbackImg: '/images/products/chinos-black.svg',
      keywords: ['trouser', 'chino', 'pant', 'formal']
   }
];

/**
 * Builds the 6 curated compressed-GLB garments with on-demand progressive loading.
 */
export function buildShowroomGarments({ onModelUpdate } = {}) {
   const cottonTex = createFabricTexture('cotton');

   const steelHookMat = new THREE.MeshStandardMaterial({
      color: 0xc8ccd4,
      metalness: 0.88,
      roughness: 0.24,
      envMapIntensity: 1.0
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
         ? createClampHanger(steelHookMat, contouredPolymerMat, { barWidth: spec.shoulderSpan || 0.54 })
         : createCoatHanger(steelHookMat, contouredPolymerMat, { shoulderSpan: spec.shoulderSpan || 0.68 });
      root.add(hanger);

      const garmentBody = new THREE.Group();
      const loaderHandle = attachLazyGlbGarment({
         spec,
         garmentBody,
         clothUniform,
         cottonTex,
         onModelUpdate
      });
      root.add(garmentBody);

      root.traverse((obj) => {
         if (obj.isMesh) {
            obj.userData.garmentId = spec.id;
            obj.castShadow = false;
            obj.receiveShadow = false;
         }
      });

      const originalEnsureLoaded = loaderHandle.ensureLoaded;
      return {
         ...spec,
         group: root,
         clothUniform,
         ensureLoaded: originalEnsureLoaded,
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
