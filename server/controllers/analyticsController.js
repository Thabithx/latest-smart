const crypto = require('crypto');
const axios = require('axios');
const Visit = require('../models/Visit');
const PixelEvent = require('../models/PixelEvent');
const Product = require('../models/Product');
const Settings = require('../models/Settings');
const { saleBlock } = require('../utils/saleState');
const { isDevStore } = require('../config/database');
const devStore = require('../devStore');

const ALLOWED_EVENTS = new Set([
   'PageView',
   'ViewContent',
   'ViewCategory',
   'Search',
   'AddToCart',
   'InitiateCheckout',
   'AddPaymentInfo',
   'Purchase',
   'ProductEngagement'
]);

// In-memory ring buffer fallback when running without MongoDB
const devPixelEvents = [];
const MAX_DEV_EVENTS = 1500;

function pushDevEvent(doc) {
   devPixelEvents.unshift({ ...doc, _id: doc.eventId || String(Date.now() + Math.random()) });
   if (devPixelEvents.length > MAX_DEV_EVENTS) devPixelEvents.length = MAX_DEV_EVENTS;
}

function sha256Lower(val) {
   if (!val || typeof val !== 'string') return undefined;
   const cleaned = val.trim().toLowerCase();
   return cleaned ? crypto.createHash('sha256').update(cleaned).digest('hex') : undefined;
}

function getRangeStart(range = 'month') {
   const d = new Date();
   if (range === 'today') return new Date(d.setHours(0, 0, 0, 0));
   if (range === 'week') return new Date(d.getTime() - 7 * 86400000);
   if (range === 'month') return new Date(d.getTime() - 30 * 86400000);
   if (range === 'year') return new Date(d.getTime() - 365 * 86400000);
   return new Date(0);
}

function inferDevice(ua = '', provided) {
   if (provided === 'mobile' || provided === 'tablet' || provided === 'desktop') return provided;
   const s = String(ua).toLowerCase();
   if (/ipad|tablet/.test(s)) return 'tablet';
   if (/mobi|android|iphone|ipod/.test(s)) return 'mobile';
   return 'desktop';
}

function cleanSourceLabel(utmSource, referrer) {
   const src = String(utmSource || '').trim().toLowerCase();
   if (src) {
      if (src.includes('ig') || src.includes('insta')) return 'Instagram';
      if (src.includes('fb') || src.includes('face') || src.includes('meta')) return 'Meta / Facebook';
      if (src.includes('wa') || src.includes('whats')) return 'WhatsApp';
      if (src.includes('tik')) return 'TikTok';
      return src.charAt(0).toUpperCase() + src.slice(1);
   }
   const ref = String(referrer || '').toLowerCase();
   if (!ref) return 'Direct';
   if (ref.includes('instagram.com') || ref.includes('l.instagram.com')) return 'Instagram';
   if (ref.includes('facebook.com') || ref.includes('fb.com') || ref.includes('m.facebook.com')) return 'Meta / Facebook';
   if (ref.includes('google.')) return 'Google Search';
   if (ref.includes('tiktok.')) return 'TikTok';
   return 'Referral';
}

async function resolvePixelConfig() {
   const NEW_PIXEL_ID = '1680860170381593';
   const LEGACY_PIXEL_ID = '1388521279443283'; // earlier pixel: a saved setting or env value still holding it is ignored
   let pixelId = process.env.META_PIXEL_ID || NEW_PIXEL_ID;
   let testCode = process.env.META_CAPI_TEST_CODE || '';
   let capiEnabled = true;

   try {
      if (isDevStore()) {
         const s = devStore.getSettings?.() || {};
         if (s.metaPixelId) pixelId = s.metaPixelId;
         if (s.metaCapiTestEventCode) testCode = s.metaCapiTestEventCode;
         if (s.metaCapiEnabled === false) capiEnabled = false;
      } else {
         const s = await Settings.findOne().select('metaPixelId metaCapiEnabled metaCapiTestEventCode').lean();
         if (s?.metaPixelId) pixelId = s.metaPixelId;
         if (s?.metaCapiTestEventCode) testCode = s.metaCapiTestEventCode;
         if (s?.metaCapiEnabled === false) capiEnabled = false;
      }
   } catch {
      // Fallback to env defaults silently
   }

   if (String(pixelId).trim() === LEGACY_PIXEL_ID) pixelId = NEW_PIXEL_ID;
   return { pixelId, testCode, capiEnabled };
}

