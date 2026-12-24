/**
 * The backdrop each piece is photographed against. Tones are muted, and chosen so the garment
 * stands out: pale pieces sit on deep colours, dark pieces on softer mid-tones.
 */
const TONES = {
   wine: ['#74303A', '#43161D', '#220A0E'],
   steel: ['#A9B2B8', '#7B868E', '#4B555D'],
   clay: ['#B7A594', '#8B7867', '#55473B'],
   olive: ['#5E6450', '#373C2E', '#181B13'],
   forest: ['#4A5C53', '#27352F', '#0F1713'],
   espresso: ['#6C5243', '#3E2B21', '#1B110C'],
   petrol: ['#465C61', '#25363A', '#0E1719'],
   plum: ['#5F4553', '#372531', '#180E15'],
   charcoal: ['#5C5855', '#33302E', '#151413']
};

// First match wins, so specific shades come before general ones
const RULES = [
   [/burgundy|maroon|wine|crimson|\bred\b/, 'wine'],
   [/midnight|navy|\bblue\b/, 'steel'],
   [/graphite|charcoal|black|obsidian|noir|slate/, 'clay'],
   [/sage|olive|green|emerald/, 'olive'],
   [/off-white/, 'charcoal'],
   [/ivory|white/, 'plum'],
   [/oakwood|sand|cream/, 'espresso'],
   [/brown|espresso|tan/, 'forest'],
   [/beige|biege|bone|stone/, 'petrol']
];

export function productStage(product) {
   const text = `${product?.name || ''} ${(product?.colors || []).join(' ')}`.toLowerCase();
   const tone = TONES[(RULES.find(([pattern]) => pattern.test(text)) || [null, 'charcoal'])[1]];
   return { '--stage-light': tone[0], '--stage-mid': tone[1], '--stage-deep': tone[2] };
}
