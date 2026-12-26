import axios from 'axios';

let baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';
if (baseUrl && !baseUrl.endsWith('/api')) {
   baseUrl = baseUrl.replace(/\/$/, '') + '/api';
}

const api = axios.create({
   baseURL: baseUrl,
   timeout: 15000
});

// Persistent Stale-While-Revalidate + in-memory cache so slow networks render catalog instantly
const CACHEABLE_PREFIXES = ['/products', '/categories', '/settings', '/faqs'];
const READ_CACHE_TTL_MS = 90 * 1000;
const PERSIST_MAX_AGE_MS = 24 * 60 * 60 * 1000;
const SWR_STORAGE_PREFIX = 'ls_swr_v2:';

const responseCache = new Map();
const inflightReads = new Map();
const inflightBackground = new Map();

function getCacheKey(url = '', config = {}) {
   const qs = config.params ? new URLSearchParams(config.params).toString() : '';
   return qs ? `${url}?${qs}` : url;
}

// Writes to these endpoints never change catalogue data, so they must not wipe the read cache
const NON_INVALIDATING_PREFIXES = ['/analytics', '/newsletter', '/contact', '/cart', '/auth', '/discounts/validate', '/notifications'];

const isAdminView = () => typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');

function isCacheablePublicRead(url = '', config = {}) {
   if (config.headers?.['x-no-cache'] || config.skipCache) return false;
   // Admin screens always read live data (stock, orders, drafts) — never a cached copy
   if (isAdminView()) return false;
   if (url.includes('/recommendations')) return false;
   return CACHEABLE_PREFIXES.some((prefix) => url.startsWith(prefix));
}

function readPersistentCache(key) {
   try {
      const raw = localStorage.getItem(SWR_STORAGE_PREFIX + key);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed.ts !== 'number' || !parsed.data) return null;
      if (Date.now() - parsed.ts > PERSIST_MAX_AGE_MS) {
         localStorage.removeItem(SWR_STORAGE_PREFIX + key);
         return null;
      }
      return parsed;
   } catch {
      return null;
   }
}

function writePersistentCache(key, data) {
   try {
      const serialized = JSON.stringify({ ts: Date.now(), data });
      if (serialized.length > 900_000) return;
      localStorage.setItem(SWR_STORAGE_PREFIX + key, serialized);
   } catch {
      try {
         Object.keys(localStorage)
            .filter((k) => k.startsWith(SWR_STORAGE_PREFIX))
            .forEach((k) => localStorage.removeItem(k));
      } catch {
         // Ignore quota / Safari private browsing errors
      }
   }
}

// Catalogue snapshot written into the HTML by scripts/prerender.mjs (always revalidated)
function readBuildSeed(key) {
   if (typeof window === 'undefined' || !window.__LS_SEED__ || isAdminView()) return null;
   const data = window.__LS_SEED__[key];
   if (!data) return null;
   return { ts: 0, data };
}

/** With the server unreachable, a product page can still show its piece from the list built into the HTML */
function readSeedProduct(url, err) {
   const id = /^\/products\/([\w-]+)$/.exec(url)?.[1];
   if (!id || (err.response && err.response.status < 500)) return null;
   const data = readBuildSeed('/products?limit=1000')?.data?.data?.find((p) => p._id === id || p.slug === id);
   return data ? { success: true, data } : null;
}

export function clearApiCache() {
   responseCache.clear();
   try {
      Object.keys(localStorage)
         .filter((k) => k.startsWith(SWR_STORAGE_PREFIX))
         .forEach((k) => localStorage.removeItem(k));
   } catch {
      // Ignore storage access errors
   }
}

const rawGet = api.get.bind(api);

async function fetchWithRetry(url, config = {}) {
   try {
      return await rawGet(url, config);
   } catch (err) {
      const isTransient = !err.response || err.code === 'ECONNABORTED';
      if (!isTransient || config._retried) throw err;
      await new Promise((r) => setTimeout(r, 700));
      return rawGet(url, { ...config, _retried: true });
   }
}

function revalidateInBackground(key, url, config) {
   if (inflightBackground.has(key)) return;
   const p = rawGet(url, config)
      .then((res) => {
         responseCache.set(key, { ts: Date.now(), response: res });
         writePersistentCache(key, res.data);
         if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('ls:api-updated', { detail: { key, url, data: res.data } }));
         }
         return res;
      })
      .catch(() => null)
      .finally(() => {
         inflightBackground.delete(key);
      });
   inflightBackground.set(key, p);
}

api.get = (url, config = {}) => {
   if (!isCacheablePublicRead(url, config)) {
      return rawGet(url, config);
   }

   const key = getCacheKey(url, config);
   const cached = responseCache.get(key);
   if (cached && Date.now() - cached.ts < READ_CACHE_TTL_MS) {
      return Promise.resolve({ ...cached.response, cached: true });
   }

   // Serve persistent warm cache immediately (<2ms) and silently refresh in background.
   // First-time visitors get the catalogue snapshot embedded in the HTML at build time.
   const persisted = readPersistentCache(key) || readBuildSeed(key);
   if (persisted) {
      const warmRes = { status: 200, data: persisted.data, headers: {}, config, cached: true, stale: true };
      responseCache.set(key, { ts: persisted.ts, response: warmRes });
      if (Date.now() - persisted.ts >= READ_CACHE_TTL_MS) {
         revalidateInBackground(key, url, config);
      }
      return Promise.resolve(warmRes);
   }

   if (inflightReads.has(key)) {
      return inflightReads.get(key);
   }

   const reqPromise = fetchWithRetry(url, config)
      .then((res) => {
         responseCache.set(key, { ts: Date.now(), response: res });
         writePersistentCache(key, res.data);
         return res;
      })
      .catch((err) => {
         const data = readSeedProduct(url, err);
         if (!data) throw err;
         return { status: 200, data, headers: {}, config, stale: true };
      })
      .finally(() => {
         inflightReads.delete(key);
      });

   inflightReads.set(key, reqPromise);
   return reqPromise;
};

// Request interceptor for adding auth token and invalidating read cache on mutations
api.interceptors.request.use(
   (config) => {
      const method = (config.method || 'get').toLowerCase();
      const url = config.url || '';
      if (method !== 'get' && !NON_INVALIDATING_PREFIXES.some((prefix) => url.startsWith(prefix))) {
         clearApiCache();
      }
      try {
         const token = localStorage.getItem('token');
         if (token) {
            config.headers.Authorization = `Bearer ${token}`;
         }
      } catch {
         // Ignore Safari restricted storage
      }
      return config;
   },
   (error) => Promise.reject(error)
);

// Response interceptor for handling global errors (like 401)
api.interceptors.response.use(
   (response) => response,
   (error) => {
      const sentToken = Boolean(error.config?.headers?.Authorization);
      const reqUrl = error.config?.url || '';
      if (
         error.response?.status === 401 &&
         sentToken &&
         !reqUrl.includes('/auth/login') &&
         !reqUrl.includes('/payments')
      ) {
         // Session expired / revoked: sign out once and send the visitor to login
         clearApiCache();
         try {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
         } catch {
            // Ignore Safari restricted storage
         }
         if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
            const next = `${window.location.pathname}${window.location.search}`;
            window.location.replace(`/login?expired=true&next=${encodeURIComponent(next)}`);
         }
      }
      return Promise.reject(error);
   }
);

export default api;
