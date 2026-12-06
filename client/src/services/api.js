import axios from 'axios';

let baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';
if (baseUrl && !baseUrl.endsWith('/api')) {
   baseUrl = baseUrl.replace(/\/$/, '') + '/api';
}

const api = axios.create({
   baseURL: baseUrl
});

// Lightweight session read cache & in-flight deduplication so storefront route changes feel instant
const CACHEABLE_PREFIXES = ['/products', '/categories', '/settings', '/faqs'];
const READ_CACHE_TTL_MS = 90 * 1000;
const responseCache = new Map();
const inflightReads = new Map();

function getCacheKey(url = '', config = {}) {
   const qs = config.params ? new URLSearchParams(config.params).toString() : '';
   return qs ? `${url}?${qs}` : url;
}

function isCacheablePublicRead(url = '', config = {}) {
   if (config.headers?.['x-no-cache']) return false;
   return CACHEABLE_PREFIXES.some((prefix) => url.startsWith(prefix));
}

export function clearApiCache() {
   responseCache.clear();
}

const rawGet = api.get.bind(api);
api.get = (url, config = {}) => {
   if (!isCacheablePublicRead(url, config)) {
      return rawGet(url, config);
   }

   const key = getCacheKey(url, config);
   const cached = responseCache.get(key);
   if (cached && Date.now() - cached.ts < READ_CACHE_TTL_MS) {
      return Promise.resolve({ ...cached.response, cached: true });
   }

   if (inflightReads.has(key)) {
      return inflightReads.get(key);
   }

   const reqPromise = rawGet(url, config)
      .then((res) => {
         responseCache.set(key, { ts: Date.now(), response: res });
         return res;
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
      if (method !== 'get') {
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
      if (error.response?.status === 401 && !error.config?.url?.includes('/auth/login') && !error.config?.url?.includes('/payments')) {
         clearApiCache();
         try {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
         } catch {
            // Ignore Safari restricted storage
         }
         window.location.href = '/login?expired=true';
      }
      return Promise.reject(error);
   }
);

export default api;
