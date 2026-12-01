const express = require('express');
const router = express.Router();
const multer = require('multer');
const { upload: cloudinaryUpload } = require('../config/cloudinaryConfig');
const { isR2Configured, uploadToR2 } = require('../config/r2Config');
const { protect } = require('../middleware/authMiddleware');

const memoryUpload = multer({
   storage: multer.memoryStorage(),
   limits: { fileSize: 10 * 1024 * 1024 }
});

// Middleware to restrict access to admins only
const admin = (req, res, next) => {
   if (req.user && req.user.role === 'admin') {
      next();
   } else {
      res.status(401).json({ success: false, message: 'Not authorized as an admin' });
   }
};

function handleUpload(maxFiles, folder) {
   return (req, res) => {
      if (isR2Configured()) {
         memoryUpload.array('images', maxFiles)(req, res, async (err) => {
            if (err) {
               console.error('Multer R2 upload error:', err);
               return res.status(500).json({
                  success: false,
                  message: err.message || 'Error during file upload process'
               });
            }

            if (!req.files || req.files.length === 0) {
               return res.status(400).json({ success: false, message: 'No files uploaded' });
            }

            try {
               const uploadedFiles = await Promise.all(
                  req.files.map((file) =>
                     uploadToR2({
                        buffer: file.buffer,
                        originalName: file.originalname,
                        mimeType: file.mimetype,
                        folder
                     })
                  )
               );
               return res.status(200).json({
                  success: true,
                  storage: 'cloudflare-r2',
                  files: uploadedFiles
               });
            } catch (r2Err) {
               console.error('Cloudflare R2 error:', r2Err);
               return res.status(500).json({
                  success: false,
                  message: r2Err.message || 'Failed to store files in Cloudflare R2'
               });
            }
         });
         return;
      }

      // Fallback to Cloudinary when R2 env vars are not set
      cloudinaryUpload.array('images', maxFiles)(req, res, (err) => {
         if (err) {
            console.error('Multer upload error:', err);
            return res.status(500).json({
               success: false,
               message: err.message || 'Error during file upload process'
            });
         }

         if (!req.files || req.files.length === 0) {
            return res.status(400).json({ success: false, message: 'No files uploaded' });
         }

         const uploadedFiles = req.files.map((file) => ({
            url: file.path,
            public_id: file.filename
         }));

         return res.status(200).json({
            success: true,
            storage: 'cloudinary',
            files: uploadedFiles
         });
      });
   };
}

// Route for multiple images upload (max 10)
router.post('/', protect, admin, handleUpload(10, 'latest-smart/products'));

// Route for public uploads (Reviews) - No Auth Required
router.post('/public', handleUpload(8, 'latest-smart/reviews'));

module.exports = router;
