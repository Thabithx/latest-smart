import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/**
 * Generates a subtle procedural woven fabric bump/roughness texture on canvas
 * so 3D garments catch studio lights like real textiles with zero network fetch.
 */
function createFabricTexture(type = 'cotton') {
   const size = 256;
   const canvas = document.createElement('canvas');
   canvas.width = size;
   canvas.height = size;
   const ctx = canvas.getContext('2d');

   ctx.fillStyle = '#808080';
   ctx.fillRect(0, 0, size, size);

   const imgData = ctx.getImageData(0, 0, size, size);
   const data = imgData.data;

   for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
         const idx = (y * size + x) * 4;
         let val = 128;
         if (type === 'twill') {
            const diag = (x + y) % 8 < 4 ? 22 : -18;
            const rib = (x % 4 === 0) ? 8 : -4;
            val += diag + rib + (Math.random() - 0.5) * 12;
         } else if (type === 'fleece') {
            const slub = Math.sin(x * 0.25) * 10 + Math.cos(y * 0.35) * 10;
            val += slub + (Math.random() - 0.5) * 32;
         } else if (type === 'nylon') {
            const grid = (x % 10 === 0 || y % 10 === 0) ? 18 : -5;
            val += grid + (Math.random() - 0.5) * 6;
         } else if (type === 'knit') {
            const ribX = Math.sin((x / size) * Math.PI * 64) * 20;
            const purlY = Math.cos((y / size) * Math.PI * 48) * 14;
            val += ribX + purlY + (Math.random() - 0.5) * 10;
         } else {
            const weave = ((x % 4 < 2) ^ (y % 4 < 2)) ? 14 : -14;
            val += weave + (Math.random() - 0.5) * 14;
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
   tex.repeat.set(8, 8);
   return tex;
}

/**
 * Attaches GPU vertex cloth wave & rotational trailing lag to a fabric material.
 * Shoulders remain pinned tightly to the hanger while the lower hem ripples when rotated.
 */
function attachClothWaveShader(material, clothUniform, minY, maxY) {
   if (!material || material.userData?.clothShaderAttached) return;
   material.userData = { ...material.userData, clothShaderAttached: true };
   material.customProgramCacheKey = () => `ls-cloth-${minY.toFixed(2)}-${maxY.toFixed(2)}`;
   material.onBeforeCompile = (shader) => {
      shader.uniforms.uCloth = clothUniform;
      shader.uniforms.uClothBounds = { value: new THREE.Vector2(minY, maxY) };
      shader.vertexShader = shader.vertexShader
         .replace(
            '#include <common>',
            `#include <common>
            uniform vec4 uCloth;
            uniform vec2 uClothBounds;`
         )
         .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
            float clothH = max(0.001, uClothBounds.y - uClothBounds.x);
            float dropT = clamp((uClothBounds.y - transformed.y) / clothH, 0.0, 1.0);
            float drape = pow(dropT, 1.45);
            float lagYaw = clamp(-uCloth.x * 0.068, -0.52, 0.52) * drape;
            float cs = cos(lagYaw);
            float sn = sin(lagYaw);
            float rpx = transformed.x * cs - transformed.z * sn;
            float rpz = transformed.x * sn + transformed.z * cs;
            transformed.x = rpx;
            transformed.z = rpz;
            float breeze = 0.0085 + 0.003 * sin(uCloth.z * 0.95 + transformed.x * 2.8);
            float amp = (breeze + clamp(abs(uCloth.x) * 0.006 + abs(uCloth.y) * 0.015, 0.0, 0.036)) * drape;
            float wPhase = uCloth.z * 2.25 + transformed.x * 6.5 + transformed.y * 4.2;
            transformed.z += sin(wPhase) * amp;
            transformed.x += cos(wPhase * 0.8) * amp * 0.62 - clamp(uCloth.y * 0.04, -0.14, 0.14) * drape;`
         );
   };
   material.needsUpdate = true;
}

/**
 * Creates a sculpted garment torso geometry with natural front/back depth,
 * shoulder slope, waist taper, and organic vertical drape folds along the hem.
 */
function createSculptedTorso({
   shoulderWidth = 0.72,
   chestWidth = 0.64,
   waistWidth = 0.58,
   hemWidth = 0.61,
   height = 1.48,
   depthTop = 0.16,
   depthBottom = 0.22,
   foldAmplitude = 0.022,
   foldCount = 7,
   neckDrop = 0.14
} = {}) {
   const segX = 32;
   const segY = 28;
   const geometry = new THREE.CylinderGeometry(1, 1, height, segX, segY, false);
   const pos = geometry.attributes.position;

   for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);

      const t = THREE.MathUtils.clamp((vy + height / 2) / height, 0, 1);
      const angle = Math.atan2(vz, vx);

      let halfW;
      if (t > 0.78) {
         const st = (t - 0.78) / 0.22;
         halfW = THREE.MathUtils.lerp(chestWidth, shoulderWidth, st);
      } else if (t > 0.35) {
         const mt = (t - 0.35) / 0.43;
         halfW = THREE.MathUtils.lerp(waistWidth, chestWidth, mt);
      } else {
         const bt = t / 0.35;
         halfW = THREE.MathUtils.lerp(hemWidth, waistWidth, bt);
      }

      const halfD = THREE.MathUtils.lerp(depthBottom, depthTop, t);
      const foldWeight = Math.pow(Math.max(0, 1 - t), 1.35);
      const fold = Math.sin(angle * foldCount + t * 2.0) * foldAmplitude * foldWeight;

      let finalY = vy;
      const absCos = Math.abs(Math.cos(angle));
      if (t > 0.85) {
         const slopeFactor = (t - 0.85) / 0.15;
         finalY -= slopeFactor * absCos * 0.11;
      }

      if (t > 0.9 && Math.sin(angle) > 0.2 && absCos < 0.38) {
         finalY -= (1 - absCos / 0.38) * neckDrop * ((t - 0.9) / 0.1);
      }

      const chestBulge = Math.sin(angle) > 0 ? Math.sin(t * Math.PI) * 0.045 : 0;

      pos.setX(i, Math.cos(angle) * halfW);
      pos.setY(i, finalY);
      pos.setZ(i, Math.sin(angle) * (halfD + fold) + chestBulge);
   }

   geometry.computeVertexNormals();
   return geometry;
}

/**
 * Creates a naturally hanging tubular sleeve with taper and elbow drape.
 */
function createSleeve({
   length = 0.95,
   topRadius = 0.16,
   cuffRadius = 0.11,
   side = 1,
   droopAngle = 0.36
} = {}) {
   const points = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(side * length * 0.32, -length * 0.36, 0.02),
      new THREE.Vector3(side * length * 0.58, -length * 0.76, 0.04),
      new THREE.Vector3(side * length * 0.68, -length * (0.98 + droopAngle * 0.12), 0.05)
   ];
   const curve = new THREE.CatmullRomCurve3(points);
   const geo = new THREE.TubeGeometry(curve, 20, topRadius, 18, false);
   const pos = geo.attributes.position;

   const center = new THREE.Vector3();
   for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const progress = THREE.MathUtils.clamp(Math.abs(vy) / length, 0, 1);
      curve.getPointAt(progress, center);
      const scale = THREE.MathUtils.lerp(1.0, cuffRadius / topRadius, progress);
      pos.setXYZ(
         i,
         center.x + (vx - center.x) * scale,
         center.y + (vy - center.y) * scale,
         center.z + (vz - center.z) * (scale * 0.85)
      );
   }
   geo.computeVertexNormals();
   return geo;
}

function addSleeveWithShoulderCap(group, mat, opts) {
   const { x, y } = opts;
   const sleeve = new THREE.Mesh(createSleeve(opts), mat);
   sleeve.position.set(x, y, 0);
   group.add(sleeve);

   const cap = new THREE.Mesh(
      new THREE.SphereGeometry(opts.topRadius || 0.16, 16, 14),
      mat
   );
   cap.scale.set(1, 0.95, 0.85);
   cap.position.set(x, y, 0);
   group.add(cap);
}

/**
 * Builds the contoured wide matte-black retail hanger cleanly with zero tags or red lines.
 */
function createRealisticHanger(steelMat, bodyMat, { shoulderSpan = 0.68 } = {}) {
   const hangerGroup = new THREE.Group();

   const hookCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.055, -0.02),
      new THREE.Vector3(0.055, 0.042, 0),
      new THREE.Vector3(0.055, -0.025, 0),
      new THREE.Vector3(0, -0.095, 0),
      new THREE.Vector3(0, -0.22, 0)
   ]);
   const hookGeo = new THREE.TubeGeometry(hookCurve, 28, 0.014, 12, false);
   hangerGroup.add(new THREE.Mesh(hookGeo, steelMat));

   const ferrule = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.032, 0.06, 16),
      bodyMat
   );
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
      depth: 0.036,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 4,
      curveSegments: 24
   });
   finGeo.translate(0, 0, -0.018);
   hangerGroup.add(new THREE.Mesh(finGeo, bodyMat));

   [-1, 1].forEach((side) => {
      for (let r = 0; r < 3; r++) {
         const notch = new THREE.Mesh(
            new THREE.BoxGeometry(0.016, 0.012, 0.062),
            bodyMat
         );
         notch.position.set(side * (halfSpan * 0.68 + r * 0.04), -0.365 - r * 0.018, 0);
         notch.rotation.z = side * -0.32;
         hangerGroup.add(notch);
      }
   });

   return hangerGroup;
}

/**
 * Loads the uploaded 3D cloth tank model (/models/tank_top_3d_cloth.glb),
 * calibrates its charcoal matte cotton shading + micro-weave bump so folds catch natural studio light without glowing,
 * and attaches GPU cloth wave deformation for realistic drape when rotated.
 */
function attachGlbTankTop(garmentBody, clothUniform, cottonTex, onLoaded) {
   const fallbackGroup = new THREE.Group();
   const fallbackMat = new THREE.MeshPhysicalMaterial({
      color: 0x3a3d45,
      roughness: 0.94,
      metalness: 0.0,
      bumpMap: cottonTex,
      bumpScale: 0.016,
      sheen: 0.18,
      sheenRoughness: 0.88,
      sheenColor: new THREE.Color(0x6e737f),
      specularIntensity: 0.04,
      envMapIntensity: 0.35
   });
   attachClothWaveShader(fallbackMat, clothUniform, -0.74, 0.74);

   const fallbackTorso = new THREE.Mesh(
      createSculptedTorso({
         shoulderWidth: 0.45,
         chestWidth: 0.48,
         waistWidth: 0.45,
         hemWidth: 0.48,
         height: 1.48,
         depthTop: 0.15,
         depthBottom: 0.18,
         foldAmplitude: 0.024,
         neckDrop: 0.16
      }),
      fallbackMat
   );
   fallbackTorso.position.y = -1.03;
   fallbackGroup.add(fallbackTorso);
   garmentBody.add(fallbackGroup);

   const loader = new GLTFLoader();
   loader.load(
      '/models/tank_top_3d_cloth.glb',
      (gltf) => {
         const model = gltf.scene;
         model.updateMatrixWorld(true);

         const box = new THREE.Box3().setFromObject(model);
         const size = new THREE.Vector3();
         const center = new THREE.Vector3();
         box.getSize(size);
         box.getCenter(center);

         const targetHeight = 1.56;
         const scale = size.y > 0 ? targetHeight / size.y : 1.92;

         model.scale.setScalar(scale);
         model.position.set(
            -center.x * scale,
            -0.27 - box.max.y * scale,
            -center.z * scale
         );

         model.traverse((obj) => {
            if (obj.isMesh) {
               obj.userData.garmentId = 'tank';
               obj.castShadow = false;
               obj.receiveShadow = false;

               obj.geometry?.computeBoundingBox();
               const bb = obj.geometry?.boundingBox;
               const localMinY = bb ? bb.min.y : -0.011;
               const localMaxY = bb ? bb.max.y : 0.8;

               if (obj.material) {
                  const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
                  mats.forEach((m) => {
                     if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
                     m.bumpMap = m.bumpMap || cottonTex;
                     m.bumpScale = 0.014;
                     m.roughnessMap = m.roughnessMap || cottonTex;
                     if ('sheen' in m) {
                        m.sheen = 0.16;
                        m.sheenRoughness = 0.9;
                        m.sheenColor?.setHex?.(0x707582);
                     }
                     if ('specularIntensity' in m) m.specularIntensity = 0.05;
                     m.roughness = 0.95;
                     m.metalness = 0.0;
                     m.envMapIntensity = 0.34;
                     m.color.setHex(0x636770);
                     attachClothWaveShader(m, clothUniform, localMinY, localMaxY);
                  });
               }
            }
         });

         garmentBody.remove(fallbackGroup);
         fallbackTorso.geometry.dispose();
         fallbackMat.dispose();
         garmentBody.add(model);
         onLoaded?.();
      },
      undefined,
      () => {
         // Keep sculpted fallback cleanly if network/GLB fails
      }
   );
}

/**
 * Builds the 6 curated hanging garments cleanly with cloth physics and realistic matte studio textiles.
 */
export function buildShowroomGarments({ onModelUpdate } = {}) {
   const cottonTex = createFabricTexture('cotton');
   const twillTex = createFabricTexture('twill');
   const fleeceTex = createFabricTexture('fleece');
   const nylonTex = createFabricTexture('nylon');
   const knitTex = createFabricTexture('knit');

   const steelHookMat = new THREE.MeshStandardMaterial({
      color: 0xc8ccd4,
      metalness: 0.90,
      roughness: 0.22,
      envMapIntensity: 1.15
   });

   const steelZipMat = new THREE.MeshStandardMaterial({
      color: 0xd0d4dc,
      metalness: 0.92,
      roughness: 0.24,
      envMapIntensity: 1.1
   });

   const contouredPolymerMat = new THREE.MeshPhysicalMaterial({
      color: 0x16171b,
      metalness: 0.06,
      roughness: 0.42,
      clearcoat: 0.18,
      clearcoatRoughness: 0.55
   });

   const buttonMat = new THREE.MeshPhysicalMaterial({
      color: 0x141518,
      roughness: 0.28,
      metalness: 0.18,
      clearcoat: 0.35
   });

   const specs = [
      {
         id: 'tee',
         title: 'Obsidian 320GSM Tee',
         category: 'T-Shirts',
         tag: 'Essential Drop',
         shoulderSpan: 0.68,
         build: (group, clothUniform) => {
            const mat = new THREE.MeshPhysicalMaterial({
               color: 0x1e2024,
               roughness: 0.92,
               metalness: 0.0,
               bumpMap: cottonTex,
               bumpScale: 0.018,
               sheen: 0.22,
               sheenRoughness: 0.86,
               sheenColor: new THREE.Color(0x4a4f5a),
               specularIntensity: 0.05,
               envMapIntensity: 0.38
            });
            attachClothWaveShader(mat, clothUniform, -0.71, 0.71);

            const torso = new THREE.Mesh(createSculptedTorso({
               shoulderWidth: 0.72,
               chestWidth: 0.65,
               waistWidth: 0.62,
               hemWidth: 0.64,
               height: 1.42,
               foldAmplitude: 0.026
            }), mat);
            torso.position.y = -1.04;
            group.add(torso);

            const collar = new THREE.Mesh(
               new THREE.TorusGeometry(0.22, 0.042, 16, 36),
               new THREE.MeshPhysicalMaterial({
                  color: 0x18191d,
                  roughness: 0.95,
                  bumpMap: knitTex,
                  bumpScale: 0.02,
                  sheen: 0.2,
                  sheenColor: new THREE.Color(0x454952)
               })
            );
            collar.rotation.x = Math.PI / 2 + 0.16;
            collar.position.set(0, -0.35, 0.02);
            group.add(collar);

            [-1, 1].forEach((side) => {
               addSleeveWithShoulderCap(group, mat, {
                  x: side * 0.56,
                  y: -0.49,
                  length: 0.54,
                  topRadius: 0.165,
                  cuffRadius: 0.145,
                  side
               });
            });
         }
      },
      {
         id: 'shirt',
         title: 'Atelier Camp Overshirt',
         category: 'Shirts',
         tag: 'Tailored Layer',
         shoulderSpan: 0.70,
         build: (group, clothUniform) => {
            const mat = new THREE.MeshPhysicalMaterial({
               color: 0xc5bfb3,
               roughness: 0.86,
               metalness: 0.0,
               bumpMap: twillTex,
               bumpScale: 0.018,
               sheen: 0.24,
               sheenRoughness: 0.82,
               sheenColor: new THREE.Color(0xede7dc),
               specularIntensity: 0.06,
               envMapIntensity: 0.42
            });
            attachClothWaveShader(mat, clothUniform, -0.75, 0.75);

            const torso = new THREE.Mesh(createSculptedTorso({
               shoulderWidth: 0.74,
               chestWidth: 0.64,
               waistWidth: 0.60,
               hemWidth: 0.63,
               height: 1.50,
               foldAmplitude: 0.020
            }), mat);
            torso.position.y = -1.08;
            group.add(torso);

            [-1, 1].forEach((side) => {
               const flap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.13, 0.03), mat);
               flap.position.set(side * 0.15, -0.38, 0.15);
               flap.rotation.z = side * -0.45;
               flap.rotation.y = side * 0.25;
               group.add(flap);
            });

            const placket = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.28, 0.025), mat);
            placket.position.set(0, -1.16, 0.205);
            group.add(placket);

            for (let b = 0; b < 5; b++) {
               const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.015, 16), buttonMat);
               btn.rotation.x = Math.PI / 2;
               btn.position.set(0, -0.60 - b * 0.24, 0.225);
               group.add(btn);
            }

            [-1, 1].forEach((side) => {
               const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.23, 0.03), mat);
               pocket.position.set(side * 0.25, -0.78, 0.195);
               pocket.rotation.y = side * 0.14;
               group.add(pocket);
            });

            [-1, 1].forEach((side) => {
               addSleeveWithShoulderCap(group, mat, {
                  x: side * 0.58,
                  y: -0.48,
                  length: 1.00,
                  topRadius: 0.155,
                  cuffRadius: 0.10,
                  side
               });
            });
         }
      },
      {
         id: 'tank',
         title: 'Let With The Flow Tank',
         category: 'Tanks',
         tag: 'Signature Piece',
         shoulderSpan: 0.52,
         build: (group, clothUniform) => {
            attachGlbTankTop(group, clothUniform, cottonTex, onModelUpdate);
         }
      },
      {
         id: 'hoodie',
         title: 'Crimson Signature Hoodie',
         category: 'Hoodies',
         tag: 'Best Seller',
         shoulderSpan: 0.72,
         build: (group, clothUniform) => {
            const mat = new THREE.MeshPhysicalMaterial({
               color: 0x8f1219,
               roughness: 0.92,
               metalness: 0.0,
               bumpMap: fleeceTex,
               bumpScale: 0.024,
               sheen: 0.30,
               sheenRoughness: 0.85,
               sheenColor: new THREE.Color(0xc93b42),
               specularIntensity: 0.04,
               envMapIntensity: 0.36
            });
            attachClothWaveShader(mat, clothUniform, -0.71, 0.71);

            const ribMat = new THREE.MeshPhysicalMaterial({
               color: 0x1b1c20,
               roughness: 0.94,
               bumpMap: knitTex,
               bumpScale: 0.022,
               sheen: 0.18,
               sheenColor: new THREE.Color(0x454852),
               specularIntensity: 0.04
            });
            attachClothWaveShader(ribMat, clothUniform, -0.71, 0.71);

            const torso = new THREE.Mesh(createSculptedTorso({
               shoulderWidth: 0.76,
               chestWidth: 0.68,
               waistWidth: 0.64,
               hemWidth: 0.61,
               height: 1.42,
               depthTop: 0.19,
               depthBottom: 0.23,
               foldAmplitude: 0.024
            }), mat);
            torso.position.y = -1.03;
            group.add(torso);

            const hood = new THREE.Mesh(
               new THREE.SphereGeometry(0.31, 24, 20, 0, Math.PI * 2, 0, Math.PI * 0.72),
               mat
            );
            hood.scale.set(1.04, 1.12, 0.98);
            hood.position.set(0, -0.29, -0.05);
            hood.rotation.x = -0.32;
            group.add(hood);

            // Brushed drawcord aglets
            [-1, 1].forEach((side) => {
               const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.32, 10), ribMat);
               cord.position.set(side * 0.075, -0.58, 0.21);
               group.add(cord);
               const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.045, 10), steelZipMat);
               tip.position.set(side * 0.075, -0.74, 0.21);
               group.add(tip);
            });

            const ribHem = new THREE.Mesh(
               new THREE.CylinderGeometry(0.625, 0.59, 0.15, 28),
               ribMat
            );
            ribHem.scale.set(1.0, 1, 0.39);
            ribHem.position.set(0, -1.78, 0.015);
            group.add(ribHem);

            const pocket = new THREE.Mesh(
               new THREE.BoxGeometry(0.64, 0.32, 0.06),
               mat
            );
            pocket.position.set(0, -1.40, 0.22);
            group.add(pocket);

            [-1, 1].forEach((side) => {
               addSleeveWithShoulderCap(group, mat, {
                  x: side * 0.60,
                  y: -0.49,
                  length: 1.0,
                  topRadius: 0.18,
                  cuffRadius: 0.11,
                  side
               });

               const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.10, 0.11, 16), ribMat);
               cuff.position.set(side * 1.28, -1.46, 0.05);
               cuff.rotation.z = side * 0.38;
               group.add(cuff);
            });
         }
      },
      {
         id: 'jacket',
         title: 'Stealth Bomber Jacket',
         category: 'Jackets',
         tag: 'New Drop',
         shoulderSpan: 0.74,
         build: (group, clothUniform) => {
            const mat = new THREE.MeshPhysicalMaterial({
               color: 0x1a1c21,
               roughness: 0.54,
               metalness: 0.08,
               bumpMap: nylonTex,
               bumpScale: 0.014,
               sheen: 0.25,
               sheenRoughness: 0.65,
               sheenColor: new THREE.Color(0x525763),
               envMapIntensity: 0.62
            });
            attachClothWaveShader(mat, clothUniform, -0.66, 0.66);

            const ribMat = new THREE.MeshPhysicalMaterial({
               color: 0x111216,
               roughness: 0.90,
               bumpMap: knitTex,
               bumpScale: 0.02
            });
            attachClothWaveShader(ribMat, clothUniform, -0.66, 0.66);

            const torso = new THREE.Mesh(createSculptedTorso({
               shoulderWidth: 0.78,
               chestWidth: 0.70,
               waistWidth: 0.65,
               hemWidth: 0.59,
               height: 1.32,
               depthTop: 0.20,
               depthBottom: 0.22,
               foldAmplitude: 0.014
            }), mat);
            torso.position.y = -0.99;
            group.add(torso);

            const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.14, 24, 1, true), ribMat);
            collar.position.set(0, -0.32, 0);
            group.add(collar);

            const zipTrack = new THREE.Mesh(new THREE.BoxGeometry(0.032, 1.22, 0.03), steelZipMat);
            zipTrack.position.set(0, -1.03, 0.235);
            group.add(zipTrack);

            const zipPull = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.08, 0.045), steelZipMat);
            zipPull.position.set(0, -0.48, 0.255);
            group.add(zipPull);

            const ribHem = new THREE.Mesh(new THREE.CylinderGeometry(0.61, 0.58, 0.15, 28), ribMat);
            ribHem.scale.set(1.0, 1, 0.39);
            ribHem.position.set(0, -1.69, 0.015);
            group.add(ribHem);

            [-1, 1].forEach((side) => {
               addSleeveWithShoulderCap(group, mat, {
                  x: side * 0.62,
                  y: -0.48,
                  length: 0.98,
                  topRadius: 0.185,
                  cuffRadius: 0.105,
                  side
               });
               const welt = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.24, 0.03), ribMat);
               welt.position.set(side * 0.33, -1.32, 0.21);
               welt.rotation.z = side * 0.18;
               group.add(welt);
            });

            const utilityPocket = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 0.05), mat);
            utilityPocket.position.set(-0.96, -0.82, 0.15);
            utilityPocket.rotation.z = -0.5;
            group.add(utilityPocket);
         }
      },
      {
         id: 'polo',
         title: 'Merino Knit Polo',
         category: 'Polos',
         tag: 'Fine Knit',
         shoulderSpan: 0.66,
         build: (group, clothUniform) => {
            const mat = new THREE.MeshPhysicalMaterial({
               color: 0x2c2f36,
               roughness: 0.88,
               metalness: 0.0,
               bumpMap: knitTex,
               bumpScale: 0.022,
               sheen: 0.24,
               sheenRoughness: 0.82,
               sheenColor: new THREE.Color(0x696e7a),
               specularIntensity: 0.05,
               envMapIntensity: 0.38
            });
            attachClothWaveShader(mat, clothUniform, -0.72, 0.72);

            const torso = new THREE.Mesh(createSculptedTorso({
               shoulderWidth: 0.70,
               chestWidth: 0.62,
               waistWidth: 0.57,
               hemWidth: 0.59,
               height: 1.44,
               foldAmplitude: 0.018
            }), mat);
            torso.position.y = -1.05;
            group.add(torso);

            [-1, 1].forEach((side) => {
               const flap = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.11, 0.03), mat);
               flap.position.set(side * 0.14, -0.37, 0.15);
               flap.rotation.z = side * -0.42;
               group.add(flap);
            });

            const placket = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.36, 0.03), mat);
            placket.position.set(0, -0.58, 0.21);
            group.add(placket);

            for (let b = 0; b < 3; b++) {
               const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.014, 14), buttonMat);
               btn.rotation.x = Math.PI / 2;
               btn.position.set(0, -0.45 - b * 0.105, 0.228);
               group.add(btn);
            }

            [-1, 1].forEach((side) => {
               addSleeveWithShoulderCap(group, mat, {
                  x: side * 0.55,
                  y: -0.48,
                  length: 0.50,
                  topRadius: 0.155,
                  cuffRadius: 0.125,
                  side
               });
            });
         }
      }
   ];

   return specs.map((spec) => {
      const clothUniform = { value: new THREE.Vector4(0, 0, 0, 0) };
      const root = new THREE.Group();
      const hanger = createRealisticHanger(steelHookMat, contouredPolymerMat, {
         shoulderSpan: spec.shoulderSpan || 0.68
      });
      root.add(hanger);

      const garmentBody = new THREE.Group();
      spec.build(garmentBody, clothUniform);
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
         physics: {
            swingAngle: 0,
            swingVel: 0,
            smoothSpinVel: 0,
            prevRotY: 0
         }
      };
   });
}
