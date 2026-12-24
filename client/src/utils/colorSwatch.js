const COLOR_MAP = {
  // More specific shades first: "Midnight Blue" must not match "blue"
  midnight: '#1A2238',
  sage: '#A3A58D',
  oakwood: '#C4B294',
  biege: '#C7B8A1',
  black: '#111111',
  noir: '#111111',
  obsidian: '#121215',
  jet: '#0C0C0E',
  charcoal: '#2F3136',
  graphite: '#3F4248',
  slate: '#535B66',
  gray: '#71717A',
  grey: '#71717A',
  white: '#F4F4F5',
  bone: '#E4DFD5',
  ivory: '#EDEAE2',
  cream: '#E7E0D2',
  sand: '#C9B99F',
  beige: '#C7B8A1',
  stone: '#9E9B93',
  taupe: '#8B7D70',
  brown: '#5C4033',
  espresso: '#3B261D',
  red: '#D71920',
  crimson: '#B8141A',
  burgundy: '#6B1822',
  maroon: '#63141C',
  blue: '#2563EB',
  navy: '#1B2845',
  cobalt: '#1D4ED8',
  green: '#2D5A3D',
  olive: '#4A5238',
  forest: '#1E3F2B',
};

export function getColorHex(name) {
  if (!name) return '#27272A';
  const key = name.trim().toLowerCase();
  if (COLOR_MAP[key]) return COLOR_MAP[key];
  for (const [token, hex] of Object.entries(COLOR_MAP)) {
    if (key.includes(token)) return hex;
  }
  return '#3F3F46';
}

export function getProductFallbackImage(product) {
  const name = (product?.name || '').toLowerCase();
  if (name.includes('tank') || name.includes('flow') || name.includes('sleeveless')) return '/images/products/flow-tank-front.svg';
  if (name.includes('hoodie')) return '/images/products/hoodie-crimson.webp';
  if (name.includes('shirt') && !name.includes('t-shirt') && !name.includes('tee')) return '/images/products/shirt-bone.svg';
  if (name.includes('jacket') || name.includes('bomber') || name.includes('coat')) return '/images/products/jacket-black.svg';
  if (name.includes('polo')) return '/images/products/polo-charcoal.svg';
  if (name.includes('denim') || name.includes('jean') || name.includes('chino') || name.includes('trouser') || name.includes('pant')) return '/images/products/chinos-black.svg';
  if (name.includes('boot') || name.includes('shoe')) return '/images/products/boots-heritage.webp';
  if (name.includes('bag')) return '/images/products/bag-urban.webp';
  return '/images/products/tee-black.webp';
}
