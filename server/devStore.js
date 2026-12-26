const { collectCodesFromList, normalizeSizeChartData, prepareProductPayload } = require('./utils/productCodes');

const categories = [
   { _id: 'dev-cat-new', name: 'New Arrivals', slug: 'new-arrivals', description: 'Latest seasonal drop', sortOrder: 1 },
   { _id: 'dev-cat-best', name: 'Best Sellers', slug: 'best-sellers', description: 'Signature Latest Smart pieces', sortOrder: 2 },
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
   },
   {
      _id: 'dev-prod-shirt-pinstripe',
      name: 'Grey Pinstripe Tailored Shirt',
      slug: 'grey-pinstripe-tailored-shirt',
      description: 'Crisp pale-grey hairline pinstripe long-sleeve dress shirt finished with signature chest emblem, matte obsidian buttons, and structured cutaway collar.',
      material: '100% Fine Combed Poplin Cotton',
      price: 8900,
      salePrice: 0,
      stock: 28,
      categories: [categories[0], categories[1], categories[3]],
      category: categories[3],
      images: ['/images/products/shirt-pinstripe-front.jpg', '/images/products/shirt-pinstripe-back.jpg'],
      colors: ['Slate', 'Charcoal'],
      sizes: ['S', 'M', 'L', 'XL'],
      variants: [
         { size: 'S', stock: 6 },
         { size: 'M', stock: 9 },
         { size: 'L', stock: 8 },
         { size: 'XL', stock: 5 }
      ],
      rating: 4.9,
      numReviews: 12,
      reviews: [],
      status: 'active',
      createdAt: daysAgo(0)
   },
   {
      _id: 'dev-prod-jacket-la-varsity',
      name: 'LA Varsity Contrast Bomber Jacket',
      slug: 'la-varsity-contrast-bomber-jacket',
      description: 'Heavyweight court varsity jacket pairing a bright ivory body with pitch-black raglan sleeves, tonal snap closures, embroidered chest crest, and striped rib trim.',
      material: 'Heavyweight Brushed Fleece & Contrast Ribbing',
      price: 16500,
      salePrice: 14500,
      stock: 22,
      categories: [categories[0], categories[1], categories[5], categories[8]],
      category: categories[5],
      images: ['/images/products/jacket-la-front.jpg', '/images/products/jacket-la-back.jpg'],
      colors: ['Bone', 'Obsidian'],
      sizes: ['S', 'M', 'L', 'XL'],
      variants: [
         { size: 'S', stock: 4 },
         { size: 'M', stock: 7 },
         { size: 'L', stock: 7 },
         { size: 'XL', stock: 4 }
      ],
      rating: 5.0,
      numReviews: 16,
      reviews: [],
      status: 'active',
      createdAt: daysAgo(0)
   },
   {
      _id: 'dev-prod-polo-espresso-stripe',
      name: 'Espresso Vertical-Stripe Knit Polo',
      slug: 'espresso-vertical-stripe-knit-polo',
      description: 'Textured cotton-knit polo in deep espresso brown accented by cream vertical engineered stripes, ribbed cuffs, and three-button placket.',
      material: '100% Breathable Textured Cotton Knit',
      price: 8400,
      salePrice: 0,
      stock: 26,
      categories: [categories[0], categories[1], categories[6]],
      category: categories[6],
      images: ['/images/products/polo-espresso-front.jpg', '/images/products/polo-espresso-back.jpg'],
      colors: ['Espresso', 'Sand'],
      sizes: ['S', 'M', 'L', 'XL'],
      variants: [
         { size: 'S', stock: 5 },
         { size: 'M', stock: 9 },
         { size: 'L', stock: 8 },
         { size: 'XL', stock: 4 }
      ],
      rating: 4.9,
      numReviews: 14,
      reviews: [],
      status: 'active',
      createdAt: daysAgo(0)
   },
   {
      _id: 'dev-prod-polo-ivory-knit',
      name: 'Ivory Open-Placket Knit Polo',
      slug: 'ivory-open-placket-knit-polo',
      description: 'Refined warm-ivory textured pique knit polo with an effortless single-button open collar, waffle-knit sleeves, and tailored ribbed hem.',
      material: '100% Fine Waffle-Textured Cotton Knit',
      price: 7900,
      salePrice: 0,
      stock: 30,
      categories: [categories[0], categories[1], categories[6]],
      category: categories[6],
      images: ['/images/products/polo-ivory-front.jpg', '/images/products/polo-ivory-back.jpg'],
      colors: ['Bone', 'Sand'],
      sizes: ['S', 'M', 'L', 'XL'],
      variants: [
         { size: 'S', stock: 6 },
         { size: 'M', stock: 10 },
         { size: 'L', stock: 9 },
         { size: 'XL', stock: 5 }
      ],
      rating: 4.8,
      numReviews: 10,
      reviews: [],
      status: 'active',
      createdAt: daysAgo(0)
   }
];

function getCategories() {
   return [...categories].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
}

const launches = [];

function getLaunches() {
   return [...launches].sort((a, b) => new Date(b.startsAt) - new Date(a.startsAt));
}

function saveLaunch(id, fields, productIds) {
   if (launches.some((l) => l._id !== id && l.name.toLowerCase() === fields.name.toLowerCase())) {
      throw Object.assign(new Error('Another launch already has this name.'), { statusCode: 400 });
   }
   let launch = launches.find((l) => l._id === id);
   if (id && !launch) return null;
   if (!launch) {
      launch = { _id: `dev-launch-${Date.now().toString(36)}` };
      launches.push(launch);
   }
   Object.assign(launch, fields);
   products.forEach((p) => {
      if (productIds.includes(p._id)) p.launch = launch;
      else if (p.launch?._id === launch._id) p.launch = null;
   });
   return launch;
}

function deleteLaunch(id) {
   const idx = launches.findIndex((l) => l._id === id);
   if (idx === -1) return false;
   launches.splice(idx, 1);
   return true;
}

function getProducts(query = {}) {
   let list = [...products];
   if (query.status && query.status !== 'all') {
      list = list.filter((p) => (p.status || 'active') === query.status);
   }
   const limit = parseInt(query.limit, 10);
   if (limit) list = list.slice(0, limit);
   return list;
}

function getProduct(id) {
   return products.find((p) => p._id === id || p.slug === id) || null;
}

// ==========================================
// STATEFUL SHOPIFY DEV STORE EXTENSIONS
// ==========================================

const discounts = [
   {
      _id: 'dev-disc-welcome10',
      code: 'WELCOME10',
      title: '10% Off First Showroom Order',
      type: 'percentage',
      value: 10,
      minOrderAmount: 3000,
      usageLimit: 500,
      usageCount: 42,
      appliesTo: 'All products',
      status: 'active',
      startsAt: daysAgo(30),
      endsAt: null,
      createdAt: daysAgo(30)
   },
   {
      _id: 'dev-disc-showroom500',
      code: 'SHOWROOM500',
      title: 'LKR 500 Off Anuradhapura Pickup',
      type: 'fixed_amount',
      value: 500,
      minOrderAmount: 4500,
      usageLimit: 200,
      usageCount: 19,
      appliesTo: 'All products',
      status: 'active',
      startsAt: daysAgo(15),
      endsAt: null,
      createdAt: daysAgo(15)
   },
   {
      _id: 'dev-disc-freeship',
      code: 'FREESHIP',
      title: 'Complimentary Express Courier',
      type: 'free_shipping',
      value: 0,
      minOrderAmount: 8000,
      usageLimit: 0,
      usageCount: 68,
      appliesTo: 'All orders over LKR 8,000',
      status: 'active',
      startsAt: daysAgo(20),
      endsAt: null,
      createdAt: daysAgo(20)
   }
];

