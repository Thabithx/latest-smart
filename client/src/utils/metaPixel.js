export const PIXEL_ID = import.meta.env.VITE_PIXEL_ID || '1680860170381593';
// The store's earlier pixel. A saved setting still holding it is ignored so the new pixel is used.
export const LEGACY_PIXEL_ID = '1388521279443283';

let activePixelId = PIXEL_ID;
let scriptInjected = false;
const initializedPixelIds = new Set();
// Who the pixel was last started for, so it is started again only when a shopper signs in
const initializedFor = new Map();

const VISITOR_KEY = 'ls_vid_v1';
const AFFINITY_KEY = 'ls_affinity_v1';
const DEDUPE_CACHE_KEY = 'ls_px_dedupe_v1';

const getApiBaseUrl = () => {
   let baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';
   if (baseUrl && !baseUrl.endsWith('/api')) {
      baseUrl = baseUrl.replace(/\/$/, '') + '/api';
   }
   return baseUrl;
};

const getCookie = (name) => {
   try {
      const m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
      return m ? decodeURIComponent(m[1]) : '';
   } catch {
      return '';
   }
};

export const getVisitorId = () => {
   try {
      let id = localStorage.getItem(VISITOR_KEY);
      if (!id) {
         id = typeof crypto !== 'undefined' && crypto.randomUUID
            ? `v_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`
            : `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
         localStorage.setItem(VISITOR_KEY, id);
      }
      return id;
   } catch {
      return 'v_guest';
   }
};

const readAffinity = () => {
   try {
      const raw = localStorage.getItem(AFFINITY_KEY);
      if (!raw) return { cats: {}, searches: [], viewed: [], carted: [], priceSum: 0, priceCount: 0 };
      const parsed = JSON.parse(raw);
      return {
         cats: parsed.cats || {},
         searches: Array.isArray(parsed.searches) ? parsed.searches : [],
         viewed: Array.isArray(parsed.viewed) ? parsed.viewed : [],
         carted: Array.isArray(parsed.carted) ? parsed.carted : [],
         priceSum: Number(parsed.priceSum || 0),
         priceCount: Number(parsed.priceCount || 0)
      };
   } catch {
      return { cats: {}, searches: [], viewed: [], carted: [], priceSum: 0, priceCount: 0 };
   }
};

const writeAffinity = (aff) => {
   try {
      localStorage.setItem(AFFINITY_KEY, JSON.stringify(aff));
   } catch {
      // Ignore quota errors
   }
};

const boostAffinity = ({ category, productId, price, searchQuery, cartedId, weight = 1 }) => {
   const aff = readAffinity();
   if (category) {
      const key = String(category).trim().toLowerCase();
      if (key && key !== 'all') {
         aff.cats[key] = Math.min(80, (aff.cats[key] || 0) + weight);
      }
   }
   if (productId) {
      aff.viewed = [productId, ...aff.viewed.filter((id) => id !== productId)].slice(0, 20);
   }
   if (cartedId) {
      aff.carted = [cartedId, ...aff.carted.filter((id) => id !== cartedId)].slice(0, 15);
   }
   if (price > 0) {
      aff.priceSum += Number(price);
      aff.priceCount += 1;
   }
   if (searchQuery) {
      const q = String(searchQuery).trim().toLowerCase();
      if (q.length >= 2) {
         aff.searches = [q, ...aff.searches.filter((s) => s !== q)].slice(0, 12);
      }
   }
   writeAffinity(aff);
};

export const getAffinityProfile = () => {
   const aff = readAffinity();
   const topCategories = Object.entries(aff.cats)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([k]) => k);
   return {
      topCategories,
      searches: aff.searches,
      viewedIds: aff.viewed,
      cartedIds: aff.carted,
      avgPrice: aff.priceCount > 0 ? Math.round(aff.priceSum / aff.priceCount) : 0,
      hasSignal: topCategories.length > 0 || aff.searches.length > 0 || aff.viewed.length > 0
   };
};

// Cross-category styling graph so outfit add-ons boost basket size like top Shopify stores
const COMPLEMENTARY_CATEGORIES = {
   denims: ['t-shirts', 'hoodies', 'shirts', 'belts', 'shoes & slides'],
   't-shirts': ['denims', 'trousers', 'jackets', 'caps', 'shoes & slides'],
   shirts: ['trousers', 'belts', 'ties', 'formal', 'denims'],
   trousers: ['shirts', 'ties', 'belts', 'shoes & slides'],
   hoodies: ['denims', 't-shirts', 'caps', 'shoes & slides'],
   jackets: ['t-shirts', 'denims', 'trousers', 'hoodies'],
   tanks: ['denims', 't-shirts', 'shorts', 'caps'],
   polos: ['trousers', 'denims', 'belts'],
   perfumes: ['shirts', 'ties', 'accessories']
};

export const rankRecommendedProducts = (
   products = [],
   { excludeIds = [], categoryHint = '', cartItems = [], limit = 4 } = {}
) => {
   if (!Array.isArray(products) || products.length === 0) return [];
   const excluded = new Set((excludeIds || []).map((id) => String(id)));
   (cartItems || []).forEach((item) => {
      if (item?.product?._id) excluded.add(String(item.product._id));
   });

   const aff = readAffinity();
   const hintKey = String(categoryHint || '').trim().toLowerCase();
   const complementaryTargets = new Set(COMPLEMENTARY_CATEGORIES[hintKey] || []);

   (cartItems || []).forEach((item) => {
      const c = String(item?.product?.category?.name || item?.product?.productType || '').toLowerCase();
      (COMPLEMENTARY_CATEGORIES[c] || []).forEach((comp) => complementaryTargets.add(comp));
   });

   const avgPrice = aff.priceCount > 0 ? aff.priceSum / aff.priceCount : 0;

   return products
      .filter((p) => {
         if (!p || !p._id || excluded.has(String(p._id))) return false;
         if (p.status === 'draft' || p.status === 'archived') return false;
         const stock = Array.isArray(p.variants) && p.variants.length > 0
            ? p.variants.some((v) => v.stock > 0)
            : (p.stock ?? 1) > 0;
         return stock;
      })
      .map((p) => {
         let score = (Number(p.rating) || 4.1) * 1.6 + (p.salePrice > 0 ? 1.4 : 0);

         const prodCats = [
            p.category?.name,
            p.category?.slug,
            p.productType,
            ...(p.categories || []).flatMap((c) => [c?.name, c?.slug])
         ]
            .filter(Boolean)
            .map((s) => String(s).toLowerCase());

         for (const cat of prodCats) {
            if (aff.cats[cat]) score += aff.cats[cat] * 2.5;
            if (complementaryTargets.has(cat)) score += 6.5;
            if (hintKey && cat === hintKey) score += 4.0;
         }

         if (aff.searches.length > 0) {
            const hay = `${p.name || ''} ${p.description || ''} ${p.material || ''}`.toLowerCase();
            aff.searches.forEach((kw, idx) => {
               if (hay.includes(kw)) score += Math.max(2, 7 - idx);
            });
         }

         if (avgPrice > 0) {
            const price = p.salePrice > 0 ? p.salePrice : (p.price || 0);
            const diffRatio = Math.abs(price - avgPrice) / Math.max(avgPrice, 1);
            if (diffRatio <= 0.35) score += 2.5;
         }

         if (aff.viewed.includes(String(p._id))) {
            score -= 1.2; // Surface new discovery pieces rather than already-viewed item
         }

         return { product: p, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((entry) => entry.product);
};

const makeEventId = (prefix = 'ls') =>
   `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;

const checkRecentDedupe = (key, windowMs = 20000) => {
   try {
      const store = JSON.parse(sessionStorage.getItem(DEDUPE_CACHE_KEY) || '{}');
      const prev = store[key];
      if (prev && Date.now() - prev < windowMs) return false;
      store[key] = Date.now();
      const pruned = Object.fromEntries(
         Object.entries(store).filter(([, ts]) => Date.now() - ts < 120000)
      );
      sessionStorage.setItem(DEDUPE_CACHE_KEY, JSON.stringify(pruned));
      return true;
   } catch {
      return true;
   }
};

const getUtmParams = () => {
   try {
      const p = new URLSearchParams(window.location.search);
      return {
         utmSource: p.get('utm_source') || (p.get('fbclid') ? 'facebook' : ''),
         utmCampaign: p.get('utm_campaign') || ''
      };
   } catch {
      return { utmSource: '', utmCampaign: '' };
   }
};

const getDeviceKind = () => {
   if (typeof window === 'undefined') return 'desktop';
   const w = window.innerWidth;
   if (w < 768) return 'mobile';
   if (w < 1024) return 'tablet';
   return 'desktop';
};

const relayBackendEvent = (payload) => {
   try {
      const { utmSource, utmCampaign } = getUtmParams();
      let userId = null;
      let email = '';
      try {
         const u = JSON.parse(localStorage.getItem('user') || 'null');
         userId = u?._id || u?.id || null;
         email = u?.email || '';
      } catch {
         // Ignore user lookup errors
      }

      const body = JSON.stringify({
         ...payload,
         visitorId: getVisitorId(),
         userId,
         email,
         path: window.location.pathname,
         device: getDeviceKind(),
         referrer: document.referrer || '',
         utmSource,
         utmCampaign,
         fbp: getCookie('_fbp'),
         fbc: getCookie('_fbc')
      });

      const endpoint = `${getApiBaseUrl()}/analytics/event`;
      // Retry if the server doesn't answer (it can take ~20 s to wake up). Meta pairs the
      // browser and server copies by event ID, so a repeated send is never counted twice.
      const RETRY_DELAYS = [5000, 15000];
      const send = (attempt) => {
         fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body,
            keepalive: true
         })
            .then((res) => {
               if (res.status >= 500) throw new Error(`server ${res.status}`);
            })
            .catch(() => {
               if (attempt < RETRY_DELAYS.length) setTimeout(() => send(attempt + 1), RETRY_DELAYS[attempt]);
            });
      };
      send(0);
   } catch {
      // Never impact UX on telemetry failure
   }
};

export const configurePixelId = (customPixelId) => {
   if (customPixelId && String(customPixelId).trim() && String(customPixelId).trim() !== activePixelId) {
      activePixelId = String(customPixelId).trim();
      init();
   }
};

// Inject Meta Pixel SDK script non-blocking on first paint settle
const loadPixelScript = () => {
   if (typeof window === 'undefined') return false;
   if (window.fbq) return true;
   if (scriptInjected) return Boolean(window.fbq);
   scriptInjected = true;

   const f = window;
   const b = document;
   const n = (f.fbq = function () {
      n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
   });
   if (!f._fbq) f._fbq = n;
   n.push = n;
   n.loaded = true;
   n.version = '2.0';
   n.queue = [];

   // The fbq stub above queues every event, so the SDK itself can wait until the page has
   // loaded and the browser is idle, keeping the hero and product photos first in line.
   const inject = () => {
      const t = b.createElement('script');
      t.async = true;
      t.src = 'https://connect.facebook.net/en_US/fbevents.js';
      const s = b.getElementsByTagName('script')[0];
      if (s && s.parentNode) s.parentNode.insertBefore(t, s);
      else b.head?.appendChild(t);
   };
   const whenIdle = () => {
      if (typeof f.requestIdleCallback === 'function') f.requestIdleCallback(inject, { timeout: 4000 });
      else f.setTimeout(inject, 1500);
   };
   if (b.readyState === 'complete') whenIdle();
   else f.addEventListener('load', whenIdle, { once: true });
   return true;
};

export const init = (userData = null, overridePixelId = null) => {
   if (overridePixelId && String(overridePixelId).trim()) {
      activePixelId = String(overridePixelId).trim();
   }
   const pid = activePixelId;
   if (!pid) return;
   loadPixelScript();

   const advancedMatching = {
      external_id: userData?._id || getVisitorId(),
      country: 'lk'
   };
   if (userData) {
      if (userData.email) advancedMatching.em = userData.email.trim().toLowerCase();
      if (userData.name) {
         const names = userData.name.trim().split(/\s+/);
         advancedMatching.fn = names[0]?.toLowerCase();
         if (names.length > 1) advancedMatching.ln = names[names.length - 1]?.toLowerCase();
      }
      if (userData.phone) {
         let cleanPhone = userData.phone.replace(/\D/g, '');
         if (cleanPhone.startsWith('0')) cleanPhone = '94' + cleanPhone.substring(1);
         else if (!cleanPhone.startsWith('94') && cleanPhone.length === 9) cleanPhone = '94' + cleanPhone;
         advancedMatching.ph = cleanPhone;
      }
      if (userData.shippingAddress?.city) {
         advancedMatching.ct = userData.shippingAddress.city.trim().toLowerCase().replace(/\s+/g, '');
      }
   }

   if (!window.fbq) return;
   const who = userData?._id ? String(userData._id) : '';
   if (!initializedPixelIds.has(pid)) {
      window.fbq('init', pid, advancedMatching);
      initializedPixelIds.add(pid);
      initializedFor.set(pid, who);
   } else if (who && initializedFor.get(pid) !== who) {
      // A shopper signed in after the pixel started: pass their details once
      window.fbq('init', pid, advancedMatching);
      initializedFor.set(pid, who);
   }
};

export const pageview = (path = '') => {
   if (!activePixelId) return;
   if (!initializedPixelIds.has(activePixelId)) init();
   const currentPath = path || (typeof window !== 'undefined' ? window.location.pathname : '/');
   if (currentPath.startsWith('/admin')) return;
   const eventId = makeEventId('pv');
   if (window.fbq) {
      window.fbq('track', 'PageView', {}, { eventID: eventId });
   }
   relayBackendEvent({ eventName: 'PageView', eventId, path: currentPath });
};

export const viewContent = (product) => {
   if (!product) return;
   const eventId = makeEventId('vc');
   const val = product.salePrice > 0 ? product.salePrice : product.price || 0;
   const catName = product.category?.name || product.categories?.[0]?.name || product.productType || 'Menswear';

   boostAffinity({ category: catName, productId: product._id, price: val, weight: 3 });

   if (window.fbq && activePixelId) {
      window.fbq(
         'track',
         'ViewContent',
         {
            content_name: product.name,
            content_ids: [String(product._id)],
            content_type: 'product',
            content_category: catName,
            value: Number(val),
            currency: 'LKR'
         },
         { eventID: eventId }
      );
   }

   relayBackendEvent({
      eventName: 'ViewContent',
      eventId,
      productId: String(product._id),
      productName: product.name,
      category: catName,
      value: Number(val),
      currency: 'LKR'
   });
};

export const viewCategory = (category, resultCount = 0) => {
   const label = String(category || '').trim();
   if (!label || label === 'all') return;
   if (!checkRecentDedupe(`cat_${label}`, 6000)) return;

   boostAffinity({ category: label, weight: 2 });
   const eventId = makeEventId('vcat');

   if (window.fbq && activePixelId) {
      window.fbq(
         'trackCustom',
         'ViewCategory',
         { content_category: label, num_items: Number(resultCount || 0) },
         { eventID: eventId }
      );
   }
   relayBackendEvent({
      eventName: 'ViewCategory',
      eventId,
      category: label
   });
};

export const search = (query, resultCount = 0) => {
   const q = String(query || '').trim();
   if (q.length < 2) return;
   if (!checkRecentDedupe(`search_${q.toLowerCase()}`, 8000)) return;

   boostAffinity({ searchQuery: q, weight: 1.5 });
   const eventId = makeEventId('srch');

   if (window.fbq && activePixelId) {
      window.fbq(
         'track',
         'Search',
         {
            search_string: q,
            content_category: 'Collection',
            num_items: Number(resultCount || 0)
         },
         { eventID: eventId }
      );
   }
   relayBackendEvent({
      eventName: 'Search',
      eventId,
      searchQuery: q
   });
};

export const addToCart = (product, quantity = 1, size = '', color = '') => {
   if (!product) return;
   const val = (product.salePrice > 0 ? product.salePrice : product.price || 0) * quantity;
   const catName = product.category?.name || product.categories?.[0]?.name || product.productType || 'Menswear';
   const eventId = makeEventId('atc');

   boostAffinity({
      category: catName,
      productId: product._id,
      cartedId: product._id,
      price: product.salePrice > 0 ? product.salePrice : product.price,
      weight: 6
   });

   if (window.fbq && activePixelId) {
      window.fbq(
         'track',
         'AddToCart',
         {
            content_name: product.name,
            content_ids: [String(product._id)],
            content_type: 'product',
            content_category: catName,
            contents: [{ id: String(product._id), quantity, item_price: Number(product.salePrice > 0 ? product.salePrice : product.price || 0) }],
            value: Number(val),
            currency: 'LKR',
            variant: [size, color].filter(Boolean).join(' / ')
         },
         { eventID: eventId }
      );
   }

   relayBackendEvent({
      eventName: 'AddToCart',
      eventId,
      productId: String(product._id),
      productName: product.name,
      category: catName,
      value: Number(val),
      currency: 'LKR'
   });
};

export const initiateCheckout = (items = [], totalValue = 0) => {
   if (!Array.isArray(items) || items.length === 0) return;
   const contentIds = items.map((i) => String(i.product?._id || i.product)).filter(Boolean);
   const numItems = items.reduce((a, i) => a + (i.quantity || i.qty || 1), 0);
   if (!checkRecentDedupe(`ic_${contentIds.join('_')}_${numItems}`, 20000)) return;

   const eventId = makeEventId('ic');
   const contents = items.map((i) => ({
      id: String(i.product?._id || i.product),
      quantity: i.quantity || i.qty || 1,
      item_price: Number(i.product?.salePrice > 0 ? i.product.salePrice : i.product?.price || i.price || 0)
   }));

   if (window.fbq && activePixelId) {
      window.fbq(
         'track',
         'InitiateCheckout',
         {
            content_ids: contentIds,
            contents,
            content_type: 'product',
            num_items: numItems,
            value: Number(totalValue || 0),
            currency: 'LKR'
         },
         { eventID: eventId }
      );
   }

   relayBackendEvent({
      eventName: 'InitiateCheckout',
      eventId,
      contentIds,
      productName: `${numItems} bag item(s)`,
      value: Number(totalValue || 0),
      currency: 'LKR'
   });
};

export const addPaymentInfo = (items = [], totalValue = 0, paymentMethod = '') => {
   if (!Array.isArray(items) || items.length === 0) return;
   const contentIds = items.map((i) => String(i.product?._id || i.product)).filter(Boolean);
   if (!checkRecentDedupe(`api_${contentIds.join('_')}_${paymentMethod}`, 15000)) return;

   const eventId = makeEventId('api');
   if (window.fbq && activePixelId) {
      window.fbq(
         'track',
         'AddPaymentInfo',
         {
            content_ids: contentIds,
            content_type: 'product',
            payment_method: paymentMethod,
            value: Number(totalValue || 0),
            currency: 'LKR'
         },
         { eventID: eventId }
      );
   }

   relayBackendEvent({
      eventName: 'AddPaymentInfo',
      eventId,
      contentIds,
      productName: paymentMethod || 'Checkout Payment',
      value: Number(totalValue || 0),
      currency: 'LKR'
   });
};

export const purchase = (order) => {
   if (!order) return;
   const orderKey = String(order._id || order.orderNumber || Date.now());
   if (!checkRecentDedupe(`purchase_${orderKey}`, 120000)) return;

   const items = order.orderItems || [];
   const contentIds = items.map((i) => String(i.product?._id || i.product)).filter(Boolean);
   const eventId = `pur_${orderKey}`;
   const totalVal = Number(order.totalPrice || 0);

   if (window.fbq && activePixelId) {
      window.fbq(
         'track',
         'Purchase',
         {
            content_ids: contentIds,
            contents: items.map((i) => ({ id: String(i.product?._id || i.product), quantity: i.qty || 1, item_price: Number(i.price || 0) })),
            content_type: 'product',
            value: totalVal,
            currency: 'LKR',
            order_id: order.orderNumber || String(order._id)
         },
         { eventID: eventId }
      );
   }

   relayBackendEvent({
      eventName: 'Purchase',
      eventId,
      contentIds,
      productId: contentIds[0] || null,
      productName: items[0]?.name ? `${items[0].name}${items.length > 1 ? ` +${items.length - 1}` : ''}` : `Order ${order.orderNumber || ''}`,
      value: totalVal,
      currency: 'LKR'
   });
};

export const trackCustom = (event, data = {}) => {
   if (window.fbq && activePixelId) {
      window.fbq('trackCustom', event, data);
   }
};
