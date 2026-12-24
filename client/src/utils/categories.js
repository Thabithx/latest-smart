/**
 * Storefront category normalisation.
 *
 * Polos are sold as the store's "T-Shirts" line, so every polo / tee spelling
 * (category names, slugs, productType values) resolves to the same key and is
 * always shown to shoppers as "T-Shirts".
 */

const DISPLAY_LABELS = {
   't-shirt': 'T-Shirts',
   denim: 'Denims',
   trouser: 'Trousers',
   hoodie: 'Hoodies',
   jacket: 'Jackets',
   shirt: 'Shirts'
};

export function canonicalCategoryKey(val) {
   const s = String(val || '').trim().toLowerCase().replace(/[-_]/g, ' ').replace(/\s+/g, ' ');
   if (!s) return '';
   if (s === 'all') return 'all';
   if (s === 'denim' || s === 'denims' || s === 'jeans') return 'denim';
   if (
      s === 'trouser' || s === 'trousers' || s === 'chinos' || s === 'chino' || s === 'premium chinos' ||
      s === 'pant' || s === 'pants'
   ) {
      return 'trouser';
   }
   if (
      s === 't shirt' || s === 't shirts' || s === 'tshirt' || s === 'tshirts' || s === 'tee' || s === 'tees' ||
      s === 'polo' || s === 'polos' || s === 'premium polo' || s === 'premium polos' || s === 'polo tee' ||
      s === 'polo tees' || s === 'knit polo' || s === 'knit polos'
   ) {
      return 't-shirt';
   }
   if (s === 'hoodie' || s === 'hoodies' || s === 'outerwear') return 'hoodie';
   if (s === 'jacket' || s === 'jackets') return 'jacket';
   if (s === 'tank' || s === 'tanks') return 'tank';
   if (s === 'jersey' || s === 'jerseys') return 'jersey';
   if (s === 'formal shirt' || s === 'formal shirts') return 'formal shirt';
   if (s === 'casual shirt' || s === 'casual shirts') return 'casual shirt';
   if (s === 'shirt' || s === 'shirts') return 'shirt';
   if (s === 'tie' || s === 'ties') return 'tie';
   if (s === 'cap' || s === 'caps') return 'cap';
   if (s === 'sock' || s === 'socks') return 'sock';
   if (s === 'belt' || s === 'belts') return 'belt';
   if (s === 'perfume' || s === 'perfumes') return 'perfume';
   return s.replace(/s$/, '');
}

/** Shopper-facing label for any category name or slug ("Premium Polos" → "T-Shirts"). */
export function displayCategoryName(val, fallback = '') {
   const raw = String(val || '').trim();
   if (!raw) return fallback;
   const key = canonicalCategoryKey(raw);
   if (key === 't-shirt' || key === 'trouser') return DISPLAY_LABELS[key];
   // Bare slugs such as "jackets" or "denim" get their tidy plural label
   if (DISPLAY_LABELS[key] && raw === raw.toLowerCase()) return DISPLAY_LABELS[key];
   return raw
      .replace(/[-_]+/g, ' ')
      .replace(/\b[a-z]/g, (ch) => ch.toUpperCase());
}

export function productCategoryFields(product) {
   if (!product) return [];
   return [
      ...(Array.isArray(product.categories)
         ? product.categories.flatMap((c) => [c?.name, c?.slug, typeof c === 'string' ? c : ''])
         : []),
      product.category?.name,
      product.category?.slug,
      typeof product.category === 'string' ? product.category : '',
      product.productType
   ].filter(Boolean);
}

export function productMatchesCategory(product, catVal) {
   const targetKey = canonicalCategoryKey(catVal);
   if (!targetKey || targetKey === 'all') return true;
   return productCategoryFields(product).some((f) => canonicalCategoryKey(f) === targetKey);
}

/** Primary category label for a product card / detail page. */
export function productCategoryLabel(product, fallback = "Men's") {
   const type = /^apparel$/i.test(String(product?.productType || '').trim()) ? '' : product?.productType;
   const name = product?.categories?.[0]?.name || product?.category?.name || type || '';
   return name ? displayCategoryName(name, fallback) : fallback;
}

/**
 * The store's fixed product types, in the order the admin picker shows them. Each one resolves to a
 * storefront category, so a product filed here always appears under the right menu and filter.
 */
export const STORE_PRODUCT_TYPES = [
   'T-Shirts',
   'Shirts',
   'Formal Shirts',
   'Casual Shirts',
   'Trousers',
   'Denims',
   'Shorts',
   'Hoodies',
   'Jackets',
   'Tanks',
   'Jerseys',
   'Ties',
   'Belts',
   'Caps',
   'Socks',
   'Perfumes'
];

/** Categories offered in the menu and on the homepage. Each one shows only while it has pieces in it. */
export const NAV_CATEGORIES = [
   { label: 'T-Shirts', slug: 't-shirts' },
   { label: 'Shirts', slug: 'shirts' },
   { label: 'Trousers', slug: 'trousers' },
   { label: 'Denims', slug: 'denims' },
   { label: 'Hoodies', slug: 'hoodies' },
   { label: 'Jackets', slug: 'jackets' }
];