const devOrders = [
   {
      _id: '6751a0000000000000001005',
      orderNumber: '#LS-1005',
      email: 'kaveesha.p@gmail.com',
      orderItems: [
         { name: 'Let With The Flow Acid-Wash Tank', qty: 1, image: '/images/products/flow-tank-front.svg', price: 4900, product: 'dev-prod-tank-flow', size: 'L', color: 'Charcoal', trackingNumber: '' },
         { name: 'Obsidian 320GSM Boxy Tee', qty: 1, image: '/images/products/tee-black.jpg', price: 5800, product: 'dev-prod-tee-obsidian', size: 'M', color: 'Obsidian', trackingNumber: '' }
      ],
      shippingAddress: { firstName: 'Kaveesha', lastName: 'Perera', address: '42 Galle Road', city: 'Colombo', postalCode: '00300', phone: '0771234567' },
      paymentMethod: 'Koko',
      itemsPrice: 10700,
      shippingPrice: 0,
      totalPrice: 10700,
      isPaid: true,
      paidAt: daysAgo(0),
      isDelivered: false,
      status: 'paid',
      financialStatus: 'paid',
      fulfillmentStatus: 'unfulfilled',
      channel: 'Online Store',
      trackingNumber: '',
      staffNote: 'VIP repeat client — pack with care.',
      timeline: [
         { message: 'Order #LS-1005 placed via Online Store', author: 'System', type: 'created', createdAt: daysAgo(0) },
         { message: 'Payment of LKR 10,700 verified via Koko Pay', author: 'Payment Gateway', type: 'payment', createdAt: daysAgo(0) }
      ],
      createdAt: daysAgo(0)
   },
   {
      _id: '6751a0000000000000001004',
      orderNumber: '#LS-1004',
      email: 'aryan.f@yahoo.com',
      orderItems: [
         { name: 'Crimson Signature Fleece Hoodie', qty: 1, image: '/images/products/hoodie-crimson.jpg', price: 10900, product: 'dev-prod-hoodie-crimson', size: 'L', color: 'Crimson', trackingNumber: 'FD-893210' }
      ],
      shippingAddress: { firstName: 'Aryan', lastName: 'Fernando', address: '18 Peradeniya Rd', city: 'Kandy', postalCode: '20000', phone: '0769876543' },
      paymentMethod: 'PayHere',
      itemsPrice: 10900,
      shippingPrice: 0,
      totalPrice: 10900,
      isPaid: true,
      paidAt: daysAgo(1),
      isDelivered: false,
      status: 'out for delivery',
      financialStatus: 'paid',
      fulfillmentStatus: 'fulfilled',
      channel: 'Online Store',
      carrier: 'Fadar Express',
      parcelWeight: 1,
      fadar_order_id: '893210',
      fadar_tracking_number: 'FD-893210',
      fadarMode: 'sandbox',
      trackingNumber: 'FD-893210',
      isArchived: false,
      tags: ['Fadar-Express'],
      fulfillments: [
         {
            _id: 'ful-dev-1004',
            fulfillmentNumber: '#LS-1004-F1',
            carrier: 'Fadar Express',
            trackingNumber: 'FD-893210',
            trackingUrl: 'https://www.fdedomestic.com/track?id=FD-893210',
            fadarOrderId: '893210',
            fadarMode: 'sandbox',
            parcelWeight: 1,
            codAmount: 0,
            exchange: false,
            status: 'fulfilled',
            notifyCustomer: true,
            items: [
               { name: 'Crimson Signature Fleece Hoodie', qty: 1, image: '/images/products/hoodie-crimson.jpg', price: 10900, product: 'dev-prod-hoodie-crimson', size: 'L', color: 'Crimson' }
            ],
            createdAt: daysAgo(1)
         }
      ],
      staffNote: '',
      timeline: [
         { message: 'Order #LS-1004 placed via Online Store', author: 'System', type: 'created', createdAt: daysAgo(1) },
         { message: 'Fulfilled with Fadar Express tracking FD-893210', author: 'Admin', type: 'fulfillment', createdAt: daysAgo(1) }
      ],
      createdAt: daysAgo(1)
   },
   {
      _id: '6751a0000000000000001003',
      orderNumber: '#LS-1003',
      email: 'dilantha.s@gmail.com',
      orderItems: [
         { name: 'Atelier Camp-Collar Overshirt', qty: 1, image: '/images/products/shirt-bone.svg', price: 8400, product: 'dev-prod-shirt-bone', size: 'M', color: 'Bone', trackingNumber: 'FD-892104' }
      ],
      shippingAddress: { firstName: 'Dilantha', lastName: 'Silva', address: 'New Bus Stand Rd', city: 'Anuradhapura', postalCode: '50000', phone: '0781423168' },
      paymentMethod: 'COD',
      itemsPrice: 8400,
      shippingPrice: 450,
      totalPrice: 8850,
      isPaid: true,
      paidAt: daysAgo(2),
      isDelivered: true,
      deliveredAt: daysAgo(1),
      status: 'delivered',
      financialStatus: 'paid',
      fulfillmentStatus: 'fulfilled',
      channel: 'Physical Showroom',
      carrier: 'Showroom Pickup',
      parcelWeight: 0.8,
      trackingNumber: 'PICKUP-ANR',
      isArchived: false,
      tags: ['Showroom-Pickup'],
      fulfillments: [
         {
            _id: 'ful-dev-1003',
            fulfillmentNumber: '#LS-1003-F1',
            carrier: 'Showroom Pickup',
            trackingNumber: 'PICKUP-ANR',
            trackingUrl: '',
            fadarOrderId: '',
            fadarMode: '',
            parcelWeight: 0.8,
            codAmount: 0,
            exchange: false,
            status: 'delivered',
            notifyCustomer: true,
            items: [
               { name: 'Atelier Camp-Collar Overshirt', qty: 1, image: '/images/products/shirt-bone.svg', price: 8400, product: 'dev-prod-shirt-bone', size: 'M', color: 'Bone' }
            ],
            createdAt: daysAgo(1)
         }
      ],
      staffNote: 'Showroom walk-in pickup completed.',
      timeline: [
         { message: 'Order #LS-1003 created at Anuradhapura Showroom', author: 'Admin', type: 'created', createdAt: daysAgo(2) },
         { message: 'Delivered / Collected in person', author: 'Admin', type: 'fulfillment', createdAt: daysAgo(1) }
      ],
      createdAt: daysAgo(2)
   },
   {
      _id: '6751a0000000000000001002',
      orderNumber: '#LS-1002',
      email: 'shehan.j@outlook.com',
      orderItems: [
         { name: 'Stealth Technical Bomber Jacket', qty: 1, image: '/images/products/jacket-black.svg', price: 18500, product: 'dev-prod-jacket-bomber', size: 'XL', color: 'Obsidian', trackingNumber: '' }
      ],
      shippingAddress: { firstName: 'Shehan', lastName: 'Jayawardena', address: '91 Ward Place', city: 'Colombo', postalCode: '00700', phone: '0712233445' },
      paymentMethod: 'COD',
      itemsPrice: 18500,
      shippingPrice: 0,
      totalPrice: 18500,
      isPaid: false,
      isDelivered: false,
      status: 'processing',
      financialStatus: 'pending',
      fulfillmentStatus: 'unfulfilled',
      channel: 'Online Store',
      trackingNumber: '',
      staffNote: 'Confirm size XL chest fit via WhatsApp before courier.',
      timeline: [
         { message: 'Order #LS-1002 placed (Cash on Delivery)', author: 'System', type: 'created', createdAt: daysAgo(3) }
      ],
      createdAt: daysAgo(3)
   },
   {
      _id: '6751a0000000000000001001',
      orderNumber: '#LS-1001',
      email: 'nadeesha.k@gmail.com',
      orderItems: [
         { name: 'Emerald Fine Piqué Polo', qty: 2, image: '/images/products/polo-emerald.svg', price: 7800, product: 'dev-prod-polo-emerald', size: 'M', color: 'Green', trackingNumber: '' }
      ],
      shippingAddress: { firstName: 'Nadeesha', lastName: 'Kumara', address: '12 Main St', city: 'Kurunegala', postalCode: '60000', phone: '0775544332' },
      paymentMethod: 'COD',
      itemsPrice: 15600,
      shippingPrice: 0,
      totalPrice: 15600,
      isPaid: false,
      isDelivered: false,
      status: 'draft',
      financialStatus: 'pending',
      fulfillmentStatus: 'unfulfilled',
      channel: 'Draft Order',
      trackingNumber: '',
      staffNote: 'Instagram DM inquiry — awaiting customer confirmation.',
      timeline: [
         { message: 'Draft order #LS-1001 created', author: 'Admin', type: 'created', createdAt: daysAgo(4) }
      ],
      createdAt: daysAgo(4)
   }
];

