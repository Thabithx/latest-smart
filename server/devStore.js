const categories = [
   { _id: 'dev-cat-new', name: 'New Arrivals', slug: 'new-arrivals', description: 'Latest seasonal drop', sortOrder: 1 },
   { _id: 'dev-cat-best', name: 'Best Sellers', slug: 'best-sellers', description: 'Signature Luzzio pieces', sortOrder: 2 },
   { _id: 'dev-cat-tees', name: 'T-Shirts', slug: 't-shirts', description: 'Heavyweight essential tees', sortOrder: 3 },
   { _id: 'dev-cat-shirts', name: 'Shirts', slug: 'shirts', description: 'Architectural overshirts & tailoring', sortOrder: 4 },
   { _id: 'dev-cat-hoodies', name: 'Hoodies', slug: 'hoodies', description: 'Structured heavyweight fleece', sortOrder: 5 },
   { _id: 'dev-cat-jackets', name: 'Jackets', slug: 'jackets', description: 'Technical outerwear & coats', sortOrder: 6 },
   { _id: 'dev-cat-polos', name: 'Premium Polos', slug: 'premium-polos', description: 'Fine-knit polos', sortOrder: 7 },
   { _id: 'dev-cat-chinos', name: 'Premium Chinos', slug: 'premium-chinos', description: 'Tailored trousers & chinos', sortOrder: 8 },
   { _id: 'dev-cat-sale', name: 'Sale', slug: 'sale', description: 'Archive reductions', sortOrder: 9 }
];

const now = Date.now();
const daysAgo = (d) => new Date(now - d * 86400000).toISOString();

