const crypto = require('crypto');
const sharp = require('sharp');
const { isR2Configured, uploadToR2 } = require('../config/r2Config');

// Card/grid copy saved next to every product photo as "<original>.640.webp".
// Keep in sync with R2_THUMB_SUFFIX in client/src/utils/imageOptimizer.js.
const THUMB_SUFFIX = '.640.webp';
const THUMB_WIDTH = 640;
const PRODUCT_FOLDER = 'latest-smart/products';
// Ends the file name of every flat photo, so the site can tell it from a photo on a model.
// Keep in sync with isFlatPhoto in client/src/utils/imageOptimizer.js.
const FLAT_SUFFIX = '-flat.webp';

sharp.cache(false);
sharp.concurrency(1); // Render free instances have very little memory

async function makeThumbnail(buffer) {
   return sharp(buffer, { failOn: 'none' })
      .rotate()
      .resize({ width: THUMB_WIDTH, withoutEnlargement: true })
      .webp({ quality: 80, effort: 4, smartSubsample: true })
      .toBuffer();
}

// Every flat cut-out photo is laid out the same way, so pieces match in size side by side
const FLAT = { width: 1400, height: 1738, top: 0.76, trousers: 0.92, maxWidth: 0.92 };

/** Where the garment sits in a transparent photo, or null when it has no transparency or nothing in it. */
async function garmentBox(buffer) {
   const { hasAlpha, format } = await sharp(buffer, { failOn: 'none' }).metadata();
   if (!hasAlpha) return null;
   const { data, info } = await sharp(buffer, { failOn: 'none' }).rotate().extractChannel('alpha').raw().toBuffer({ resolveWithObject: true });
   let left = info.width, right = -1, top = info.height, bottom = -1;
   for (let y = 0; y < info.height; y++) {
      for (let x = 0; x < info.width; x++) {
         if (data[y * info.width + x] <= 40) continue;
         if (x < left) left = x;
         if (x > right) right = x;
         if (y < top) top = y;
         bottom = y;
      }
   }
   return right < 0 ? null : { left, top, width: right - left + 1, height: bottom - top + 1, photo: info, format };
}

/** How much to enlarge a flat garment for the shared layout. Null for photos on a model, which run to the edge. */
function flatFit(box) {
   if (!box) return null;
   const { left, top, width, height, photo } = box;
   const gap = (px, side) => px / side > 0.02;
   const isFlat = gap(left, photo.width) && gap(photo.width - left - width, photo.width) && gap(top, photo.height) && gap(photo.height - top - height, photo.height);
   if (!isFlat) return null;
   const share = width / height < 0.7 ? FLAT.trousers : FLAT.top;
   return Math.min((FLAT.height * share) / height, (FLAT.width * FLAT.maxWidth) / width);
}

/** Centres a flat garment at the shared size. Returns null for any other photo, and the same file when it already fits. */
async function evenOutFlatPhoto(buffer) {
   const box = await garmentBox(buffer);
   const fit = flatFit(box);
   if (!fit) return null;
   const width = Math.round(box.width * fit);
   const height = Math.round(box.height * fit);
   const left = Math.round((FLAT.width - width) / 2);
   const top = Math.round((FLAT.height - height) / 2);
   const near = (a, b) => Math.abs(a - b) <= 6;
   if (box.format === 'webp' && box.photo.width === FLAT.width && box.photo.height === FLAT.height && near(box.left, left) && near(box.top, top) && near(box.height, height)) return buffer;

   const clear = { r: 0, g: 0, b: 0, alpha: 0 };
   return sharp(buffer, { failOn: 'none' })
      .rotate()
      .extract({ left: box.left, top: box.top, width: box.width, height: box.height })
      .resize(width, height, { fit: 'fill' })
      .extend({ left, top, right: FLAT.width - width - left, bottom: FLAT.height - height - top, background: clear })
      .webp({ quality: 90, alphaQuality: 100, effort: 4, smartSubsample: true })
      .toBuffer();
}