async function relayToMetaCapi({ payload, req, config }) {
   const token = process.env.META_CAPI_ACCESS_TOKEN;
   if (!token || !config.capiEnabled || !config.pixelId) return false;
   // Same event name the browser pixel uses (ViewCategory is a custom event there too), so Meta
   // can pair the browser and server copies by event ID instead of counting extra product views
   const metaEventName = payload.eventName;

   const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip || '';
   const ua = req.headers['user-agent'] || '';

   const userData = {
      client_ip_address: ip || undefined,
      client_user_agent: ua || undefined,
      fbp: payload.fbp || undefined,
      fbc: payload.fbc || undefined,
      external_id: sha256Lower(payload.userId || payload.visitorId),
      em: payload.email ? [sha256Lower(payload.email)] : undefined,
      ph: payload.phone ? [sha256Lower(payload.phone)] : undefined
   };
   Object.keys(userData).forEach((k) => userData[k] === undefined && delete userData[k]);

   const origin = req.headers.origin || process.env.CLIENT_URL || 'https://latest-smart-store.01frost2222.workers.dev';
   const capiBody = {
      data: [
         {
            event_name: metaEventName,
            event_time: Math.floor(Date.now() / 1000),
            event_id: payload.eventId,
            action_source: 'website',
            event_source_url: `${origin}${payload.path || '/'}`,
            user_data: userData,
            custom_data: {
               currency: payload.currency || 'LKR',
               value: Number(payload.value || 0),
               content_name: payload.productName || undefined,
               content_category: payload.category || undefined,
               content_ids: payload.contentIds?.length ? payload.contentIds : (payload.productId ? [String(payload.productId)] : undefined),
               content_type: payload.productId || payload.contentIds?.length ? 'product' : undefined,
               search_string: payload.searchQuery || undefined
            }
         }
      ]
   };

   if (config.testCode) capiBody.test_event_code = config.testCode;

   try {
      await axios.post(
         `https://graph.facebook.com/v21.0/${config.pixelId}/events`,
         capiBody,
         { params: { access_token: token }, timeout: 4500 }
      );
      return true;
   } catch {
      return false;
   }
}

// @desc    Log a new visit (legacy lightweight endpoint preserved)
// @route   POST /api/analytics/log-visit
// @access  Public
exports.logVisit = async (req, res) => {
   try {
      if (isDevStore()) {
         return res.status(200).json({ success: true, source: 'dev-store' });
      }

      const { path } = req.body;
      const ip = req.headers['x-forwarded-for']?.split(',')[0] || req.ip;
      const userAgent = req.headers['user-agent'];

      if (path && !path.startsWith('/admin')) {
         await Visit.create({
            ip,
            userAgent,
            path: path || '/'
         });
      }

      res.status(200).json({ success: true });
   } catch (err) {
      console.error('Error logging visit:', err);
      res.status(200).json({ success: true });
   }
};

