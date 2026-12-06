const dns = require('dns');
const mongoose = require('mongoose');

let devMode = false;
let connectPromise = null;
let lastFailureAt = 0;

async function connectWithDnsFallback(mongoUri) {
   try {
      await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 8000 });
   } catch (err) {
      const msg = String(err?.message || '');
      if (mongoUri.startsWith('mongodb+srv://') && /querySrv|ENOTFOUND|EREFUSED|ETIMEOUT/i.test(msg)) {
         console.warn('Local SRV DNS lookup failed, retrying with Cloudflare DNS (1.1.1.1 / 8.8.8.8)...');
         dns.setServers(['1.1.1.1', '8.8.8.8']);
         await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 8000 });
         return;
      }
      throw err;
   }
}

async function connectDB(overrideUri) {
   if (mongoose.connection.readyState === 1) {
      devMode = false;
      return true;
   }

   const mongoUri = overrideUri || process.env.MONGO_URI;
   if (!mongoUri) {
      devMode = true;
      console.warn('MONGO_URI missing — using local dev catalog');
      return false;
   }

   // Avoid blocking every request for 8s when Atlas is temporarily unreachable
   if (!connectPromise && lastFailureAt && Date.now() - lastFailureAt < 15000) {
      return false;
   }

   if (!connectPromise) {
      console.log('Attempting to connect to MongoDB...');
      connectPromise = connectWithDnsFallback(mongoUri)
         .then(() => {
            devMode = false;
            lastFailureAt = 0;
            console.log('Connected to MongoDB');
            return true;
         })
         .catch((err) => {
            console.error('MongoDB connection failed:', err.message);
            devMode = true;
            lastFailureAt = Date.now();
            connectPromise = null;
            console.warn('Using local dev catalog (MongoDB unavailable)');
            return false;
         });
   }

   return connectPromise;
}

function isDevStore() {
   return devMode;
}

module.exports = { connectDB, isDevStore };
