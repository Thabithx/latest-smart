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
      // Create any missing 640px product photo copies in the background, after startup settles
      setTimeout(() => {
         require('./utils/imageVariants')
            .backfillProductThumbnails()
            .catch((err) => console.warn('[images] Backfill failed:', err.message));
      }, 15000);
   })
   .catch(() => {});
