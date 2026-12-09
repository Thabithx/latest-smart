const sharp = require('sharp');
const { isR2Configured, uploadToR2 } = require('../config/r2Config');

// Card/grid copy saved next to every product photo as "<original>.640.webp".
// Keep in sync with R2_THUMB_SUFFIX in client/src/utils/imageOptimizer.js.
const THUMB_SUFFIX = '.640.webp';
const THUMB_WIDTH = 640;

sharp.cache(false);
sharp.concurrency(1); // Render free instances have very little memory

async function makeThumbnail(buffer) {
   return sharp(buffer, { failOn: 'none' })
      .rotate()
      .resize({ width: THUMB_WIDTH, withoutEnlargement: true })
      .webp({ quality: 80, effort: 4, smartSubsample: true })
      .toBuffer();
}

/** Uploads one photo plus its 640px copy. Returns the original's { url, public_id }. */
async function uploadImageWithThumbnail({ buffer, originalName, mimeType, folder }) {
   const original = await uploadToR2({ buffer, originalName, mimeType, folder });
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

module.exports = { THUMB_SUFFIX, uploadImageWithThumbnail, backfillProductThumbnails };
