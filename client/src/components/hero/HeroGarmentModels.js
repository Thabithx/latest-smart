import * as THREE from 'three';

/**
 * Generates a subtle procedural woven fabric bump/roughness texture on canvas
 * so 3D garments catch studio lights like real textiles with zero network fetch.
 */
function createFabricTexture(type = 'cotton') {
   const size = 128;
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
            const diag = (x + y) % 6 < 3 ? 18 : -18;
            val += diag + (Math.random() - 0.5) * 14;
         } else if (type === 'fleece') {
            val += (Math.random() - 0.5) * 34;
         } else if (type === 'nylon') {
            const grid = (x % 8 === 0 || y % 8 === 0) ? 14 : -4;
            val += grid + (Math.random() - 0.5) * 8;
         } else {
            const weave = ((x % 4 < 2) ^ (y % 4 < 2)) ? 10 : -10;
            val += weave + (Math.random() - 0.5) * 12;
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
 * Builds a realistic matte-obsidian + brushed-steel hanger with hook.
 */
function createRealisticHanger(steelMat, woodMat) {
   const hangerGroup = new THREE.Group();

   const hookCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.05, -0.02),
      new THREE.Vector3(0.055, 0.04, 0),
      new THREE.Vector3(0.055, -0.02, 0),
      new THREE.Vector3(0, -0.08, 0),
      new THREE.Vector3(0, -0.22, 0)
   ]);
   const hookGeo = new THREE.TubeGeometry(hookCurve, 24, 0.015, 12, false);
   const hookMesh = new THREE.Mesh(hookGeo, steelMat);
   hangerGroup.add(hookMesh);

   const ferrule = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.028, 0.055, 16),
      steelMat
   );
   ferrule.position.set(0, -0.22, 0);
   hangerGroup.add(ferrule);

   const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.74, -0.46, 0.02),
      new THREE.Vector3(-0.42, -0.32, 0.03),
      new THREE.Vector3(0, -0.25, 0),
      new THREE.Vector3(0.42, -0.32, 0.03),
      new THREE.Vector3(0.74, -0.46, 0.02)
   ]);
   const armGeo = new THREE.TubeGeometry(armCurve, 28, 0.028, 12, false);
   const armMesh = new THREE.Mesh(armGeo, woodMat);
   hangerGroup.add(armMesh);

   const inlay = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.018, 0.06),
      new THREE.MeshStandardMaterial({ color: 0xD71920, roughness: 0.4, metalness: 0.2 })
   );
   inlay.position.set(0, -0.255, 0.005);
   hangerGroup.add(inlay);

   return hangerGroup;
}

/**
 * Builds the 5 distinct hanging garments for the interactive showroom.
 */