const devCustomers = [
   { _id: 'dev-user-1', name: 'Kaveesha Perera', email: 'kaveesha.p@gmail.com', role: 'user', city: 'Colombo', createdAt: daysAgo(45) },
   { _id: 'dev-user-2', name: 'Aryan Fernando', email: 'aryan.f@yahoo.com', role: 'user', city: 'Kandy', createdAt: daysAgo(32) },
   { _id: 'dev-user-3', name: 'Dilantha Silva', email: 'dilantha.s@gmail.com', role: 'user', city: 'Anuradhapura', createdAt: daysAgo(28) },
   { _id: 'dev-user-4', name: 'Shehan Jayawardena', email: 'shehan.j@outlook.com', role: 'user', city: 'Colombo', createdAt: daysAgo(15) },
   { _id: 'dev-user-5', name: 'Nadeesha Kumara', email: 'nadeesha.k@gmail.com', role: 'user', city: 'Kurunegala', createdAt: daysAgo(9) }
];

let devStoreSettings = {
   storeName: 'Latest Smart',
   storeEmail: 'thabith2222@gmail.com',
   storePhone: '077 698 4018',
   storeAddress: 'New Bus Stand, Near BOC Bank, Anuradhapura, 50000',
   currency: 'LKR',
   shippingRate: 450,
   freeShippingThreshold: 10000,
   taxRate: 0,
   codEnabled: true,
   kokoEnabled: true,
   payhereEnabled: true,
   showroomHours: 'Mon – Sat: 9:30 AM – 7:30 PM',
   fadarPickupName: 'Latest Smart Flagship',
   fadarOriginCity: 'Anuradhapura',
   fadarDefaultWeight: 1,
   fadarAutoBookOnDispatch: true,
   fadarSandboxFallback: true,
   invoiceFooterNote: 'Thank you for choosing Latest Smart. Exchanges accepted within 7 days with tags intact.',
   timerEnabled: false,
   timerEndTime: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
   timerMessage: 'Limited Archive Drop',
   siteMaintenance: false
};

function createProduct(payload) {
   const id = `dev-prod-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
   const { usedSkus, usedBarcodes } = collectCodesFromList(products);
   const prepared = prepareProductPayload(payload, { usedSkus, usedBarcodes, isCreate: true });
   const resolvedCats = (prepared.categories || []).map((cid) => categories.find((c) => c._id === cid) || cid).filter(Boolean);
   const variants = prepared.variants || [];
   const totalStock = variants.length > 0
      ? variants.reduce((s, v) => s + Number(v.stock || 0), 0)
      : Number(prepared.stock || 0);

   const newProd = {
      _id: id,
      name: prepared.name || 'Untitled Product',
      slug: (prepared.name || id).toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      description: prepared.description || '',
      material: prepared.material || '',
      price: Number(prepared.price || 0),
      salePrice: Number(prepared.salePrice || 0),
      compareAtPrice: Number(prepared.compareAtPrice || 0),
      costPerItem: Number(prepared.costPerItem || 0),
      status: prepared.status || 'active',
      inStoreOnly: Boolean(prepared.inStoreOnly),
      notForSale: Boolean(prepared.notForSale),
      launch: launches.find((l) => l._id === prepared.launch) || null,
      vendor: prepared.vendor || 'Latest Smart',
      productType: prepared.productType || 'Apparel',
      tags: prepared.tags || [],
      sku: prepared.sku,
      barcode: prepared.barcode,
      trackQuantity: prepared.trackQuantity !== false,
      stock: totalStock,
      categories: resolvedCats,
      category: resolvedCats[0] || categories[0],
      images: prepared.images?.length ? prepared.images : ['/images/products/tee-black.jpg'],
      colors: prepared.colors || ['Obsidian'],
      sizes: prepared.sizes || ['S', 'M', 'L', 'XL'],
      variants,
      sizeChart: prepared.sizeChart || '',
      sizeChartData: prepared.sizeChartData || normalizeSizeChartData(payload.sizeChartData),
      rating: 5,
      numReviews: 0,
      reviews: [],
      createdAt: new Date().toISOString()
   };
   products.unshift(newProd);
   return newProd;
}

function updateProduct(id, payload) {
   const idx = products.findIndex((p) => p._id === id);
   if (idx === -1) return null;
   const existing = products[idx];
   const { usedSkus, usedBarcodes } = collectCodesFromList(products, { excludeId: id });
   const prepared = prepareProductPayload(payload, {
      usedSkus,
      usedBarcodes,
      isCreate: false,
      fallbackSku: existing.sku || ''
   });
   const resolvedCats = prepared.categories
      ? prepared.categories.map((cid) => categories.find((c) => c._id === cid) || cid).filter(Boolean)
      : existing.categories;
   const variants = prepared.variants ?? existing.variants;
   const totalStock = variants?.length > 0
      ? variants.reduce((s, v) => s + Number(v.stock || 0), 0)
      : Number(prepared.stock ?? existing.stock ?? 0);

   products[idx] = {
      ...existing,
      ...prepared,
      launch: prepared.launch === undefined ? existing.launch : launches.find((l) => l._id === prepared.launch) || null,
      categories: resolvedCats,
      category: resolvedCats[0] || existing.category,
      variants,
      stock: totalStock
   };
   return products[idx];
}

function deleteProduct(id) {
   const idx = products.findIndex((p) => p._id === id);
   if (idx === -1) return false;
   products.splice(idx, 1);
   return true;
}

function adjustInventory(id, { stock, variants }) {
   const idx = products.findIndex((p) => p._id === id);
   if (idx === -1) return null;
   if (Array.isArray(variants)) {
      products[idx].variants = variants;
      products[idx].stock = variants.reduce((s, v) => s + Number(v.stock || 0), 0);
   } else if (typeof stock === 'number') {
      products[idx].stock = Math.max(0, stock);
   }
   return products[idx];
}

function setFeaturedOrder(ids = []) {
   products.forEach((p) => {
      const idx = ids.indexOf(String(p._id));
      p.featuredOrder = idx === -1 ? 0 : idx + 1;
   });
}

function bulkUpdateProducts({ ids = [], action, status, inStoreOnly, notForSale }) {
   let modifiedCount = 0;
   if (action === 'availability') {
      products.forEach((p) => {
         if (ids.includes(p._id)) {
            p.inStoreOnly = Boolean(inStoreOnly);
            p.notForSale = Boolean(notForSale);
            modifiedCount++;
         }
      });
      return { modifiedCount };
   }
   if (action === 'delete') {
      for (let i = products.length - 1; i >= 0; i--) {
         if (ids.includes(products[i]._id)) {
            products.splice(i, 1);
            modifiedCount++;
         }
      }
   } else if (action === 'status' && status) {
      products.forEach((p) => {
         if (ids.includes(p._id)) {
            p.status = status;
            modifiedCount++;
         }
      });
   }
   return { modifiedCount };
}

function createCategory(payload) {
   const cat = {
      _id: `dev-cat-${Date.now().toString(36)}`,
      name: payload.name,
      slug: (payload.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      description: payload.description || '',
      image: payload.image || '',
      sortOrder: categories.length + 1
   };
   categories.push(cat);
   return cat;
}

function updateCategory(id, payload) {
   const idx = categories.findIndex((c) => c._id === id);
   if (idx === -1) return null;
   categories[idx] = { ...categories[idx], ...payload };
   return categories[idx];
}

function deleteCategory(id) {
   const idx = categories.findIndex((c) => c._id === id);
   if (idx === -1) return false;
   categories.splice(idx, 1);
   return true;
}

function reorderCategories(orders = []) {
   orders.forEach(({ id, sortOrder }) => {
      const cat = categories.find((c) => c._id === id);
      if (cat) cat.sortOrder = sortOrder;
   });
   return getCategories();
}

function getOrders(query = {}) {
   let list = [...devOrders];
   if (query.status && query.status !== 'all') {
      list = list.filter((o) => o.status === query.status);
   }
   return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

function itemKey(it) {
   return `${it.product || it.name || ''}::${it.size || ''}::${it.color || ''}`;
}

function syncFulfillmentSummary(order) {
   const fulfillments = (order.fulfillments || []).filter((f) => f.status !== 'cancelled');
   const fulfilledQtyMap = {};
   for (const ful of fulfillments) {
      for (const line of ful.items || []) {
         const k = itemKey(line);
         fulfilledQtyMap[k] = (fulfilledQtyMap[k] || 0) + Number(line.qty || 0);
      }
   }

   let totalOrdered = 0;
   let totalFulfilled = 0;
   for (const item of order.orderItems || []) {
      const k = itemKey(item);
      const qty = Number(item.qty || 0);
      totalOrdered += qty;
      totalFulfilled += Math.min(qty, fulfilledQtyMap[k] || 0);
   }

   if (order.financialStatus === 'refunded' && order.status === 'returned' && fulfillments.length === 0) {
      order.fulfillmentStatus = 'restocked';
   } else if (totalFulfilled <= 0) {
      order.fulfillmentStatus = 'unfulfilled';
   } else if (totalFulfilled < totalOrdered) {
      order.fulfillmentStatus = 'partial';
   } else {
      order.fulfillmentStatus = 'fulfilled';
   }
   return order.fulfillmentStatus;
}

function deductDevStock(orderItems = []) {
   for (const item of orderItems) {
      if (!item.product) continue;
      const prod = products.find((p) => p._id === item.product);
      if (!prod) continue;
      const qty = Number(item.qty || 1);
      if (Array.isArray(prod.variants) && prod.variants.length > 0 && item.size) {
         const vIdx = prod.variants.findIndex((v) => v.size === item.size);
         if (vIdx !== -1) {
            prod.variants[vIdx].stock = Math.max(0, Number(prod.variants[vIdx].stock || 0) - qty);
         }
         prod.stock = prod.variants.reduce((s, v) => s + Number(v.stock || 0), 0);
      } else {
         prod.stock = Math.max(0, Number(prod.stock || 0) - qty);
      }
   }
}

function restockDevItems(orderItems = []) {
   for (const item of orderItems) {
      if (!item.product) continue;
      const prod = products.find((p) => p._id === item.product);
      if (!prod) continue;
      const qty = Number(item.qty || 1);
      if (Array.isArray(prod.variants) && prod.variants.length > 0 && item.size) {
         const vIdx = prod.variants.findIndex((v) => v.size === item.size);
         if (vIdx !== -1) {
            prod.variants[vIdx].stock = Number(prod.variants[vIdx].stock || 0) + qty;
         }
         prod.stock = prod.variants.reduce((s, v) => s + Number(v.stock || 0), 0);
      } else {
         prod.stock = Number(prod.stock || 0) + qty;
      }
   }
}

function createOrder(payload, user = null) {
   const num = 1006 + devOrders.length;
   const isPaid = Boolean(payload.isPaid);
   const created = {
      _id: `6751a000000000000000${num}`,
      orderNumber: `#LS-${num}`,
      user: user?._id || user?.id || null,
      email: (user?.email || payload.email || 'guest@latestsmartclothing.com').trim().toLowerCase(),
      orderItems: (payload.orderItems || []).map((i) => ({ ...i })),
      shippingAddress: payload.shippingAddress || {},
      paymentMethod: payload.paymentMethod || 'COD',
      itemsPrice: Number(payload.itemsPrice || 0),
      shippingPrice: Number(payload.shippingPrice || 0),
      discountCode: payload.discountCode || '',
      discountAmount: Number(payload.discountAmount || 0),
      totalPrice: Number(payload.totalPrice || 0),
      isPaid,
      paidAt: isPaid ? new Date().toISOString() : undefined,
      isDelivered: false,
      status: payload.paymentMethod === 'COD' || payload.paymentMethod === 'Cash on Delivery' ? 'pending' : (isPaid ? 'paid' : 'draft'),
      financialStatus: isPaid ? 'paid' : 'pending',
      fulfillmentStatus: 'unfulfilled',
      fulfillments: [],
      carrier: '',
      parcelWeight: devStoreSettings.fadarDefaultWeight || 1,
      fadar_order_id: '',
      fadar_tracking_number: '',
      fadarMode: '',
      channel: 'Online Store',
      trackingNumber: '',
      isArchived: false,
      tags: payload.paymentMethod === 'COD' ? ['COD'] : [],
      staffNote: '',
      timeline: [
         {
            message: `Order #LS-${num} placed via Online Store (${payload.paymentMethod || 'COD'})`,
            author: 'System',
            type: 'created',
            createdAt: new Date().toISOString()
         }
      ],
      createdAt: new Date().toISOString()
   };
   if (payload.paymentMethod === 'COD' || payload.paymentMethod === 'Cash on Delivery') {
      deductDevStock(created.orderItems);
   }
   devOrders.unshift(created);
   return created;
}

