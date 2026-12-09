import React from 'react';
import { Helmet } from 'react-helmet-async';

const CANONICAL_ORIGIN = 'https://latestsmartclothing.com';
const SITE_NAME = 'Latest Smart';

const HOME_TITLE = "Latest Smart Clothing | Men's Clothing Store in Sri Lanka";

/**
 * Per-page SEO tags. Titles lead with the page and end with the brand
 * ("Monaco Graphite T-Shirt | Latest Smart") so every result reinforces "Latest Smart".
 */
const Meta = ({
   title,
   description,
   keywords,
   image = '/og-logo.jpg',
   type = 'website',
   jsonLd = null,
   noindex = false
}) => {
   const shareTitle = !title ? HOME_TITLE : title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`;
   const defaultDescription =
      'Latest Smart (Latest Smart Clothing) — official online store and two-floor menswear showroom in Anuradhapura, Sri Lanka. Shop T-shirts, shirts, jackets, denims and trousers with island-wide delivery. Make it yours.';
   const defaultKeywords =
      'Latest Smart, latest smart, Latest Smart Clothing, latest smart clothing, latestsmartclothing, latestsmartclothing.com, Latest Smart Anuradhapura, Latest Smart Sri Lanka, latestsmartclo, menswear Sri Lanka, clothing store Anuradhapura, T-shirts, shirts, jackets, denims';

   const pathname = typeof window !== 'undefined' ? window.location.pathname : '/';
   const canonicalUrl = `${CANONICAL_ORIGIN}${pathname === '/' ? '/' : pathname.replace(/\/+$/, '')}`;
   const resolvedImage = image?.startsWith('/') ? `${CANONICAL_ORIGIN}${image}` : image;
   const desc = description || defaultDescription;

   return (
      <Helmet>
         <title>{shareTitle}</title>
         <meta name="description" content={desc} />
         <meta name="keywords" content={keywords || defaultKeywords} />
         <meta
            name="robots"
            content={noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large, max-snippet:-1'}
         />
         <link rel="canonical" href={canonicalUrl} />

         <meta property="og:site_name" content={SITE_NAME} />
         <meta property="og:title" content={shareTitle} />
         <meta property="og:description" content={desc} />
         <meta property="og:type" content={type} />
         <meta property="og:url" content={canonicalUrl} />
         {resolvedImage && <meta property="og:image" content={resolvedImage} />}

         <meta name="twitter:card" content="summary_large_image" />
         <meta name="twitter:title" content={shareTitle} />
         <meta name="twitter:description" content={desc} />
         {resolvedImage && <meta name="twitter:image" content={resolvedImage} />}

         {jsonLd && <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>}
      </Helmet>
   );
};

export default Meta;
