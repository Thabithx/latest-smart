const COLOR_MAP = {
  black: '#111111',
  noir: '#111111',
  obsidian: '#161618',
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
  brown: '#5C4033',
  red: '#E53935',
  crimson: '#C62828',
  blue: '#2563EB',
  navy: '#1B2845',
  green: '#2D5A3D',
  olive: '#4A5238',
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
  if (name.includes('boot') || name.includes('shoe')) return '/images/products/boots-heritage.jpg';
  if (name.includes('bag')) return '/images/products/bag-urban.jpg';
  return '/images/products/hoodie-charcoal.jpg';
}