// @desc    Track Meta Pixel + Server CAPI conversion & behavioral telemetry event
// @route   POST /api/analytics/event
// @access  Public
exports.trackEvent = async (req, res) => {
   try {
      const {
         visitorId = 'anon',
         userId = null,
         eventName,
         eventId = '',
         productId = null,
         productName = '',
         category = '',
         searchQuery = '',
         value = 0,
         currency = 'LKR',
         path = '/',
         device,
         referrer = '',
         utmSource = '',
         utmCampaign = '',
         contentIds = [],
         fbp = '',
         fbc = '',
         email = '',
         phone = ''
      } = req.body || {};

      if (!ALLOWED_EVENTS.has(eventName) || String(path).startsWith('/admin')) {
         return res.status(200).json({ success: true, ignored: true });
      }

      const resolvedDevice = inferDevice(req.headers['user-agent'], device);
      const validProductId = productId && /^[0-9a-fA-F]{24}$/.test(String(productId)) ? String(productId) : null;
      const validUserId = userId && /^[0-9a-fA-F]{24}$/.test(String(userId)) ? String(userId) : null;

      const config = await resolvePixelConfig();
      const capiDispatched = await relayToMetaCapi({
         payload: {
            visitorId, userId, eventName, eventId, productId, productName,
            category, searchQuery, value, currency, path, contentIds, fbp, fbc, email, phone
         },
         req,
         config
      });

      const doc = {
         visitorId: String(visitorId).slice(0, 80),
         user: validUserId,
         eventName,
         eventId: String(eventId || '').slice(0, 80),
         product: validProductId,
         productName: String(productName || '').slice(0, 140),
         category: String(category || '').slice(0, 80),
         searchQuery: String(searchQuery || '').slice(0, 120),
         value: Math.max(0, Number(value) || 0),
         currency: String(currency || 'LKR').slice(0, 8),
         path: String(path || '/').slice(0, 200),
         device: resolvedDevice,
         referrer: String(referrer || '').slice(0, 250),
         utmSource: String(utmSource || '').slice(0, 80),
         utmCampaign: String(utmCampaign || '').slice(0, 100),
         capiDispatched,
         timestamp: new Date()
      };

      if (isDevStore()) {
         pushDevEvent(doc);
         return res.status(200).json({ success: true, capiDispatched, source: 'dev-store' });
      }

      await PixelEvent.create(doc);
      return res.status(200).json({ success: true, capiDispatched });
   } catch (err) {
      console.error('Analytics event track error:', err.message);
      return res.status(200).json({ success: true });
   }
};

// @desc    Get personalized + Meta Pixel trending product recommendations for visitor
// @route   GET /api/analytics/recommendations
// @access  Public
exports.getRecommendations = async (req, res) => {
   try {
      const { visitorId = '', excludeId = '', limit = '8', categories: catHints = '' } = req.query;
      const cap = Math.min(16, Math.max(1, parseInt(limit, 10) || 8));
      const hintedCats = String(catHints)
         .split(',')
         .map((s) => s.trim().toLowerCase())
         .filter(Boolean);

      let products = [];
      let events = [];

      if (isDevStore()) {
         products = devStore.getProducts({ status: 'active' });
         events = devPixelEvents.slice(0, 400);
      } else {
         const since = new Date(Date.now() - 30 * 86400000);
         const [prodDocs, evtDocs] = await Promise.all([
            Product.find({ status: { $nin: ['draft', 'archived'] }, stock: { $gt: 0 } })
               .populate('categories')
               .populate('category')
               .limit(120)
               .lean(),
            PixelEvent.find({
               timestamp: { $gte: since },
               eventName: { $in: ['ViewContent', 'AddToCart', 'Purchase', 'Search', 'ViewCategory'] }
            })
               .sort({ timestamp: -1 })
               .limit(600)
               .lean()
         ]);
         products = prodDocs;
         events = evtDocs;
      }

      const personalCatWeights = new Map();
      const personalKeywords = [];
      const globalProductScores = new Map();
      const recentlyViewedByVisitor = new Set();

      hintedCats.forEach((c) => personalCatWeights.set(c, (personalCatWeights.get(c) || 0) + 5));

      for (const ev of events) {
         const pid = ev.product ? String(ev.product) : '';
         const weight = ev.eventName === 'Purchase' ? 5 : ev.eventName === 'AddToCart' ? 3 : ev.eventName === 'ViewContent' ? 1.2 : 0.6;
         if (pid) {
            globalProductScores.set(pid, (globalProductScores.get(pid) || 0) + weight);
         }
         if (visitorId && ev.visitorId === visitorId) {
            if (ev.category) {
               const ck = String(ev.category).toLowerCase();
               personalCatWeights.set(ck, (personalCatWeights.get(ck) || 0) + weight * 2.5);
            }
            if (ev.searchQuery) {
               personalKeywords.push(String(ev.searchQuery).toLowerCase());
            }
            if (ev.eventName === 'ViewContent' && pid) {
               recentlyViewedByVisitor.add(pid);
            }
         }
      }

      const scored = products
         .filter((p) => String(p._id) !== String(excludeId))
         .filter((p) => !saleBlock(p))
         .map((p) => {
            let score = (Number(p.rating) || 4.2) * 2 + (p.salePrice > 0 ? 1.5 : 0);
            score += (globalProductScores.get(String(p._id)) || 0) * 1.4;

            const prodCats = [
               p.category?.name,
               p.category?.slug,
               p.productType,
               ...(p.categories || []).flatMap((c) => [c?.name, c?.slug])
            ]
               .filter(Boolean)
               .map((s) => String(s).toLowerCase());

            for (const c of prodCats) {
               score += (personalCatWeights.get(c) || 0) * 2.4;
            }

            if (personalKeywords.length > 0) {
               const hay = `${p.name || ''} ${p.description || ''} ${p.material || ''}`.toLowerCase();
               for (const kw of personalKeywords) {
                  if (kw && hay.includes(kw)) score += 6;
               }
            }

            if (recentlyViewedByVisitor.has(String(p._id))) {
               score -= 1.5; // Favor fresh discoveries over identical last item
            }

            return { product: p, score };
         })
         .sort((a, b) => b.score - a.score)
         .slice(0, cap)
         .map((entry) => entry.product);

      const topCategories = Array.from(personalCatWeights.entries())
         .sort((a, b) => b[1] - a[1])
         .slice(0, 3)
         .map(([name]) => name);

      res.set('Cache-Control', 'no-store');
      res.status(200).json({
         success: true,
         data: scored,
         personalized: topCategories.length > 0 || personalKeywords.length > 0,
         topCategories
      });
   } catch (err) {
      res.status(500).json({ success: false, message: err.message });
   }
};