function getOrdersByUser(userId, email = '') {
   const normEmail = String(email || '').trim().toLowerCase();
   return devOrders
      .filter((o) => o.user === userId || (normEmail && (o.email || '').toLowerCase() === normEmail))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

function getGuestOrders(email) {
   const normEmail = String(email || '').trim().toLowerCase();
   return devOrders
      .filter((o) => (o.email || '').toLowerCase() === normEmail && !o.user)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

function createAdminOrder(payload) {
   const num = 1006 + devOrders.length;
   const order = {
      _id: `6751a000000000000000${num}`,
      orderNumber: `#LS-${num}`,
      email: (payload.email || 'guest@latestsmartclothing.com').trim().toLowerCase(),
      orderItems: (payload.orderItems || []).map((it) => ({ ...it })),
      shippingAddress: payload.shippingAddress || { firstName: 'Walk-in', lastName: 'Client', address: 'Showroom Counter', city: 'Anuradhapura', phone: '0764800541' },
      paymentMethod: payload.paymentMethod || 'COD',
      itemsPrice: Number(payload.itemsPrice || 0),
      shippingPrice: Number(payload.shippingPrice || 0),
      discountCode: payload.discountCode || '',
      discountAmount: Number(payload.discountAmount || 0),
      totalPrice: Number(payload.totalPrice || 0),
      isPaid: Boolean(payload.isPaid),
      paidAt: payload.isPaid ? new Date().toISOString() : undefined,
      isDelivered: false,
      status: payload.isDraft ? 'draft' : (payload.isPaid ? 'paid' : 'pending'),
      financialStatus: payload.isPaid ? 'paid' : 'pending',
      fulfillmentStatus: 'unfulfilled',
      fulfillments: [],
      carrier: '',
      parcelWeight: Number(payload.parcelWeight || devStoreSettings.fadarDefaultWeight || 1),
      fadar_order_id: '',
      fadar_tracking_number: '',
      fadarMode: '',
      isArchived: false,
      tags: Array.isArray(payload.tags) ? payload.tags : [],
      channel: payload.channel || (payload.isDraft ? 'Draft Order' : 'Admin POS'),
      trackingNumber: '',
      staffNote: payload.staffNote || '',
      timeline: [
         {
            message: `${payload.isDraft ? 'Draft order' : 'Order'} #LS-${num} created by staff`,
            author: 'Admin',
            type: 'created',
            createdAt: new Date().toISOString()
         }
      ],
      createdAt: new Date().toISOString()
   };
   if (!payload.isDraft) {
      deductDevStock(order.orderItems);
   }
   devOrders.unshift(order);
   return order;
}

function findDevOrder(id) {
   return devOrders.find((o) => o._id === id) || null;
}

function updateOrderStatus(id, status) {
   const order = findDevOrder(id);
   if (!order) return null;
   order.status = status;
   if (status === 'paid') {
      order.isPaid = true;
      order.financialStatus = 'paid';
      order.paidAt = order.paidAt || new Date().toISOString();
   }
   if (status === 'delivered' || status === 'completed') {
      order.isDelivered = true;
      order.fulfillmentStatus = 'fulfilled';
      order.deliveredAt = new Date().toISOString();
   }
   order.timeline.unshift({
      message: `Order status changed to ${status}`,
      author: 'Admin',
      type: 'status',
      createdAt: new Date().toISOString()
   });
   return order;
}

function batchUpdateOrderStatus(orderIds = [], status) {
   let modifiedCount = 0;
   orderIds.forEach((id) => {
      if (updateOrderStatus(id, status)) modifiedCount++;
   });
   return { modifiedCount };
}

function bulkSpreadsheetUpdate(rows = []) {
   const updated = [];
   for (const row of rows) {
      const idx = products.findIndex((p) => p._id === row._id);
      if (idx === -1) continue;
      if (row.price !== undefined) products[idx].price = Number(row.price);
      if (row.compareAtPrice !== undefined) products[idx].compareAtPrice = Number(row.compareAtPrice);
      if (row.cost !== undefined) products[idx].cost = Number(row.cost);
      if (row.stock !== undefined) products[idx].stock = Math.max(0, Number(row.stock));
      if (row.status) products[idx].status = row.status;
      if (row.sku !== undefined) products[idx].sku = row.sku;
      if (row.vendor !== undefined) products[idx].vendor = row.vendor;
      updated.push(products[idx]);
   }
   return updated;
}

function importProducts(items = []) {
   return items.map((item) => createProduct({
      name: item.name || item.Title || 'Imported Piece',
      description: item.description || item.Description || 'Latest Smart apparel release',
      price: Number(item.price || item.Price || 4500),
      compareAtPrice: Number(item.compareAtPrice || 0),
      cost: Number(item.cost || item.Cost || 2200),
      sku: item.sku || item.SKU || '',
      barcode: item.barcode || item.Barcode || '',
      vendor: item.vendor || item.Vendor || 'Latest Smart',
      productType: item.productType || item.Type || 'Apparel',
      status: ['active', 'draft', 'archived'].includes(item.status) ? item.status : 'draft',
      stock: Math.max(0, Number(item.stock || 10)),
      images: item.image ? [item.image] : ['/images/products/tee-black.jpg']
   }));
}

function markOrderPaid(id, method = null) {
   const order = findDevOrder(id);
   if (!order) return null;
   if (method) order.paymentMethod = method;
   order.isPaid = true;
   order.financialStatus = 'paid';
   order.paidAt = new Date().toISOString();
   const wasDraft = order.status === 'draft';
   if (order.status === 'draft' || order.status === 'pending') {
      order.status = 'paid';
   }
   if (wasDraft) deductDevStock(order.orderItems);
   order.timeline.unshift({
      message: `Payment of LKR ${Number(order.totalPrice).toLocaleString()} captured (${order.paymentMethod})`,
      author: 'Admin',
      type: 'payment',
      createdAt: new Date().toISOString()
   });
   return order;
}

function fulfillOrder(id, options = {}) {
   const order = findDevOrder(id);
   if (!order) return null;
   const {
      trackingNumber = '',
      trackingUrl = '',
      carrier = 'Fadar Express',
      parcelWeight = 1,
      fadarOrderId = '',
      fadarMode = '',
      codAmount = 0,
      exchange = false,
      notifyCustomer = true,
      items = null,
      status = 'fulfilled'
   } = options;

   order.fulfillments = order.fulfillments || [];
   const alreadyMap = {};
   for (const f of order.fulfillments) {
      if (f.status === 'cancelled') continue;
      for (const l of f.items || []) {
         const k = itemKey(l);
         alreadyMap[k] = (alreadyMap[k] || 0) + Number(l.qty || 0);
      }
   }

   let fulItems = [];
   if (Array.isArray(items) && items.length > 0) {
      fulItems = items.filter((l) => Number(l.qty || 0) > 0).map((l) => ({ ...l, qty: Number(l.qty) }));
   } else {
      fulItems = (order.orderItems || [])
         .map((it) => {
            const rem = Math.max(0, Number(it.qty || 1) - (alreadyMap[itemKey(it)] || 0));
            return rem > 0 ? { ...it, qty: rem } : null;
         })
         .filter(Boolean);
   }

   const finalTracking = trackingNumber || order.trackingNumber || `FD-${Math.floor(100000 + Math.random() * 900000)}`;
   const fulIndex = order.fulfillments.length + 1;
   const resolvedUrl = trackingUrl || (carrier === 'Fadar Express' ? `https://www.fdedomestic.com/track?id=${finalTracking}` : '');

   const fulfillment = {
      _id: `ful-${Date.now().toString(36)}-${fulIndex}`,
      fulfillmentNumber: `${order.orderNumber || `#LS-${order._id.slice(-4).toUpperCase()}`}-F${fulIndex}`,
      carrier,
      trackingNumber: finalTracking,
      trackingUrl: resolvedUrl,
      fadarOrderId: fadarOrderId || '',
      fadarMode: fadarMode || '',
      parcelWeight: Number(parcelWeight || 1),
      codAmount: Number(codAmount || 0),
      exchange: Boolean(exchange),
      status,
      notifyCustomer: Boolean(notifyCustomer),
      items: fulItems.length ? fulItems : (order.orderItems || []).map((it) => ({ ...it })),
      createdAt: new Date().toISOString()
   };

   order.fulfillments.push(fulfillment);
   order.carrier = carrier;
   order.trackingNumber = finalTracking;
   order.parcelWeight = Number(parcelWeight || order.parcelWeight || 1);
   if (fadarOrderId) order.fadar_order_id = fadarOrderId;
   if (carrier === 'Fadar Express') {
      order.fadar_tracking_number = finalTracking;
      order.fadarMode = fadarMode || order.fadarMode || 'sandbox';
      order.fadarExchange = Boolean(exchange);
   }

   syncFulfillmentSummary(order);
   if (['draft', 'pending', 'paid', 'processing', 'packaged'].includes(order.status)) {
      order.status = carrier === 'Showroom Pickup' ? 'packaged' : 'out for delivery';
   }

   order.timeline.unshift({
      message: `${fadarOrderId ? `Fadar Express parcel ${finalTracking} booked & ` : ''}Fulfilled ${fulItems.reduce((s, i) => s + Number(i.qty || 0), 0)} item(s) via ${carrier} (${finalTracking})${fadarMode === 'sandbox' ? ' [Sandbox]' : ''}`,
      author: 'Admin',
      type: 'fulfillment',
      createdAt: new Date().toISOString()
   });
   return order;
}

function cancelFulfillment(id, fulfillmentId) {
   const order = findDevOrder(id);
   if (!order) return null;
   const ful = (order.fulfillments || []).find((f) => f._id === fulfillmentId);
   if (!ful) return null;
   ful.status = 'cancelled';
   syncFulfillmentSummary(order);
   if (order.fulfillmentStatus === 'unfulfilled' && order.status === 'out for delivery') {
      order.status = order.isPaid ? 'paid' : 'processing';
   }
   order.timeline.unshift({
      message: `Fulfillment ${ful.fulfillmentNumber || ''} cancelled`,
      author: 'Admin',
      type: 'fulfillment',
      createdAt: new Date().toISOString()
   });
   return order;
}

function updateFulfillmentTracking(id, fulfillmentId, { trackingNumber = '', trackingUrl = '', carrier = '' } = {}) {
   const order = findDevOrder(id);
   if (!order) return null;
   const ful = (order.fulfillments || []).find((f) => f._id === fulfillmentId);
   if (!ful) return null;
   if (trackingNumber) {
      ful.trackingNumber = trackingNumber;
      order.trackingNumber = trackingNumber;
   }
   if (trackingUrl !== undefined) ful.trackingUrl = trackingUrl;
   if (carrier) {
      ful.carrier = carrier;
      order.carrier = carrier;
   }
   order.timeline.unshift({
      message: `Updated tracking on ${ful.fulfillmentNumber} to ${ful.trackingNumber} (${ful.carrier})`,
      author: 'Admin',
      type: 'fulfillment',
      createdAt: new Date().toISOString()
   });
   return order;
}

function refundOrder(id, { amount, reason = 'Customer request', restock = true } = {}) {
   const order = findDevOrder(id);
   if (!order) return null;
   const priorRefund = Number(order.refundedAmount || 0);
   const nextRefund = Math.min(order.totalPrice, priorRefund + Number(amount || order.totalPrice - priorRefund));
   order.refundedAmount = nextRefund;
   order.financialStatus = nextRefund >= order.totalPrice ? 'refunded' : 'partially_refunded';
   order.isPaid = nextRefund < order.totalPrice;
   if (restock) {
      restockDevItems(order.orderItems);
      if (nextRefund >= order.totalPrice) order.fulfillmentStatus = 'restocked';
   }
   if (nextRefund >= order.totalPrice) order.status = 'returned';
   order.timeline.unshift({
      message: `Refunded LKR ${Number(amount || nextRefund).toLocaleString()} — ${reason}${restock ? ' (Items restocked)' : ''}`,
      author: 'Admin',
      type: 'refund',
      createdAt: new Date().toISOString()
   });
   return order;
}

function addOrderNote(id, message, updateStaffNote = true, meta = {}) {
   const order = findDevOrder(id);
   if (!order) return null;
   if (updateStaffNote) order.staffNote = message;
   const visibility = meta.visibility || 'internal';
   order.timeline.unshift({
      _id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      message,
      author: meta.author || 'Admin',
      type: visibility === 'customer' ? 'customer_note' : 'note',
      visibility,
      attachmentUrl: meta.attachmentUrl || '',
      createdAt: new Date().toISOString()
   });
   return order;
}

function editOrderTimelineNote(id, noteId, message) {
   const order = findDevOrder(id);
   if (!order) return null;
   const note = (order.timeline || []).find((n) => String(n._id) === String(noteId));
   if (!note) return null;
   note.message = message;
   note.editedAt = new Date().toISOString();
   return order;
}

function deleteOrderTimelineNote(id, noteId) {
   const order = findDevOrder(id);
   if (!order) return null;
   const before = (order.timeline || []).length;
   order.timeline = (order.timeline || []).filter((n) => String(n._id) !== String(noteId));
   if (order.timeline.length === before) return null;
   return order;
}

function assignOrderStaff(id, { assignedStaff, packerName } = {}) {
   const order = findDevOrder(id);
   if (!order) return null;
   if (assignedStaff !== undefined) order.assignedStaff = assignedStaff;
   if (packerName !== undefined) order.packerName = packerName;
   order.timeline.unshift({
      _id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      message: `Assigned ${assignedStaff || packerName || 'staff'} to order`,
      author: 'Admin',
      type: 'status',
      createdAt: new Date().toISOString()
   });
   return order;
}

function editOrderItems(id, { orderItems = [], shippingPrice, discountAmount } = {}) {
   const order = findDevOrder(id);
   if (!order) return null;
   order.orderItems = orderItems.map((it) => ({
      name: it.name,
      qty: Math.max(1, Number(it.qty || 1)),
      price: Number(it.price || 0),
      image: it.image || '',
      size: it.size || 'One Size',
      color: it.color || 'Default',
      product: it.product || ''
   }));
   order.itemsPrice = order.orderItems.reduce((s, it) => s + Number(it.price) * Number(it.qty), 0);
   if (shippingPrice !== undefined) order.shippingPrice = Number(shippingPrice || 0);
   if (discountAmount !== undefined) order.discountAmount = Number(discountAmount || 0);
   order.totalPrice = Math.max(0, order.itemsPrice + Number(order.shippingPrice || 0) - Number(order.discountAmount || 0));
   order.timeline.unshift({
      _id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      message: `Order line items edited (New total LKR ${order.totalPrice.toLocaleString()})`,
      author: 'Admin',
      type: 'status',
      createdAt: new Date().toISOString()
   });
   return order;
}

function updateOrderStaffNote(id, staffNote = '') {
   const order = findDevOrder(id);
   if (!order) return null;
   order.staffNote = staffNote;
   order.timeline.unshift({
      message: staffNote ? `Note updated: "${staffNote}"` : 'Order note cleared',
      author: 'Admin',
      type: 'note',
      createdAt: new Date().toISOString()
   });
   return order;
}

function updateOrderTracking(id, trackingNumber) {
   const order = findDevOrder(id);
   if (!order) return null;
   order.trackingNumber = trackingNumber;
   order.timeline.unshift({
      message: `Tracking number updated to ${trackingNumber}`,
      author: 'Admin',
      type: 'fulfillment',
      createdAt: new Date().toISOString()
   });
   return order;
}

function updateOrderAddress(id, addressPayload) {
   const order = findDevOrder(id);
   if (!order) return null;
   order.shippingAddress = { ...order.shippingAddress, ...addressPayload };
   order.timeline.unshift({
      message: `Shipping address updated (${order.shippingAddress.city})`,
      author: 'Admin',
      type: 'address',
      createdAt: new Date().toISOString()
   });
   return order;
}

function archiveOrder(id, archived = true) {
   const order = findDevOrder(id);
   if (!order) return null;
   order.isArchived = Boolean(archived);
   order.timeline.unshift({
      message: order.isArchived ? 'Order archived' : 'Order unarchived',
      author: 'Admin',
      type: 'status',
      createdAt: new Date().toISOString()
   });
   return order;
}

function updateOrderTags(id, tags = []) {
   const order = findDevOrder(id);
   if (!order) return null;
   order.tags = Array.isArray(tags) ? tags.map((t) => String(t).trim()).filter(Boolean) : [];
   order.timeline.unshift({
      message: `Tags updated: ${order.tags.join(', ') || 'None'}`,
      author: 'Admin',
      type: 'tag',
      createdAt: new Date().toISOString()
   });
   return order;
}

function duplicateOrder(id) {
   const src = findDevOrder(id);
   if (!src) return null;
   return createAdminOrder({
      email: src.email,
      orderItems: src.orderItems,
      shippingAddress: { ...src.shippingAddress },
      paymentMethod: src.paymentMethod,
      itemsPrice: src.itemsPrice,
      shippingPrice: src.shippingPrice,
      discountCode: src.discountCode,
      discountAmount: src.discountAmount,
      totalPrice: src.totalPrice,
      isPaid: false,
      isDraft: true,
      tags: [...(src.tags || [])],
      staffNote: src.staffNote ? `Duplicated from ${src.orderNumber} — ${src.staffNote}` : `Duplicated from ${src.orderNumber}`,
      channel: 'Draft Order'
   });
}

function sendOrderInvoice(id) {
   const order = findDevOrder(id);
   if (!order) return null;
   order.invoiceSentAt = new Date().toISOString();
   order.timeline.unshift({
      message: `Invoice (${order.orderNumber}) dispatched to ${order.email}`,
      author: 'Admin',
      type: 'invoice',
      createdAt: new Date().toISOString()
   });
   return order;
}

function voidOrder(id, { restock = true } = {}) {
   const order = findDevOrder(id);
   if (!order) return null;
   order.status = 'cancelled';
   order.financialStatus = 'voided';
   order.isPaid = false;
   if (restock) {
      restockDevItems(order.orderItems);
      order.fulfillmentStatus = 'restocked';
   }
   order.timeline.unshift({
      message: `Order cancelled & payment voided${restock ? ' (Items restocked)' : ''}`,
      author: 'Admin',
      type: 'status',
      createdAt: new Date().toISOString()
   });
   return order;
}

function getDiscounts() {
   return [...discounts].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

function createDiscount(payload) {
   const code = String(payload.code || '').trim().toUpperCase();
   const created = {
      _id: `dev-disc-${Date.now().toString(36)}`,
      code,
      title: payload.title || code,
      type: payload.type || 'percentage',
      value: Number(payload.value || 0),
      minOrderAmount: Number(payload.minOrderAmount || 0),
      usageLimit: Number(payload.usageLimit || 0),
      usageCount: 0,
      appliesTo: payload.appliesTo || 'All products',
      status: payload.status || 'active',
      startsAt: payload.startsAt || new Date().toISOString(),
      endsAt: payload.endsAt || null,
      createdAt: new Date().toISOString()
   };
   discounts.unshift(created);
   return created;
}

function updateDiscount(id, payload) {
   const idx = discounts.findIndex((d) => d._id === id);
   if (idx === -1) return null;
   discounts[idx] = { ...discounts[idx], ...payload };
   return discounts[idx];
}

function deleteDiscount(id) {
   const idx = discounts.findIndex((d) => d._id === id);
   if (idx === -1) return false;
   discounts.splice(idx, 1);
   return true;
}

function validateDiscount(code, subtotal = 0) {
   const normalized = String(code || '').trim().toUpperCase();
   const found = discounts.find((d) => d.code === normalized && d.status === 'active');
   if (!found) return { valid: false, message: 'Invalid or inactive discount code' };
   if (found.usageLimit > 0 && found.usageCount >= found.usageLimit) {
      return { valid: false, message: 'Discount usage limit reached' };
   }
   if (subtotal < found.minOrderAmount) {
      return { valid: false, message: `Minimum order LKR ${found.minOrderAmount.toLocaleString()} required` };
   }
   let discountAmount = 0;
   if (found.type === 'percentage') {
      discountAmount = Math.round((subtotal * found.value) / 100);
   } else if (found.type === 'fixed_amount') {
      discountAmount = Math.min(subtotal, found.value);
   }
   return { valid: true, discount: found, discountAmount };
}

function createCustomer(payload = {}) {
   const normalized = String(payload.email || '').trim().toLowerCase();
   const created = {
      _id: `dev-cust-${Date.now().toString(36)}`,
      name: payload.name || `${payload.firstName || ''} ${payload.lastName || ''}`.trim() || 'New Customer',
      email: normalized || `customer-${Date.now().toString(36)}@latestsmartclothing.com`,
      phone: payload.phone || '',
      city: payload.city || 'Colombo',
      role: 'user',
      tags: Array.isArray(payload.tags) ? payload.tags : [],
      marketingConsent: Boolean(payload.marketingConsent),
      notes: payload.note ? [{ _id: `cn-${Date.now()}`, message: payload.note, author: 'Admin', createdAt: new Date().toISOString() }] : [],
      addresses: payload.address
         ? [{ _id: `addr-${Date.now()}`, label: 'Primary', address: payload.address, city: payload.city || 'Colombo', phone: payload.phone || '', isDefault: true }]
         : [],
      createdAt: new Date().toISOString()
   };
   devCustomers.unshift(created);
   return created;
}

function updateCustomer(id, payload = {}) {
   const idx = devCustomers.findIndex((u) => u._id === id);
   if (idx === -1) return null;
   devCustomers[idx] = { ...devCustomers[idx], ...payload, updatedAt: new Date().toISOString() };
   return devCustomers[idx];
}

function getCustomers() {
   return devCustomers.map((u) => {
      const userOrders = devOrders.filter((o) => o.email.toLowerCase() === (u.email || '').toLowerCase() && o.status !== 'draft');
      const totalSpent = userOrders.reduce((s, o) => s + Number(o.totalPrice || 0), 0);
      const ordersCount = userOrders.length;
      const aov = ordersCount > 0 ? Math.round(totalSpent / ordersCount) : 0;
      const lastPurchaseAt = userOrders[0]?.createdAt || null;
      return {
         ...u,
         phone: u.phone || userOrders[0]?.shippingAddress?.phone || '',
         tags: u.tags || [],
         notes: u.notes || [],
         addresses: u.addresses || [],
         ordersCount,
         totalSpent,
         averageOrderValue: aov,
         lastPurchaseAt,
         orders: userOrders
      };
   });
}

function deleteCustomer(id) {
   const idx = devCustomers.findIndex((u) => u._id === id);
   if (idx === -1) return false;
   devCustomers.splice(idx, 1);
   return true;
}

function getSettings() {
   return devStoreSettings;
}

function updateSettings(payload) {
   devStoreSettings = { ...devStoreSettings, ...payload };
   return devStoreSettings;
}

function getDashboardStats(range = 'all') {
   const validOrders = devOrders.filter((o) => o.status !== 'draft' && o.status !== 'cancelled' && o.status !== 'returned');
   const paidOrders = validOrders.filter((o) => o.isPaid);
   const grossRevenue = paidOrders.reduce((acc, o) => acc + Number(o.totalPrice || 0), 0);
   const totalOrders = validOrders.length;
   const averageOrderValue = paidOrders.length > 0 ? Math.round(grossRevenue / paidOrders.length) : 0;
   const inventoryOutflow = validOrders.reduce((acc, o) => acc + o.orderItems.reduce((s, i) => s + i.qty, 0), 0);
   const fulfillmentNeededCount = validOrders.filter((o) => o.fulfillmentStatus !== 'fulfilled').length;
   const draftOrdersCount = devOrders.filter((o) => o.status === 'draft').length;
   const lowStockProducts = products.filter((p) => Number(p.stock || 0) <= 15).slice(0, 6);

   const salesOverTime = [
      { label: 'Mon', revenue: 14200, orders: 2 },
      { label: 'Tue', revenue: 19800, orders: 3 },
      { label: 'Wed', revenue: 12400, orders: 2 },
      { label: 'Thu', revenue: 28900, orders: 4 },
      { label: 'Fri', revenue: 24500, orders: 3 },
      { label: 'Sat', revenue: 36400, orders: 5 },
      { label: 'Sun', revenue: Math.max(21600, Math.round(grossRevenue * 0.45)), orders: Math.max(3, paidOrders.length) }
   ];

   const topProducts = products.slice(0, 5).map((p, idx) => ({
      _id: p._id,
      name: p.name,
      image: p.images?.[0],
      unitsSold: Math.max(4, 18 - idx * 3),
      revenue: (p.salePrice > 0 ? p.salePrice : p.price) * Math.max(4, 18 - idx * 3),
      stock: p.stock
   }));

   return {
      range,
      grossRevenue,
      netSales: Math.round(grossRevenue * 0.94),
      inventoryOutflow,
      clientRegistry: devCustomers.length,
      archiveMomentum: totalOrders,
      averageOrderValue,
      visitorCount: 1248,
      conversionRate: 3.4,
      fulfillmentNeededCount,
      draftOrdersCount,
      lowStockCount: lowStockProducts.length,
      lowStockProducts,
      salesOverTime,
      topProducts,
      channelBreakdown: [
         { channel: 'Online Store', amount: Math.round(grossRevenue * 0.72), percent: 72 },
         { channel: 'Physical Showroom', amount: Math.round(grossRevenue * 0.28), percent: 28 }
      ],
      recentOrders: getOrders().slice(0, 6)
   };
}

const devNewsletter = [];
const devContactMessages = [
   {
      _id: 'dev-msg-1',
      user: { _id: 'dev-cust-1', name: 'Kaveesha Perera', email: 'kaveesha@example.com' },
      subject: 'Showroom Fitting Request',
      message: 'Hi Latest Smart team, do you have the LA Varsity Jacket in size M at Anuradhapura flagship today?',
      status: 'replied',
      adminReply: 'Yes! All sizes S through XL are on the ground floor rack near the entrance.',
      createdAt: daysAgo(2)
   }
];

function subscribeNewsletter(email) {
   const normalized = String(email || '').trim().toLowerCase();
   const existing = devNewsletter.find((s) => s.email === normalized);
   if (existing) {
      if (existing.isActive) return { alreadyActive: true, subscriber: existing };
      existing.isActive = true;
      existing.subscribedAt = new Date().toISOString();
      return { reactivated: true, subscriber: existing };
   }
   const created = {
      _id: `dev-sub-${Date.now()}`,
      email: normalized,
      isActive: true,
      subscribedAt: new Date().toISOString()
   };
   devNewsletter.unshift(created);
   return { subscriber: created };
}

function unsubscribeNewsletter(email) {
   const normalized = String(email || '').trim().toLowerCase();
   const existing = devNewsletter.find((s) => s.email === normalized);
   if (!existing) return false;
   existing.isActive = false;
   return true;
}

function getSubscribers() {
   return devNewsletter.filter((s) => s.isActive);
}

function addContactMessage(userId, subject, message) {
   const created = {
      _id: `dev-msg-${Date.now()}`,
      user: { _id: userId || 'dev-guest', name: 'Showroom Visitor', email: 'guest@latestsmartclothing.com' },
      subject,
      message,
      status: 'pending',
      createdAt: new Date().toISOString()
   };
   devContactMessages.unshift(created);
   return created;
}

function getContactMessages(userId = null) {
   if (userId) return devContactMessages.filter((m) => m.user?._id === userId);
   return [...devContactMessages];
}

function replyContactMessage(id, replyText) {
   const msg = devContactMessages.find((m) => m._id === id);
   if (!msg) return null;
   msg.adminReply = replyText;
   msg.status = 'replied';
   msg.repliedAt = new Date().toISOString();
   return msg;
}

function updateContactStatus(id, status) {
   const msg = devContactMessages.find((m) => m._id === id);
   if (!msg) return null;
   msg.status = status;
   return msg;
}

function deleteContactMessage(id) {
   const idx = devContactMessages.findIndex((m) => m._id === id);
   if (idx === -1) return false;
   devContactMessages.splice(idx, 1);
   return true;
}

function addProductReview(productId, reviewPayload) {
   const prod = getProduct(productId);
   if (!prod) return null;
   const review = {
      _id: `dev-rev-${Date.now()}`,
      name: reviewPayload.name || 'Customer',
      email: reviewPayload.email || '',
      rating: Number(reviewPayload.rating || 5),
      comment: reviewPayload.comment || '',
      images: Array.isArray(reviewPayload.images) ? reviewPayload.images : [],
      isVerified: Boolean(reviewPayload.isVerified),
      createdAt: new Date().toISOString()
   };
   prod.reviews = Array.isArray(prod.reviews) ? [...prod.reviews, review] : [review];
   prod.numReviews = prod.reviews.length;
   prod.rating = Number(
      (prod.reviews.reduce((sum, r) => sum + Number(r.rating || 5), 0) / prod.reviews.length).toFixed(2)
   );
   return review;
}

function deleteProductReview(productId, reviewId) {
   const prod = getProduct(productId);
   if (!prod || !Array.isArray(prod.reviews)) return null;
   const idx = prod.reviews.findIndex((r) => String(r._id) === String(reviewId));
   if (idx === -1) return false;
   prod.reviews.splice(idx, 1);
   prod.numReviews = prod.reviews.length;
   prod.rating = prod.numReviews > 0
      ? Number((prod.reviews.reduce((sum, r) => sum + Number(r.rating || 5), 0) / prod.numReviews).toFixed(2))
      : 0;
   return prod.reviews;
}

const devAuthUsers = [
   {
      _id: 'dev-admin-1',
      name: 'Latest Smart Admin',
      email: 'admin@latestsmartclothing.com',
      password: 'password123',
      role: 'owner',
      status: 'active',
      phone: '0764800541',
      twoFactorEnabled: false,
      lastLoginAt: new Date().toISOString(),
      loginHistory: [{ ip: '127.0.0.1', userAgent: 'Admin Workstation', loggedInAt: new Date().toISOString() }],
      shippingAddress: {
         address: 'New Bus Stand, Near BOC Bank',
         city: 'Anuradhapura',
         postalCode: '50000',
         phone: '0764800541'
      }
   },
   {
      _id: 'dev-staff-2',
      name: 'Dilshan Fernando',
      email: 'packer@latestsmartclothing.com',
      password: 'password123',
      role: 'packing_staff',
      status: 'active',
      phone: '0772233110',
      twoFactorEnabled: false,
      lastLoginAt: daysAgo(1),
      loginHistory: [],
      shippingAddress: { address: 'Anuradhapura Dispatch', city: 'Anuradhapura', postalCode: '50000', phone: '0772233110' }
   },
   {
      _id: 'dev-staff-3',
      name: 'Nimali Jayawardena',
      email: 'finance@latestsmartclothing.com',
      password: 'password123',
      role: 'accountant',
      status: 'active',
      phone: '0719988221',
      twoFactorEnabled: false,
      lastLoginAt: daysAgo(2),
      loginHistory: [],
      shippingAddress: { address: 'Colombo Finance Desk', city: 'Colombo', postalCode: '00300', phone: '0719988221' }
   }
];

function getStaffMembers() {
   return devAuthUsers
      .filter((u) => u.role !== 'user')
      .map(({ password: _p, ...safe }) => safe);
}

function createStaffMember(payload = {}) {
   const normalized = String(payload.email || '').trim().toLowerCase();
   if (!normalized || devAuthUsers.some((u) => u.email.toLowerCase() === normalized)) {
      return { error: 'A staff account with that email already exists' };
   }
   const created = {
      _id: `dev-staff-${Date.now().toString(36)}`,
      name: payload.name || 'Staff Member',
      email: normalized,
      password: payload.password || 'password123',
      role: payload.role || 'order_manager',
      status: payload.status || 'active',
      phone: payload.phone || '',
      customPermissions: payload.customPermissions || {},
      twoFactorEnabled: false,
      loginHistory: [],
      createdAt: new Date().toISOString()
   };
   devAuthUsers.push(created);
   const { password: _p, ...safe } = created;
   return { staff: safe };
}

function updateStaffMember(id, patch = {}) {
   const idx = devAuthUsers.findIndex((u) => u._id === id);
   if (idx === -1) return null;
   devAuthUsers[idx] = { ...devAuthUsers[idx], ...patch };
   const { password: _p, ...safe } = devAuthUsers[idx];
   return safe;
}

function deleteStaffMember(id) {
   if (id === 'dev-admin-1') return false;
   const idx = devAuthUsers.findIndex((u) => u._id === id);
   if (idx === -1) return false;
   devAuthUsers.splice(idx, 1);
   return true;
}

function deleteOrder(id) {
   const idx = devOrders.findIndex((o) => o._id === id);
   if (idx === -1) return false;
   devOrders.splice(idx, 1);
   return true;
}

function updateOrderPacking(id, { packingStatus, packerName, assignedStaff } = {}) {
   const order = findDevOrder(id);
   if (!order) return null;
   if (packingStatus) {
      order.packingStatus = packingStatus;
      if (packingStatus === 'packing' && !order.packingStartedAt) order.packingStartedAt = new Date().toISOString();
      if (packingStatus === 'packed') order.packedAt = new Date().toISOString();
   }
   if (packerName !== undefined) order.packerName = packerName;
   if (assignedStaff !== undefined) order.assignedStaff = assignedStaff;
   order.timeline.unshift({
      message: `Packing updated: ${order.packingStatus || 'pending'}${order.packerName ? ` (Packer: ${order.packerName})` : ''}`,
      author: packerName || 'Admin',
      type: 'fulfillment',
      createdAt: new Date().toISOString()
   });
   return order;
}

function authenticateDevUser(email, password) {
   const normalized = String(email || '').trim().toLowerCase();
   const found = devAuthUsers.find((u) => u.email.toLowerCase() === normalized);
   if (found && found.password === password) return found;
   return null;
}

function registerDevUser({ name, email, password }) {
   const normalized = String(email || '').trim().toLowerCase();
   if (!normalized || !password) return { error: 'Email and password are required' };
   if (devAuthUsers.some((u) => u.email.toLowerCase() === normalized)) {
      return { error: 'User already exists' };
   }
   const created = {
      _id: `dev-user-${Date.now()}`,
      name: name || 'Customer',
      email: normalized,
      password,
      role: 'user',
      shippingAddress: { address: '', city: '', postalCode: '', phone: '' }
   };
   devAuthUsers.push(created);
   devCustomers.unshift({
      _id: created._id,
      name: created.name,
      email: created.email,
      city: '',
      createdAt: new Date().toISOString()
   });
   return { user: created };
}

function findDevUserById(id) {
   return devAuthUsers.find((u) => u._id === id) || null;
}

function updateDevUserProfile(id, payload = {}) {
   const user = devAuthUsers.find((u) => u._id === id);
   if (!user) return null;
   if (payload.name) user.name = payload.name;
   if (payload.shippingAddress) {
      user.shippingAddress = { ...user.shippingAddress, ...payload.shippingAddress };
   }
   return user;
}

module.exports = {
   getLaunches,
   saveLaunch,
   deleteLaunch,
   setFeaturedOrder,
   getCategories,
   createCategory,
   updateCategory,
   deleteCategory,
   reorderCategories,
   getProducts,
   getProduct,
   createProduct,
   updateProduct,
   deleteProduct,
   adjustInventory,
   bulkUpdateProducts,
   bulkSpreadsheetUpdate,
   importProducts,
   getOrders,
   createOrder,
   getOrdersByUser,
   getGuestOrders,
   findDevOrder,
   createAdminOrder,
   updateOrderStatus,
   batchUpdateOrderStatus,
   markOrderPaid,
   fulfillOrder,
   cancelFulfillment,
   updateFulfillmentTracking,
   refundOrder,
   addOrderNote,
   editOrderTimelineNote,
   deleteOrderTimelineNote,
   assignOrderStaff,
   editOrderItems,
   updateOrderStaffNote,
   updateOrderTracking,
   updateOrderAddress,
   archiveOrder,
   updateOrderTags,
   duplicateOrder,
   sendOrderInvoice,
   voidOrder,
   getDiscounts,
   createDiscount,
   updateDiscount,
   deleteDiscount,
   validateDiscount,
   getCustomers,
   createCustomer,
   updateCustomer,
   deleteCustomer,
   getStaffMembers,
   createStaffMember,
   updateStaffMember,
   deleteStaffMember,
   deleteOrder,
   updateOrderPacking,
   getSettings,
   updateSettings,
   getDashboardStats,
   subscribeNewsletter,
   unsubscribeNewsletter,
   getSubscribers,
   addContactMessage,
   getContactMessages,
   replyContactMessage,
   updateContactStatus,
   deleteContactMessage,
   addProductReview,
   deleteProductReview,
   authenticateDevUser,
   registerDevUser,
   findDevUserById,
   updateDevUserProfile
};
