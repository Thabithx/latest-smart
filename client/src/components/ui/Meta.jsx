import React from 'react';
import { Helmet } from 'react-helmet-async';

const Meta = ({ title, description, keywords }) => {
   const siteTitle = 'Latest Smart';
   const fullTitle = title ? `${title} | ${siteTitle}` : 'Latest Smart | Contemporary Menswear';
   const defaultDescription = 'Latest Smart — Contemporary men\'s clothing store. Boxed minimal essentials, quick checkout, and physical showroom in Anuradhapura.';
   const defaultKeywords = 'Latest Smart, menswear, clothing store, Anuradhapura showroom, hoodies, tees, shirts';

   return (
      <Helmet>
         <title>{fullTitle}</title>
         <meta name="description" content={description || defaultDescription} />
         <meta name="keywords" content={keywords || defaultKeywords} />

         <meta property="og:title" content={fullTitle} />
         <meta property="og:description" content={description || defaultDescription} />
         <meta property="og:type" content="website" />

         <meta name="twitter:card" content="summary_large_image" />
         <meta name="twitter:title" content={fullTitle} />
         <meta name="twitter:description" content={description || defaultDescription} />
      </Helmet>
   );
};

export default Meta;
