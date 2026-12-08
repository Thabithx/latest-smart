import React from 'react';
import { Helmet } from 'react-helmet-async';

const CANONICAL_ORIGIN = 'https://latestsmartclothing.com';

const Meta = ({ title, description, keywords, image = '/og-logo.jpg', type = 'website', jsonLd = null }) => {
   const siteTitle = 'Latest Smart';
   const fullTitle = title ? `${title} | ${siteTitle}` : `${siteTitle} | Official Menswear & Clothing Store`;
   const defaultDescription =
      'Latest Smart (latestsmartclothing.com): Contemporary menswear online store and flagship showroom in Anuradhapura, Sri Lanka. Shop tailored shirts, varsity bomber jackets, knit polos, tees, and hoodies. Make it yours.';
   const defaultKeywords =
      'Latest Smart, latest smart, Latest Smart Clothing, latestsmartclothing.com, Latest Smart Sri Lanka, Latest Smart Anuradhapura, Make it yours, menswear Sri Lanka, shirts, varsity bomber jackets, knit polos, oversized tees, hoodies';

   const pathname = typeof window !== 'undefined' ? window.location.pathname : '/';
   const canonicalUrl = `${CANONICAL_ORIGIN}${pathname}`;
   const resolvedImage = image?.startsWith('/') ? `${CANONICAL_ORIGIN}${image}` : image;

   return (
      <Helmet>
         <title>{fullTitle}</title>
         <meta name="description" content={description || defaultDescription} />
         <meta name="keywords" content={keywords || defaultKeywords} />
         <meta name="robots" content="index, follow, max-image-preview:large" />
         {canonicalUrl && <link rel="canonical" href={canonicalUrl} />}

         <meta property="og:site_name" content="Latest Smart" />
         <meta property="og:title" content={fullTitle} />
         <meta property="og:description" content={description || defaultDescription} />
         <meta property="og:type" content={type} />
         {canonicalUrl && <meta property="og:url" content={canonicalUrl} />}
         {resolvedImage && <meta property="og:image" content={resolvedImage} />}

         <meta name="twitter:card" content="summary_large_image" />
         <meta name="twitter:title" content={fullTitle} />
         <meta name="twitter:description" content={description || defaultDescription} />
         {resolvedImage && <meta name="twitter:image" content={resolvedImage} />}

         {jsonLd && (
            <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
         )}
      </Helmet>
   );
};

export default Meta;
