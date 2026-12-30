/**
 * Post-build SEO prerender.
 *
 * Writes a static HTML file for /products and every product page, each with its own
 * <title>, description, canonical URL, social image, Product + Breadcrumb JSON-LD and
 * real visible content inside #root. Search engines and link previews read these
 * without running JavaScript; React then boots over them as usual.
 *
 * Also regenerates sitemap.xml with every product (and its images).
 * If the API is unreachable the build still succeeds with the static pages only.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { offSale, openLaunch } from '../src/utils/saleState.js';
import { DROP, storyOf, stories } from '../src/utils/stories.js';
import { productOffer, validGtin } from '../src/utils/productSchema.js';

const ORIGIN = 'https://latestsmartclothing.com';
const BRAND = 'Latest Smart';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');

function readApiUrl() {
   if (process.env.VITE_API_URL) return process.env.VITE_API_URL;
   try {
      const env = fs.readFileSync(path.join(root, '.env.production'), 'utf8');
      const m = env.match(/^VITE_API_URL=(.+)$/m);
      if (m) return m[1].trim();
   } catch {
      /* no production env file */
   }
   return 'https://latest-smart.onrender.com/api';
}

const esc = (s = '') =>
   String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clip = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

async function fetchJson(apiUrl, endpoint) {
   const controller = new AbortController();
   const timer = setTimeout(() => controller.abort(), 90000); // Render free instances can take ~60s to wake
   try {
      const res = await fetch(`${apiUrl.replace(/\/$/, '')}${endpoint}`, { signal: controller.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
   } finally {
      clearTimeout(timer);
   }
}

function productList(json) {
   const list = Array.isArray(json) ? json : json?.products || json?.data || [];
   return list.filter((p) => p && p._id && p.name && (!p.status || p.status === 'active'));
}

// Embeds the catalogue so first-time visitors see products before the API answers.
// Keys must match the request URLs used by the app (see readBuildSeed in src/services/api.js).
function seedScript(seed) {
   const json = JSON.stringify(seed).replace(/</g, '\\u003c');
   if (json.length > 250000) return '';
   return `<script>window.__LS_SEED__=${json};</script>`;
}

function setTag(html, pattern, replacement) {
   return pattern.test(html) ? html.replace(pattern, replacement) : html;
}

function renderPage(template, { title, description, url, image, jsonLd = [], body }) {
   let html = template;
   html = setTag(html, /<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`);
   html = setTag(html, /<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${esc(description)}" />`);
   html = setTag(html, /<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${esc(url)}" />`);
   html = html.replace(/<link rel="alternate" hreflang="[^"]*" href="[^"]*"\s*\/?>/g, (tag) => tag.replace(/href="[^"]*"/, `href="${esc(url)}"`));
   html = setTag(html, /<meta property="og:title" content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${esc(title)}" />`);
   html = setTag(html, /<meta property="og:description" content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${esc(description)}" />`);
   html = setTag(html, /<meta property="og:url" content="[^"]*"\s*\/?>/, `<meta property="og:url" content="${esc(url)}" />`);
   html = setTag(html, /<meta name="twitter:title" content="[^"]*"\s*\/?>/, `<meta name="twitter:title" content="${esc(title)}" />`);
   html = setTag(html, /<meta name="twitter:description" content="[^"]*"\s*\/?>/, `<meta name="twitter:description" content="${esc(description)}" />`);
   html = setTag(html, /<meta name="twitter:url" content="[^"]*"\s*\/?>/, `<meta name="twitter:url" content="${esc(url)}" />`);
   if (image) {
      html = setTag(html, /<meta property="og:image" content="[^"]*"\s*\/?>/, `<meta property="og:image" content="${esc(image)}" />`);
      html = setTag(html, /<meta name="twitter:image" content="[^"]*"\s*\/?>/, `<meta name="twitter:image" content="${esc(image)}" />`);
   }
   const ld = jsonLd.map((obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`).join('\n    ');
   if (ld) html = html.replace('</head>', `    ${ld}\n  </head>`);
   html = html.replace(/<div id="root">[\s\S]*?<\/div>\s*<\/div>\s*(?=<\/body>|<script)/, `<div id="root">${body}</div>\n    `);
   return html;
}

const wrapStyle =
   "max-width:1100px;margin:0 auto;padding:32px 20px;font-family:'Plus Jakarta Sans','Inter',-apple-system,sans-serif;color:#141414";

function productUrl(p) {
   return `${ORIGIN}/products/${p._id}`;
}

function productPrice(p) {
   return p.salePrice > 0 && p.salePrice < p.price ? p.salePrice : p.price;
}

function productCategory(p) {
   const c = p.category || (Array.isArray(p.categories) && p.categories[0]);
   return (c && (c.name || c.slug)) || p.productType || 'Menswear';
}

function productPage(template, p) {
   const url = productUrl(p);
   const price = Number(productPrice(p) || 0);
   const images = (Array.isArray(p.images) ? p.images : []).filter((u) => /^https?:\/\//.test(u));
   const category = productCategory(p);
   const off = offSale(p);
   const story = storyOf(p._id);
   const inStock = p.continueSellingOutOfStock || Number(p.stock || 0) > 0;
   const description = clip(
      (p.seoDescription || p.description || `${p.name} from ${BRAND} Clothing, Anuradhapura, Sri Lanka.`).replace(/\s+/g, ' ').trim() +
         ` Shop at ${BRAND} Clothing with island-wide delivery in Sri Lanka.`,
      300
   );
   const title = `${p.seoTitle || p.name} | ${BRAND}`;

   const jsonLd = [
      {
         '@context': 'https://schema.org',
         '@type': 'Product',
         name: p.name,
         description: (p.description || description).replace(/\s+/g, ' ').trim(),
         image: images,
         sku: p.sku || undefined,
         gtin: validGtin(p.barcode),
         brand: { '@type': 'Brand', name: BRAND },
         category,
         color: Array.isArray(p.colors) && p.colors.length ? p.colors.join(', ') : undefined,
         url,
         offers: productOffer({ url, price, inStock, inStoreOnly: Boolean(p.inStoreOnly), offSale: Boolean(off), saleEnds: openLaunch(p)?.endsAt, sellerName: `${BRAND} Clothing` })
      },
      {
         '@context': 'https://schema.org',
         '@type': 'BreadcrumbList',
         itemListElement: [
            { '@type': 'ListItem', position: 1, name: BRAND, item: `${ORIGIN}/` },
            { '@type': 'ListItem', position: 2, name: 'Collection', item: `${ORIGIN}/products` },
            { '@type': 'ListItem', position: 3, name: p.name, item: url }
         ]
      }
   ];

   const body = `
      <main style="${wrapStyle}">
        <nav style="font-size:12px;opacity:.6"><a href="/">${BRAND}</a> / <a href="/products">Collection</a> / ${esc(p.name)}</nav>
        <article style="display:flex;flex-wrap:wrap;gap:24px;margin-top:16px">
          ${images[0] ? `<img src="${esc(images[0])}" alt="${esc(p.name)} by ${BRAND}" width="420" height="525" style="max-width:100%;height:auto;object-fit:cover" />` : ''}
          <div style="flex:1;min-width:260px">
            <p style="margin:0;font-size:12px;letter-spacing:.14em;text-transform:uppercase;opacity:.6">${esc(category)}</p>
            <h1 style="margin:6px 0 10px;font-size:26px">${esc(p.name)}</h1>
            ${p.inStoreOnly || off?.hidePrice ? '' : `<p style="margin:0 0 12px;font-size:18px;font-weight:700">LKR ${price.toLocaleString('en-US')}</p>`}
            <p style="line-height:1.6">${esc(p.description || '')}</p>
            ${story ? `<h2 style="font-size:20px">${esc(story.creed)}</h2>${[...story.story, story.man].filter(Boolean).map((t) => `<p style="line-height:1.6">${esc(t)}</p>`).join('')}<ul>${story.craft.map(([d, r]) => `<li><b>${esc(d)}.</b> ${esc(r)}</li>`).join('')}</ul>` : ''}
            ${Array.isArray(p.sizes) && p.sizes.length ? `<p>Sizes: ${p.sizes.map(esc).join(', ')}</p>` : ''}
            <p>${off ? esc(off.title) : p.inStoreOnly ? 'Available in our Anuradhapura shop only (New Bus Stand, near BOC Bank)' : `${inStock ? 'In stock' : 'Sold out'} · Island-wide delivery across Sri Lanka · Showroom at New Bus Stand, Anuradhapura`}</p>
          </div>
        </article>
      </main>`;

   return renderPage(template, { title, description, url, image: images[0], jsonLd, body });
}

function collectionPage(template, products) {
   const url = `${ORIGIN}/products`;
   const title = `Men's Clothing Collection | ${BRAND} Clothing Sri Lanka`;
   const description = `Shop the full ${BRAND} Clothing collection: T-shirts, shirts, denims, hoodies and jackets. Showroom in Anuradhapura with island-wide delivery across Sri Lanka.`;
   const items = products
      .map(
         (p) => `<li style="list-style:none"><a href="/products/${esc(p._id)}" style="color:inherit;text-decoration:none">
            ${p.images?.[0] ? `<img src="${esc(p.images[0])}" alt="${esc(p.name)}" width="240" height="300" loading="lazy" style="width:100%;height:auto;object-fit:cover" />` : ''}
            <span style="display:block;font-size:13px;margin-top:6px">${esc(p.name)}</span>
            <span style="display:block;font-size:12px;font-weight:700">${offSale(p) ? esc(offSale(p).note) : p.inStoreOnly ? 'Available in shop' : `LKR ${Number(productPrice(p) || 0).toLocaleString('en-US')}`}</span>
          </a></li>`
      )
      .join('');
   const jsonLd = [
      {
         '@context': 'https://schema.org',
         '@type': 'ItemList',
         name: `${BRAND} Collection`,
         itemListElement: products.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: productUrl(p), name: p.name }))
      }
   ];
   const body = `
      <main style="${wrapStyle}">
        <h1 style="margin:0 0 6px;font-size:26px">${BRAND} Collection</h1>
        <p style="margin:0 0 20px;opacity:.7">${esc(description)}</p>
        <ul style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:16px;padding:0">${items}</ul>
      </main>`;
   return renderPage(template, { title, description, url, jsonLd, body });
}

// What a friend's postcard link looks like in WhatsApp before it is opened. One page serves every postcard: which
// one it is sits in the part of the link after "#", which link previews never see.
function postcardPage(template) {
   return renderPage(template, {
      title: 'A postcard for you',
      description: 'It came a long way. Turn it over.',
      url: `${ORIGIN}/postcard`,
      image: `${ORIGIN}/images/postcard/preview.jpg`,
      body: '<div style="min-height:100vh;background:#4E667A"></div>'
   })
      .replace(/<meta name="robots" content="[^"]*"\s*\/?>/, '<meta name="robots" content="noindex, follow" />')
      .replace(/<meta property="og:image:alt" content="[^"]*"\s*\/?>/, '<meta property="og:image:alt" content="A vintage postcard of Lake Como" />');
}

function storyPage(template, products) {
   const found = stories.filter((c) => products.some((p) => p._id === c.id));
   const text = (list) => list.map((t) => `<p style="line-height:1.6">${esc(t)}</p>`).join('');
   return renderPage(template, {
      title: `${DROP.name} | ${BRAND}`,
      description: `${DROP.short} The story behind the new pieces at ${BRAND}.`,
      url: `${ORIGIN}${DROP.path}`,
      body: `
      <main style="${wrapStyle}">
        <h1>${esc(DROP.name)}</h1>
        <p>${esc(DROP.quote)}</p>
        ${DROP.chapters.map((c) => `<h2>${esc(c.title)}</h2>${text(c.text)}`).join('')}
        ${found.map((c) => `<h2><a href="/products/${esc(c.id)}">${esc(products.find((p) => p._id === c.id).name)}</a></h2>${text([c.creed, c.story[0]])}`).join('')}
      </main>`
   });
}

function sitemap(products) {
   const today = new Date().toISOString().slice(0, 10);
   const staticPages = [
      ['/', '1.0', 'daily'],
      ['/products', '0.95', 'daily'],
      ['/products?category=t-shirts', '0.85', 'weekly'],
      ['/products?category=shirts', '0.85', 'weekly'],
      ['/products?category=denims', '0.85', 'weekly'],
      ['/products?category=hoodies', '0.85', 'weekly'],
      ['/products?category=jackets', '0.85', 'weekly'],
      [DROP.path, '0.8', 'weekly'],
      ['/contact', '0.6', 'monthly'],
      ['/faq', '0.5', 'monthly'],
      ['/shipping-policy', '0.3', 'yearly'],
      ['/exchange-policy', '0.3', 'yearly'],
      ['/privacy-policy', '0.2', 'yearly']
   ];
   const urls = staticPages.map(
      ([loc, priority, freq]) =>
         `  <url>\n    <loc>${esc(ORIGIN + loc)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${freq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`
   );
   for (const p of products) {
      const lastmod = (p.updatedAt || p.createdAt || today).slice(0, 10);
      const imgs = (p.images || [])
         .filter((u) => /^https?:\/\//.test(u))
         .slice(0, 5)
         .map((u) => `\n    <image:image>\n      <image:loc>${esc(u)}</image:loc>\n      <image:title>${esc(p.name)} | ${BRAND}</image:title>\n    </image:image>`)
         .join('');
      urls.push(`  <url>\n    <loc>${esc(productUrl(p))}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>${imgs}\n  </url>`);
   }
   return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.join('\n')}\n</urlset>\n`;
}

async function main() {
   const templatePath = path.join(dist, 'index.html');
   if (!fs.existsSync(templatePath)) throw new Error('dist/index.html not found: run vite build first');
   const template = fs.readFileSync(templatePath, 'utf8');
   const apiUrl = readApiUrl();

   let products = [];
   const seed = {};
   try {
      const productsJson = await fetchJson(apiUrl, '/products?limit=1000');
      products = productList(productsJson);
      seed['/products?limit=1000'] = productsJson;
      for (const endpoint of ['/categories', '/settings']) {
         try {
            seed[endpoint] = await fetchJson(apiUrl, endpoint);
         } catch {
            /* optional */
         }
      }
   } catch (err) {
      console.warn(`[prerender] Could not load products from ${apiUrl} (${err.message}). Writing static pages only.`);
   }

   const seedTag = Object.keys(seed).length ? seedScript(seed) : '';
   const withSeed = (html) => (seedTag ? html.replace('</head>', `    ${seedTag}\n  </head>`) : html);
   fs.writeFileSync(templatePath, withSeed(template));

   fs.mkdirSync(path.join(dist, 'products'), { recursive: true });
   fs.writeFileSync(path.join(dist, 'products.html'), withSeed(collectionPage(template, products)));
   for (const p of products) {
      fs.writeFileSync(path.join(dist, 'products', `${p._id}.html`), withSeed(productPage(template, p)));
   }
   fs.writeFileSync(path.join(dist, `${DROP.path.slice(1)}.html`), withSeed(storyPage(template, products)));
   fs.writeFileSync(path.join(dist, 'postcard.html'), withSeed(postcardPage(template)));
   fs.writeFileSync(path.join(dist, 'sitemap.xml'), sitemap(products));
   console.log(`[prerender] Wrote ${products.length} product pages, /products and sitemap.xml`);
}

main().catch((err) => {
   console.error('[prerender] failed:', err);
   process.exit(1);
});