export function buildShowroomGarments() {
   const cottonTex = createFabricTexture('cotton');
   const twillTex = createFabricTexture('twill');
   const fleeceTex = createFabricTexture('fleece');
   const nylonTex = createFabricTexture('nylon');

   const steelMat = new THREE.MeshStandardMaterial({
      color: 0xd4d4d8,
      metalness: 0.88,
      roughness: 0.24
   });

   const hangerWoodMat = new THREE.MeshStandardMaterial({
      color: 0x1a1a1d,
      metalness: 0.15,
      roughness: 0.52
   });

   const buttonMat = new THREE.MeshStandardMaterial({
      color: 0x111113,
      roughness: 0.3,
      metalness: 0.2
   });

   const redAccentMat = new THREE.MeshStandardMaterial({
      color: 0xD71920,
      roughness: 0.45,
      metalness: 0.1
   });

   const specs = [
      {
         id: 'tee',
         title: 'Obsidian 320GSM Tee',
         category: 'T-Shirts',
         price: 'LKR 5,800',
         tag: 'Essential Drop',
         build: (group) => {
            const mat = new THREE.MeshStandardMaterial({
               color: 0x19191d,
               roughness: 0.88,
               metalness: 0.04,
               bumpMap: cottonTex,
               bumpScale: 0.012
            });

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
               new THREE.TorusGeometry(0.22, 0.042, 14, 32),
               new THREE.MeshStandardMaterial({ color: 0x131316, roughness: 0.92, bumpMap: cottonTex, bumpScale: 0.015 })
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

            const tag = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.03, 0.02), redAccentMat);
            tag.position.set(-0.48, -1.69, 0.22);
            group.add(tag);
         }
      },
      {
         id: 'shirt',
         title: 'Atelier Camp Overshirt',
         category: 'Shirts',
         price: 'LKR 8,400',
         tag: 'Tailored Layer',
         build: (group) => {
            const mat = new THREE.MeshStandardMaterial({
               color: 0xdcd6cb,
               roughness: 0.78,
               metalness: 0.03,
               bumpMap: twillTex,
               bumpScale: 0.014
            });

            const torso = new THREE.Mesh(createSculptedTorso({
               shoulderWidth: 0.74,
               chestWidth: 0.64,
               waistWidth: 0.60,
               hemWidth: 0.63,
               height: 1.50,
               foldAmplitude: 0.018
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
               const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.015, 14), buttonMat);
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
         id: 'hoodie',
         title: 'Crimson Signature Hoodie',
         category: 'Hoodies',
         price: 'LKR 10,900',
         tag: 'Best Seller',
         build: (group) => {
            const mat = new THREE.MeshStandardMaterial({
               color: 0x9e1118,
               roughness: 0.9,
               metalness: 0.03,
               bumpMap: fleeceTex,
               bumpScale: 0.02
            });
            const ribMat = new THREE.MeshStandardMaterial({
               color: 0x1c1c20,
               roughness: 0.88,
               bumpMap: cottonTex,
               bumpScale: 0.018
            });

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
         price: 'LKR 18,500',
         tag: 'New Drop',
         build: (group) => {
            const mat = new THREE.MeshStandardMaterial({
               color: 0x17181c,
               roughness: 0.42,
               metalness: 0.16,
               bumpMap: nylonTex,
               bumpScale: 0.01
            });
            const ribMat = new THREE.MeshStandardMaterial({
               color: 0x101013,
               roughness: 0.85
            });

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

            const zipTrack = new THREE.Mesh(new THREE.BoxGeometry(0.032, 1.22, 0.03), steelMat);
            zipTrack.position.set(0, -1.03, 0.235);
            group.add(zipTrack);

            const zipPull = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.08, 0.045), steelMat);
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
            });

            const utilityPocket = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 0.05), mat);
            utilityPocket.position.set(-0.96, -0.82, 0.15);
            utilityPocket.rotation.z = -0.5;
            group.add(utilityPocket);

            const redPull = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.02), redAccentMat);
            redPull.position.set(-0.99, -0.94, 0.16);
            redPull.rotation.z = -0.35;
            group.add(redPull);
         }
      },
      {
         id: 'polo',
         title: 'Merino Knit Polo',
         category: 'Premium Polos',
         price: 'LKR 7,500',
         tag: 'Fine Knit',
         build: (group) => {
            const mat = new THREE.MeshStandardMaterial({
               color: 0x2c2d33,
               roughness: 0.82,
               metalness: 0.05,
               bumpMap: cottonTex,
               bumpScale: 0.018
            });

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

            const mark = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.018, 0.02), redAccentMat);
            mark.position.set(0.24, -0.68, 0.21);
            group.add(mark);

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
      const root = new THREE.Group();
      const hanger = createRealisticHanger(steelMat, hangerWoodMat);
      root.add(hanger);

      const garmentBody = new THREE.Group();
      spec.build(garmentBody);
      root.add(garmentBody);

      root.traverse((obj) => {
         if (obj.isMesh) {
            obj.userData.garmentId = spec.id;
            obj.castShadow = true;
            obj.receiveShadow = true;
         }
      });

      return {
         ...spec,
         group: root,
         physics: {
            swingAngle: 0,
            swingVel: 0,
            twistAngle: 0,
            twistVel: 0
         }
      };
   });
}
