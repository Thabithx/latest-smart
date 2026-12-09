const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const hpp = require('hpp');
const compression = require('compression');
const { connectDB, isDatabaseReady } = require('./config/database');

const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const cartRoutes = require('./routes/cartRoutes');
const orderRoutes = require('./routes/orderRoutes');
const userRoutes = require('./routes/userRoutes');
const adminRoutes = require('./routes/adminRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const newsletterRoutes = require('./routes/newsletterRoutes');
const contactRoutes = require('./routes/contactRoutes');
const faqRoutes = require('./routes/faqRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const fadarRoutes = require('./routes/fadarRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const settingsRoutes = require('./routes/settingsRoutes');
const discountRoutes = require('./routes/discountRoutes');
const enterpriseRoutes = require('./routes/enterpriseRoutes');
const feedController = require('./controllers/feedController');

/**
 * Builds the configured Express application without binding a TCP listener or calling dotenv,
 * allowing reuse across both Node (`server.js`) and Cloudflare Workers (`worker.js`).
 */
function createApp({ enableRateLimit = true } = {}) {
   const app = express();
   app.set('trust proxy', 1);

   const baseAllowedOrigins = [
      'https://latestsmartclothing.com',
      'https://www.latestsmartclothing.com',
      'https://latest-smart-store.01frost2222.workers.dev',
      'https://luzziopremium.com',
      'https://www.luzziopremium.com',
      'https://luzzio.vercel.app',
      'http://localhost:5173',
      'http://localhost:5174',
      'http://localhost:5177',
      'http://localhost:4178'
   ];

   const corsOptions = {
      origin: function (origin, callback) {
         if (!origin) return callback(null, true);

         const clientUrl = process.env.CLIENT_URL;
         const dynamicAllowed = clientUrl ? [...baseAllowedOrigins, clientUrl] : baseAllowedOrigins;

         const isAllowed = dynamicAllowed.some((allowed) => origin.startsWith(allowed)) ||
            origin.includes('latestsmartclothing.com') ||
            origin.includes('luzziopremium.com') ||
            origin.includes('latestsmart.lk') ||
            origin.includes('pages.dev') ||
            origin.includes('workers.dev') ||
            origin.includes('onrender.com');

         if (isAllowed || process.env.NODE_ENV !== 'production') {
            callback(null, true);
         } else {
            console.warn(`CORS Blocked Origin: ${origin}`);
            callback(null, true);
         }
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept'],
      optionsSuccessStatus: 200
   };
   app.use(cors(corsOptions));
   app.use(compression());

   app.use(helmet());
   app.use(mongoSanitize());
   app.use(hpp());

   if (enableRateLimit) {
      const limiter = rateLimit({
         windowMs: 10 * 60 * 1000,
         max: 1000,
         message: 'Too many requests from this IP, please try again after 10 minutes',
         standardHeaders: true,
         legacyHeaders: false
      });
      app.use('/api', limiter);
   }

   app.use('/api/payments/webhook', express.raw({ type: 'application/json' }));
   // Admin product saves (size charts, variants, image lists), bulk edits and imports exceed 10kb
   app.use(express.json({ limit: '5mb' }));
   app.use(express.urlencoded({ extended: true, limit: '1mb' }));

   app.get('/api/health', async (req, res) => {
      const dbOk = await connectDB().catch(() => false);
      res.status(dbOk ? 200 : 503).json({ ok: Boolean(dbOk), mongoConnected: Boolean(dbOk) });
   });

   // Ensure MongoDB connection settles before running route controllers on serverless isolates
   const ensureDatabase = async (req, res, next) => {
      try {
         await connectDB();
      } catch (err) {
         console.error('connectDB error:', err?.message || err);
      }
      if (!isDatabaseReady()) {
         return res.status(503).json({
            success: false,
            message: 'Store is temporarily unavailable. Please try again in a moment.'
         });
      }
      return next();
   };
   app.use('/api', ensureDatabase);
   app.use('/facebook-product-feed', ensureDatabase);

   app.get('/facebook-product-feed', feedController.getFacebookFeed);

   app.use('/api/auth', authRoutes);
   app.use('/api/products', productRoutes);
   app.use('/api/categories', categoryRoutes);
   app.use('/api/cart', cartRoutes);
   app.use('/api/orders', orderRoutes);
   app.use('/api/users', userRoutes);
   app.use('/api/admin', adminRoutes);
   app.use('/api/upload', uploadRoutes);
   app.use('/api/newsletter', newsletterRoutes);
   app.use('/api/contact', contactRoutes);
   app.use('/api/faq', faqRoutes);
   app.use('/api/notifications', notificationRoutes);
   app.use('/api/payments', paymentRoutes);
   app.use('/api/fadar', fadarRoutes);
   app.use('/api/analytics', analyticsRoutes);
   app.use('/api/settings', settingsRoutes);
   app.use('/api/discounts', discountRoutes);
   app.use('/api/enterprise', enterpriseRoutes);

   app.get('/', (req, res) => {
      res.send('Latest Smart API is running...');
   });

   app.use('/api', (req, res) => {
      res.status(404).json({ success: false, message: 'Endpoint not found' });
   });

   // eslint-disable-next-line no-unused-vars
   app.use((err, req, res, next) => {
      const status = Number(err.status || err.statusCode) || 500;
      if (status >= 500) console.error(err.stack || err);
      if (res.headersSent) return;
      let message = 'Internal server error';
      if (status === 413) message = 'Upload or request is too large.';
      else if (status < 500) message = err.expose === false ? 'Bad request' : err.message || 'Bad request';
      else if (process.env.NODE_ENV !== 'production') message = err.message;
      res.status(status).json({ success: false, status: 'error', message });
   });

   return app;
}

module.exports = { createApp };