// @desc    Get full Shopify-plus Meta Pixel & shopper activity dashboard for Admin
// @route   GET /api/admin/pixel-insights
// @access  Private/Admin
exports.getPixelInsights = async (req, res) => {
   try {
      const { range = 'month' } = req.query;
      const since = getRangeStart(range);
      const pixelConfig = await resolvePixelConfig();
      const capiTokenConfigured = Boolean(process.env.META_CAPI_ACCESS_TOKEN);

      let events = [];
      if (isDevStore()) {
         events = devPixelEvents.filter((e) => new Date(e.timestamp) >= since);
      } else {
         events = await PixelEvent.find({ timestamp: { $gte: since } })
            .sort({ timestamp: -1 })
            .limit(4000)
            .lean();
      }

      const funnelCounts = {
         PageView: 0,
         ViewContent: 0,
         ViewCategory: 0,
         Search: 0,
         AddToCart: 0,
         InitiateCheckout: 0,
         AddPaymentInfo: 0,
         Purchase: 0
      };

      const uniqueVisitors = new Set();
      const deviceCounts = { mobile: 0, tablet: 0, desktop: 0 };
      const sourceCounts = {};
      const searchMap = new Map();
      const categoryDemand = new Map();
      const productStats = new Map();
      let purchaseValueTotal = 0;
      let capiCount = 0;

      for (const ev of events) {
         if (ev.visitorId) uniqueVisitors.add(ev.visitorId);
         if (funnelCounts[ev.eventName] !== undefined) funnelCounts[ev.eventName] += 1;
         if (ev.device && deviceCounts[ev.device] !== undefined) deviceCounts[ev.device] += 1;
         if (ev.capiDispatched) capiCount += 1;

         const src = cleanSourceLabel(ev.utmSource, ev.referrer);
         sourceCounts[src] = (sourceCounts[src] || 0) + 1;

         if (ev.eventName === 'Purchase') {
            purchaseValueTotal += Number(ev.value || 0);
         }

         if (ev.eventName === 'Search' && ev.searchQuery) {
            const q = ev.searchQuery.trim().toLowerCase();
            if (q) searchMap.set(q, (searchMap.get(q) || 0) + 1);
         }

         if (ev.category) {
            const cat = ev.category.trim();
            const c = categoryDemand.get(cat) || { category: cat, views: 0, carts: 0, score: 0 };
            if (ev.eventName === 'ViewContent' || ev.eventName === 'ViewCategory') c.views += 1;
            if (ev.eventName === 'AddToCart') c.carts += 1;
            c.score += ev.eventName === 'AddToCart' ? 3 : 1;
            categoryDemand.set(cat, c);
         }

         if (ev.product || ev.productName) {
            const key = String(ev.product || ev.productName);
            const cur = productStats.get(key) || {
               productId: ev.product ? String(ev.product) : null,
               name: ev.productName || 'Showroom Piece',
               category: ev.category || '',
               views: 0,
               carts: 0,
               purchases: 0
            };
            if (ev.eventName === 'ViewContent') cur.views += 1;
            if (ev.eventName === 'AddToCart') cur.carts += 1;
            if (ev.eventName === 'Purchase') cur.purchases += 1;
            productStats.set(key, cur);
         }
      }

      const topSearches = Array.from(searchMap.entries())
         .sort((a, b) => b[1] - a[1])
         .slice(0, 10)
         .map(([query, count]) => ({ query, count }));

      const topCategories = Array.from(categoryDemand.values())
         .sort((a, b) => b.score - a.score)
         .slice(0, 8);

      // Products with strong View + AddToCart engagement vs lower purchase completion -> prime Meta Dynamic Retargeting picks
      const retargetingOpportunities = Array.from(productStats.values())
         .filter((p) => p.views + p.carts > 0)
         .map((p) => ({
            ...p,
            cartRate: p.views > 0 ? Math.round((p.carts / p.views) * 100) : 0,
            dropOffScore: p.views * 1 + p.carts * 3 - p.purchases * 4
         }))
         .sort((a, b) => b.dropOffScore - a.dropOffScore)
         .slice(0, 8);

      const trafficSources = Object.entries(sourceCounts)
         .map(([source, count]) => ({
            source,
            count,
            percent: events.length > 0 ? Math.round((count / events.length) * 100) : 0
         }))
         .sort((a, b) => b.count - a.count)
         .slice(0, 6);

      const recentActivity = events.slice(0, 30).map((ev) => ({
         _id: ev._id,
         visitorTag: `Visitor #${String(ev.visitorId || 'anon').slice(-5)}`,
         eventName: ev.eventName,
         productName: ev.productName,
         category: ev.category,
         searchQuery: ev.searchQuery,
         value: ev.value,
         path: ev.path,
         device: ev.device,
         source: cleanSourceLabel(ev.utmSource, ev.referrer),
         capiDispatched: Boolean(ev.capiDispatched),
         timestamp: ev.timestamp
      }));

      const pv = Math.max(funnelCounts.PageView, funnelCounts.ViewContent, 1);
      const funnel = [
         { step: 'Page Views', event: 'PageView', count: funnelCounts.PageView, rate: 100 },
         { step: 'Product Views', event: 'ViewContent', count: funnelCounts.ViewContent, rate: Math.min(100, Math.round((funnelCounts.ViewContent / pv) * 100)) },
         { step: 'Add to Bag', event: 'AddToCart', count: funnelCounts.AddToCart, rate: funnelCounts.ViewContent > 0 ? Math.min(100, Math.round((funnelCounts.AddToCart / funnelCounts.ViewContent) * 100)) : 0 },
         { step: 'Checkout Started', event: 'InitiateCheckout', count: funnelCounts.InitiateCheckout, rate: funnelCounts.AddToCart > 0 ? Math.min(100, Math.round((funnelCounts.InitiateCheckout / funnelCounts.AddToCart) * 100)) : 0 },
         { step: 'Payment Info Added', event: 'AddPaymentInfo', count: funnelCounts.AddPaymentInfo, rate: funnelCounts.InitiateCheckout > 0 ? Math.min(100, Math.round((funnelCounts.AddPaymentInfo / funnelCounts.InitiateCheckout) * 100)) : 0 },
         { step: 'Purchases Completed', event: 'Purchase', count: funnelCounts.Purchase, rate: funnelCounts.InitiateCheckout > 0 ? Math.min(100, Math.round((funnelCounts.Purchase / funnelCounts.InitiateCheckout) * 100)) : 0 }
      ];

      res.status(200).json({
         success: true,
         data: {
            range,
            pixelId: pixelConfig.pixelId,
            capiEnabled: pixelConfig.capiEnabled,
            capiTokenConfigured,
            totalEvents: events.length,
            uniqueVisitors: uniqueVisitors.size,
            capiDispatchedEvents: capiCount,
            trackedRevenue: purchaseValueTotal,
            funnel,
            deviceCounts,
            trafficSources,
            topSearches,
            topCategories,
            retargetingOpportunities,
            recentActivity
         }
      });
   } catch (err) {
      res.status(500).json({ success: false, message: err.message });
   }
};
