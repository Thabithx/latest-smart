const Product = require('../models/Product');
const { isDevStore } = require('../config/database');
const devStore = require('../devStore');
const { saleBlock } = require('../utils/saleState');

const escapeXml = (unsafe) => {
   if (!unsafe) return '';
   return unsafe.toString()
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
};

exports.getFacebookFeed = async (req, res) => {
   try {
      const baseUrl = process.env.CLIENT_URL || 'https://latest-smart-store.01frost2222.workers.dev';
      const cleanBaseUrl = baseUrl.replace(/\/$/, '');

      let products = [];
      if (isDevStore()) {
         products = devStore.getProducts({ status: 'active' });
      } else {
         products = await Product.find({ status: { $nin: ['draft', 'archived'] } })
            .populate('category', 'name')
            .sort({ createdAt: -1 })
            .lean();
      }
      // Pieces that can't be bought online (shop only, not for sale, launch not open) stay out of the ads catalog
      products = products.filter((p) => !saleBlock(p));

      const feedHeader = `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">
<channel>
<title>Latest Smart Product Catalog</title>
<link>${escapeXml(cleanBaseUrl)}</link>
<description>Latest Smart | Make it yours. Contemporary menswear in Sri Lanka.</description>
`;

      let itemsXml = '';
      for (const product of products) {
         if (product.stock === undefined && product.stock !== 0) continue;
         if (!product.price) continue;
         if (!product.images || product.images.length === 0) continue;

         const id = String(product._id);
         const title = escapeXml(product.name);
         const description = escapeXml(product.description || product.name);
         const link = `${cleanBaseUrl}/products/${id}`;

         let imageLink = product.images[0];
         if (imageLink && !imageLink.startsWith('http')) {
            imageLink = `${cleanBaseUrl}${imageLink.startsWith('/') ? '' : '/'}${imageLink}`;
         }
         imageLink = escapeXml(imageLink);

         const price = `${Number(product.price).toFixed(2)} LKR`;
         const hasSale = product.salePrice > 0 && product.salePrice < product.price;
         const saleXml = hasSale ? `\n<g:sale_price>${Number(product.salePrice).toFixed(2)} LKR</g:sale_price>` : '';
         const totalStock = Array.isArray(product.variants) && product.variants.length > 0
            ? product.variants.reduce((acc, v) => acc + Math.max(0, Number(v.stock || 0)), 0)
            : Number(product.stock || 0);
         const availability = totalStock > 0 ? 'in_stock' : 'out_of_stock';
         const categoryLabel = escapeXml(product.category?.name || product.productType || 'Menswear');

         itemsXml += `
<item>
<g:id>${id}</g:id>
<g:title>${title}</g:title>
<g:description>${description}</g:description>
<g:link>${link}</g:link>
<g:image_link>${imageLink}</g:image_link>
<g:brand>Latest Smart</g:brand>
<g:condition>new</g:condition>
<g:availability>${availability}</g:availability>
<g:price>${price}</g:price>${saleXml}
<g:product_type>${categoryLabel}</g:product_type>
<g:google_product_category>Apparel &amp; Accessories &gt; Clothing</g:google_product_category>
</item>`;
      }

      res.set('Content-Type', 'application/xml; charset=utf-8');
      res.set('Cache-Control', 'public, max-age=300');
      res.send(feedHeader + itemsXml + '\n</channel>\n</rss>');
   } catch (err) {
      console.error('Feed generation error:', err);
      res.status(500).send('Error generating product feed');
   }
};