/** Uploads one photo plus its 640px copy. Returns the original's { url, public_id }. */
async function uploadImageWithThumbnail({ buffer, originalName, mimeType, folder }) {
   let key;
   if (folder === PRODUCT_FOLDER && /^image\/(png|webp|avif)$/i.test(mimeType || '')) {
      try {
         const even = await evenOutFlatPhoto(buffer);
         if (even) {
            buffer = even;
            mimeType = 'image/webp';
            key = `${folder}/${Date.now()}-${crypto.randomBytes(6).toString('hex')}${FLAT_SUFFIX}`;
         }
      } catch (err) {
         console.warn(`[images] Kept ${originalName} at its own size: ${err.message}`);
      }
   }
   const original = await uploadToR2({ buffer, originalName, mimeType, folder, key });
   if (/^image\/(jpe?g|png|webp|avif|gif)$/i.test(mimeType || '')) {
      try {
         const thumb = await makeThumbnail(buffer);
         await uploadToR2({ buffer: thumb, mimeType: 'image/webp', key: `${original.public_id}${THUMB_SUFFIX}` });
      } catch (err) {
         // The site falls back to the full-size photo if a copy is missing
         console.warn(`[images] Could not create 640px copy for ${original.public_id}: ${err.message}`);
      }
   }
   return original;
}

/**
 * One-time catch-up: creates 640px copies for product photos uploaded before copies existed.
 * Safe to run on every start; it only adds missing files and never touches the originals.
 */
async function backfillProductThumbnails() {
   if (!isR2Configured()) return;
   const { isDevStore, isDatabaseReady } = require('../config/database');
   if (isDevStore() || !isDatabaseReady()) return;
   const Product = require('../models/Product');
   const publicBase = process.env.R2_PUBLIC_URL.trim().replace(/\/$/, '');

   const products = await Product.find({}, { images: 1 }).lean();
   const urls = [...new Set(products.flatMap((p) => p.images || []))].filter(
      (u) => typeof u === 'string' && u.startsWith(`${publicBase}/`) && !u.endsWith(THUMB_SUFFIX)
   );

   let created = 0;
   for (const url of urls) {
      try {
         const head = await fetch(`${url}${THUMB_SUFFIX}`, { method: 'HEAD' });
         if (head.ok) continue;
         const res = await fetch(url);
         if (!res.ok) continue;
         const thumb = await makeThumbnail(Buffer.from(await res.arrayBuffer()));
         const key = `${url.slice(publicBase.length + 1)}${THUMB_SUFFIX}`;
         await uploadToR2({ buffer: thumb, mimeType: 'image/webp', key });
         created += 1;
      } catch (err) {
         console.warn(`[images] Backfill skipped ${url}: ${err.message}`);
      }
   }
   if (created) console.log(`[images] Created ${created} missing 640px product photo copies.`);
}

/**
 * Evens out flat photos uploaded before uploads did it themselves. Each one is saved as a new file and the
 * product points at it; the old file stays. Photos already named as flat are left alone, so it can run on every start.
 */
async function evenOutProductPhotos() {
   if (!isR2Configured()) return;
   const { isDevStore, isDatabaseReady } = require('../config/database');
   if (isDevStore() || !isDatabaseReady()) return;
   const Product = require('../models/Product');
   const publicBase = process.env.R2_PUBLIC_URL.trim().replace(/\/$/, '');

   let changed = 0;
   for (const product of await Product.find({}, { images: 1 }).lean()) {
      for (const url of product.images || []) {
         if (typeof url !== 'string' || !url.startsWith(`${publicBase}/`) || url.endsWith(FLAT_SUFFIX)) continue;
         try {
            // The small copy is enough to tell a flat photo from one on a model
            const small = await fetch(`${url}${THUMB_SUFFIX}`);
            if (small.ok && !flatFit(await garmentBox(Buffer.from(await small.arrayBuffer())))) continue;
            const res = await fetch(url);
            if (!res.ok) continue;
            const even = await evenOutFlatPhoto(Buffer.from(await res.arrayBuffer()));
            if (!even) continue;
            const saved = await uploadImageWithThumbnail({ buffer: even, originalName: 'photo.webp', mimeType: 'image/webp', folder: PRODUCT_FOLDER });
            const done = await Product.updateOne({ _id: product._id, images: url }, { $set: { 'images.$': saved.url } });
            changed += done.modifiedCount;
         } catch (err) {
            console.warn(`[images] Could not even out ${url}: ${err.message}`);
         }
      }
   }
   if (changed) require('./productCache').clearProductCache();
   if (changed) console.log(`[images] Evened out ${changed} flat product photos.`);
   return changed;
}

module.exports = { THUMB_SUFFIX, uploadImageWithThumbnail, backfillProductThumbnails, evenOutFlatPhoto, evenOutProductPhotos };