const products = [
   {
      _id: 'dev-prod-tank-flow',
      name: 'Let With The Flow Acid-Wash Tank',
      slug: 'let-with-the-flow-acid-wash-tank',
      description: 'Mineral-dyed charcoal sleeveless muscle tank crafted from heavyweight combed cotton with ribbed crew neckline, deep raw-edge armholes, left-chest emblem, and full distressed typographic back print.',
      material: '100% Mineral-Dyed Cotton Jersey (300GSM)',
      price: 4900,
      salePrice: 0,
      stock: 36,
      categories: [categories[0], categories[1], categories[2]],
      category: categories[2],
      images: ['/images/products/flow-tank-front.svg', '/images/products/flow-tank-back.svg'],
      colors: ['Charcoal', 'Obsidian'],
      sizes: ['S', 'M', 'L', 'XL'],
      variants: [
         { size: 'S', stock: 8 },
         { size: 'M', stock: 12 },
         { size: 'L', stock: 10 },
         { size: 'XL', stock: 6 }
      ],
      rating: 5.0,
      numReviews: 19,
      reviews: [
         {
            _id: 'rev-flow-1',
            name: 'Nadeesha K.',
            rating: 5,
            comment: 'The acid-wash charcoal texture and back print look crazy clean in person. Fits relaxed around the shoulders.',
            isVerified: true,
            createdAt: daysAgo(1)
         }
      ],
      createdAt: daysAgo(0)
   },
   {
      _id: 'dev-prod-tee-obsidian',
      name: 'Obsidian 320GSM Boxy Tee',
      slug: 'obsidian-320gsm-boxy-tee',
      description: 'Cut from 320GSM combed organic cotton with a dropped shoulder silhouette, dense ribbed mock-neck collar, and clean blind-stitched hems.',
      material: '100% Combed Heavyweight Cotton (320GSM)',
      price: 5800,
      salePrice: 0,
      stock: 42,
      categories: [categories[0], categories[1], categories[2]],
      category: categories[2],
      images: ['/images/products/tee-black.jpg', '/images/products/tee-black.jpg'],
      colors: ['Obsidian', 'Bone', 'Charcoal'],
      sizes: ['S', 'M', 'L', 'XL'],
      variants: [
         { size: 'S', stock: 10 },
         { size: 'M', stock: 14 },
         { size: 'L', stock: 12 },
         { size: 'XL', stock: 6 }
      ],
      rating: 4.9,
      numReviews: 24,
      reviews: [
         {
            _id: 'rev-1',
            name: 'Kaveesha Perera',
            rating: 5,
            comment: 'The collar holds its shape all day and the drape feels genuinely luxury. Best heavyweight tee I own.',
            isVerified: true,
            createdAt: daysAgo(4)
         }
      ],
      createdAt: daysAgo(1)
   },
   {
      _id: 'dev-prod-shirt-bone',
      name: 'Atelier Camp-Collar Overshirt',
      slug: 'atelier-camp-collar-overshirt',
      description: 'Architectural cotton-twill overshirt featuring twin bellows chest pockets, matte horn buttons, and an effortless boxy drape built for layering.',
      material: '100% Brushed Japanese Cotton Twill',
      price: 9800,
      salePrice: 8400,
      stock: 26,
      categories: [categories[0], categories[3], categories[8]],
      category: categories[3],
      images: ['/images/products/shirt-bone.svg', '/images/products/shirt-bone.svg'],
      colors: ['Bone', 'Obsidian', 'Slate'],
      sizes: ['S', 'M', 'L', 'XL'],
      variants: [
         { size: 'S', stock: 5 },
         { size: 'M', stock: 9 },
         { size: 'L', stock: 8 },
         { size: 'XL', stock: 4 }
      ],
      rating: 4.8,
      numReviews: 15,
      reviews: [
         {
            _id: 'rev-2',
            name: 'Dilantha Silva',
            rating: 5,
            comment: 'Wears cleanly open over a black tee or buttoned up for evening dinners. Zero creasing after travel.',
            isVerified: true,
            createdAt: daysAgo(6)
         }
      ],
      createdAt: daysAgo(2)
   },
   {
      _id: 'dev-prod-hoodie-crimson',
      name: 'Crimson Signature Fleece Hoodie',
      slug: 'crimson-signature-fleece-hoodie',
      description: '480GSM loopback French terry hoodie engineered with a structured double-lined hood, tonal charcoal side gussets, and reinforced rib cuffs.',
      material: '480GSM Loopback Cotton Fleece',
      price: 12900,
      salePrice: 10900,
      stock: 30,
      categories: [categories[0], categories[1], categories[4], categories[8]],
      category: categories[4],
      images: ['/images/products/hoodie-crimson.jpg', '/images/products/hoodie-crimson.jpg'],
      colors: ['Crimson', 'Obsidian', 'Charcoal'],
      sizes: ['S', 'M', 'L', 'XL'],
      variants: [
         { size: 'S', stock: 6 },
         { size: 'M', stock: 10 },
         { size: 'L', stock: 9 },
         { size: 'XL', stock: 5 }
      ],
      rating: 4.9,
      numReviews: 31,
      reviews: [
         {
            _id: 'rev-3',
            name: 'Aryan Fernando',
            rating: 5,
            comment: 'That deep red tone in person is unreal. Heavyweight, structured hood, and super comfortable.',
            isVerified: true,
            createdAt: daysAgo(3)
         }
      ],
      createdAt: daysAgo(3)
   },
   {
      _id: 'dev-prod-jacket-bomber',
      name: 'Stealth Technical Bomber Jacket',
      slug: 'stealth-technical-bomber-jacket',
      description: 'Cropped matte-nylon flight jacket with water-repellent finish, two-way brushed steel zip, utility sleeve pocket, and breathable quilted lining.',
      material: 'Recycled Matte Ripstop Nylon / Cupro Lining',
      price: 18500,
      salePrice: 0,
      stock: 19,
      categories: [categories[0], categories[1], categories[5]],
      category: categories[5],
      images: ['/images/products/jacket-black.svg', '/images/products/jacket-black.svg'],
      colors: ['Obsidian', 'Graphite'],
      sizes: ['S', 'M', 'L', 'XL'],
      variants: [
         { size: 'S', stock: 3 },
         { size: 'M', stock: 7 },
         { size: 'L', stock: 6 },
         { size: 'XL', stock: 3 }
      ],
      rating: 5.0,
      numReviews: 18,
      reviews: [
         {
            _id: 'rev-4',
            name: 'Shehan Jayawardena',
            rating: 5,
            comment: 'Hardware feels solid, fit is cropped right at the waist, and the subtle crimson pull tab completes it.',
            isVerified: true,
            createdAt: daysAgo(5)
         }
      ],
      createdAt: daysAgo(4)
   },
   {
      _id: 'dev-prod-polo-charcoal',
      name: 'Merino Blend Knit Polo',
      slug: 'merino-blend-knit-polo',
      description: 'Fine-gauge breathable knit polo featuring a crisp spread collar, tonal three-button placket, and minimal crimson bar-tack detail.',
      material: '70% Extra-Fine Merino Wool, 30% Silk',
      price: 8900,
      salePrice: 7500,
      stock: 28,
      categories: [categories[1], categories[6], categories[8]],
      category: categories[6],
      images: ['/images/products/polo-charcoal.svg', '/images/products/polo-charcoal.svg'],
      colors: ['Charcoal', 'Obsidian', 'Sand'],
      sizes: ['S', 'M', 'L', 'XL'],
      variants: [
         { size: 'S', stock: 6 },
         { size: 'M', stock: 10 },
         { size: 'L', stock: 8 },
         { size: 'XL', stock: 4 }
      ],
      rating: 4.7,
      numReviews: 14,
      reviews: [],
      createdAt: daysAgo(5)
   },
   {
      _id: 'dev-prod-chinos-obsidian',
      name: 'Pleated Tailored Taper Chinos',
      slug: 'pleated-tailored-taper-chinos',
      description: 'Single-pleat tapered trousers crafted from stretch cotton-gabardine with hidden coin pocket, horn button closure, and sharp central press.',
      material: '98% Compact Cotton Gabardine, 2% Elastane',
      price: 9400,
      salePrice: 0,
      stock: 34,
      categories: [categories[0], categories[1], categories[7]],
      category: categories[7],
      images: ['/images/products/chinos-black.svg', '/images/products/chinos-black.svg'],
      colors: ['Obsidian', 'Charcoal', 'Stone'],
      sizes: ['30', '32', '34', '36'],
      variants: [
         { size: '30', stock: 7 },
         { size: '32', stock: 12 },
         { size: '34', stock: 10 },
         { size: '36', stock: 5 }
      ],
      rating: 4.8,
      numReviews: 21,
      reviews: [],
      createdAt: daysAgo(6)
   },
   {
      _id: 'dev-prod-boots-heritage',
      name: 'Monolith Calfskin Chelsea Boots',
      slug: 'monolith-calfskin-chelsea-boots',
      description: 'Goodyear-welted full-grain leather boots with storm welt, cushioned calfskin insole, and high-traction commando lug sole.',
      material: '100% Full-Grain Calfskin Leather',
      price: 22500,
      salePrice: 18900,
      stock: 14,
      categories: [categories[1], categories[8]],
      category: categories[5],
      images: ['/images/products/boots-heritage.jpg', '/images/products/boots-heritage.jpg'],
      colors: ['Obsidian', 'Espresso'],
      sizes: ['40', '41', '42', '43', '44'],
      variants: [
         { size: '40', stock: 2 },
         { size: '41', stock: 4 },
         { size: '42', stock: 4 },
         { size: '43', stock: 3 },
         { size: '44', stock: 1 }
      ],
      rating: 4.9,
      numReviews: 11,
      reviews: [],
      createdAt: daysAgo(8)
   },
   {
      _id: 'dev-prod-bag-urban',
      name: 'Noir Utility Crossbody Bag',
      slug: 'noir-utility-crossbody-bag',
      description: 'Compact weatherproof ballistic-nylon crossbody with magnetic Fidlock buckle, padded tech sleeve, and stealth matte hardware.',
      material: '1680D Ballistic Nylon',
      price: 7400,
      salePrice: 0,
      stock: 25,
      categories: [categories[0], categories[1]],
      category: categories[2],
      images: ['/images/products/bag-urban.jpg', '/images/products/bag-urban.jpg'],
      colors: ['Obsidian', 'Olive'],
      sizes: ['One Size'],
      variants: [{ size: 'One Size', stock: 25 }],
      rating: 4.7,
      numReviews: 9,
      reviews: [],
      createdAt: daysAgo(10)
   },
   {
      _id: 'dev-prod-polo-emerald',
      name: 'Emerald Fine Piqué Polo',
      slug: 'emerald-fine-pique-polo',
      description: 'Structured forest-emerald cotton piqué polo featuring a clean rib-knit spread collar and balanced shoulder silhouette.',
      material: '100% Combed Mercerized Piqué Cotton',
      price: 7800,
      salePrice: 0,
      stock: 22,
      categories: [categories[0], categories[6]],
      category: categories[6],
      images: ['/images/products/polo-emerald.svg'],
      colors: ['Green', 'Obsidian', 'Charcoal'],
      sizes: ['S', 'M', 'L', 'XL'],
      variants: [
         { size: 'S', stock: 5 },
         { size: 'M', stock: 8 },
         { size: 'L', stock: 6 },
         { size: 'XL', stock: 3 }
      ],
      rating: 4.9,
      numReviews: 7,
      reviews: [],
      createdAt: daysAgo(1)
   },
   {
      _id: 'dev-prod-shirt-slate',
      name: 'Slate Waffle Knit Half-Shirt',
      slug: 'slate-waffle-knit-half-shirt',
      description: 'Textured waffle-knit half-sleeve button-down tailored with matte tonal buttons and relaxed drape.',
      material: '100% Textured Waffle Cotton',
      price: 8200,
      salePrice: 0,
      stock: 20,
      categories: [categories[0], categories[3]],
      category: categories[3],
      images: ['/images/products/shirt-slate.svg'],
      colors: ['Slate', 'Charcoal', 'Bone'],
      sizes: ['S', 'M', 'L', 'XL'],
      variants: [
         { size: 'S', stock: 4 },
         { size: 'M', stock: 7 },
         { size: 'L', stock: 6 },
         { size: 'XL', stock: 3 }
      ],
      rating: 4.8,
      numReviews: 5,
      reviews: [],
      createdAt: daysAgo(2)
   },
   {
      _id: 'dev-prod-tank-bone',
      name: 'Bone Heavyweight Sleeveless Tank',
      slug: 'bone-heavyweight-sleeveless-tank',
      description: 'Minimal heavyweight combed cotton sleeveless cut in chalk bone with deep ribbed armholes and clean collar.',
      material: '100% Heavyweight Cotton Jersey (300GSM)',
      price: 4600,
      salePrice: 0,
      stock: 28,
      categories: [categories[0], categories[2]],
      category: categories[2],
      images: ['/images/products/tank-bone.svg'],
      colors: ['Bone', 'Charcoal', 'Obsidian'],
      sizes: ['S', 'M', 'L', 'XL'],
      variants: [
         { size: 'S', stock: 7 },
         { size: 'M', stock: 9 },
         { size: 'L', stock: 8 },
         { size: 'XL', stock: 4 }
      ],
      rating: 4.9,
      numReviews: 6,
      reviews: [],
      createdAt: daysAgo(1)
   }
];

function getCategories() {
   return categories;
}

function getProducts(query = {}) {
   let list = [...products];
   const limit = parseInt(query.limit, 10);
   if (limit) list = list.slice(0, limit);
   return list;
}

function getProduct(id) {
   return products.find((p) => p._id === id || p.slug === id) || null;
}

module.exports = { getCategories, getProducts, getProduct };
