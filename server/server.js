const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '.env') });

const { createApp } = require('./app');
const { connectDB } = require('./config/database');

const PORT = process.env.PORT || 5001;
const app = createApp();

app.listen(PORT, '0.0.0.0', () => {
   console.log(`Server running on port ${PORT}`);
});

connectDB()
   .then((ok) => {
      if (!ok) return;
      require('./utils/orderStock')
         .runOrderMaintenance()
         .catch((err) => console.warn('[orders] Maintenance failed:', err.message));
      // In the background, after startup settles: create missing 640px photo copies, then match the size of flat photos
      setTimeout(() => {
         const images = require('./utils/imageVariants');
         images
            .backfillProductThumbnails()
            .then(() => images.evenOutProductPhotos())
            .catch((err) => console.warn('[images] Photo upkeep failed:', err.message));
      }, 15000);
   })
   .catch(() => {});
