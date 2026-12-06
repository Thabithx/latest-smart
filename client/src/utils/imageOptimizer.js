/**
 * Maps local static JPG product/showroom assets to pre-built ultra-lightweight WebP files
 * while keeping SVGs and external CDN URLs untouched.
 */
export function toOptimizedImageSrc(src) {
   if (!src || typeof src !== 'string') return src;
   if (src.startsWith('/images/products/') || src.startsWith('/images/showroom/')) {
      if (src.endsWith('.jpg') || src.endsWith('.jpeg') || src.endsWith('.png')) {
         return src.replace(/\.(jpg|jpeg|png)$/i, '.webp');
      }
   }
   return src;
}

/**
 * Downscales & encodes user-selected admin/review images to WebP in-browser before uploading
 * so storefront uploads never serve multi-megabyte raw camera photos.
 */
export function compressImageFileForUpload(file, { maxWidth = 1100, quality = 0.80 } = {}) {
   return new Promise((resolve) => {
      if (!file || !file.type?.startsWith('image/') || file.type === 'image/svg+xml' || file.size <= 90 * 1024) {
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

            const targetMime = 'image/webp';
            canvas.toBlob(
               (blob) => {
                  if (!blob || blob.size >= file.size) {
                     resolve(file);
                     return;
                  }
                  const baseName = file.name.replace(/\.[^.]+$/, '');
                  resolve(new File([blob], `${baseName}.webp`, { type: targetMime, lastModified: Date.now() }));
               },
               targetMime,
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
