/**
 * Maps local static JPG/PNG product & showroom assets to HD WebP (for Product Detail zoom/view),
 * while leaving SVGs and external CDN URLs untouched.
 */
export function toOptimizedImageSrc(src) {
   if (!src || typeof src !== 'string') return src;
   if (src.includes('res.cloudinary.com') && src.includes('/image/upload/') && !src.includes('/f_auto')) {
      return src.replace('/image/upload/', '/image/upload/f_auto,q_auto:good,w_1200,c_limit/');
   }
   if (src.startsWith('/images/products/') || src.startsWith('/images/showroom/')) {
      if (/\.(jpg|jpeg|png)$/i.test(src)) {
         return src.replace(/\.(jpg|jpeg|png)$/i, '.webp');
      }
   }
   return src;
}

/**
 * Maps local static JPG product cards/thumbnails to tiny 380px WebP files (~2KB-12KB)
 * and Cloudinary URLs to crisp 520px responsive WebP/AVIF for instant slow-network grids.
 */
export function toThumbnailImageSrc(src) {
   if (!src || typeof src !== 'string') return src;
   if (src.includes('res.cloudinary.com') && src.includes('/image/upload/') && !src.includes('/f_auto')) {
      return src.replace('/image/upload/', '/image/upload/f_auto,q_auto:eco,w_520,c_limit/');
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
