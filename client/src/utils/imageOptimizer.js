/**
 * Maps local static JPG/PNG product & showroom assets to HD WebP (for Product Detail zoom/view),
 * while leaving SVGs and external CDN URLs untouched.
 */
export function toOptimizedImageSrc(src) {
   if (!src || typeof src !== 'string') return src;
   if (src.startsWith('/images/products/') || src.startsWith('/images/showroom/')) {
      if (/\.(jpg|jpeg|png)$/i.test(src)) {
         return src.replace(/\.(jpg|jpeg|png)$/i, '.webp');
      }
   }
   return src;
}

// Every product photo uploaded to Cloudflare R2 also gets a 640px WebP copy saved next to it
// as "<original>.640.webp" (see server/utils/imageVariants.js). Cards and thumbnails use it.
export const R2_THUMB_SUFFIX = '.640.webp';

/**
 * Class that sets a product photo back from its frame, with space around it. Only for the store's own uploads,
 * which are cut out on a transparent background; anything else would show its edges. It sits in the
 * middle, fading out where the photo is cut: above the collar or waistband, and for tops below the hem too.
 */
export function setBackClass(src, isTrousers) {
   if (!/^https:\/\/[^/]+\.r2\.dev\//.test(src || '')) return '';
   return isTrousers ? 'lx-set-back' : 'lx-set-back lx-set-back-fade';
}

/** A garment laid flat, with space all round. The server ends these file names this way (server/utils/imageVariants.js). */
const isFlatPhoto = (src) => /-flat\.webp$/.test(src || '');

/** On a product's own page a flat photo keeps its space; a photo on a model fills the frame, so its cut edges never show. */
export function pieceClass(src) {
   return isFlatPhoto(src) ? 'lx-flat' : '';
}

/**
 * Swaps a failed thumbnail for its full-size original first, then for the fallback image.
 * Use as onError={(e) => handleImageError(e, fallbackSrc)}.
 */
export function handleImageError(e, fallbackSrc) {
   const img = e.currentTarget;
   if (!img) return;
   const current = img.getAttribute('src') || '';
   if (current.endsWith(R2_THUMB_SUFFIX)) {
      img.removeAttribute('srcset');
      img.src = current.slice(0, -R2_THUMB_SUFFIX.length);
      return;
   }
   if (fallbackSrc && current !== fallbackSrc) img.src = fallbackSrc;
}

/**
 * Maps product photos to their small card-sized versions: local JPGs to 380px WebP files,
 * Cloudflare R2 photos to their 640px copies (~5x lighter on slow networks).
 */
export function toThumbnailImageSrc(src) {
   if (!src || typeof src !== 'string') return src;
   if (/^https:\/\/[^/]+\.r2\.dev\//.test(src) && !src.endsWith(R2_THUMB_SUFFIX)) {
      return `${src}${R2_THUMB_SUFFIX}`;
   }
   if (src.startsWith('/images/products/')) {
      if (/-thumb\.webp$/i.test(src)) return src;
      if (/\.(jpg|jpeg|png|webp)$/i.test(src)) {
         return src.replace(/\.(jpg|jpeg|png|webp)$/i, '-thumb.webp');
      }
   }
   return toOptimizedImageSrc(src);
}

/**
 * Downscales & encodes user-selected admin/review images to HD WebP in-browser before uploading
 * so Product Details stays crisp while preventing multi-megabyte uploads.
 */
export function compressImageFileForUpload(file, { maxWidth = 1100, quality = 0.82 } = {}) {
   return new Promise((resolve) => {
      if (!file || !file.type?.startsWith('image/') || file.type === 'image/svg+xml' || file.size <= 110 * 1024) {
         resolve(file);
         return;
      }

      const objectUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
         URL.revokeObjectURL(objectUrl);
         try {
            const scale = img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1;
            const targetW = Math.max(1, Math.round(img.naturalWidth * scale));
            const targetH = Math.max(1, Math.round(img.naturalHeight * scale));

            const canvas = document.createElement('canvas');
            canvas.width = targetW;
            canvas.height = targetH;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
               resolve(file);
               return;
            }
            ctx.drawImage(img, 0, 0, targetW, targetH);

            canvas.toBlob(
               (blob) => {
                  if (!blob || blob.size >= file.size) {
                     resolve(file);
                     return;
                  }
                  const baseName = file.name.replace(/\.[^.]+$/, '');
                  resolve(new File([blob], `${baseName}.webp`, { type: 'image/webp', lastModified: Date.now() }));
               },
               'image/webp',
               quality
            );
         } catch {
            resolve(file);
         }
      };
      img.onerror = () => {
         URL.revokeObjectURL(objectUrl);
         resolve(file);
      };
      img.src = objectUrl;
   });
}
