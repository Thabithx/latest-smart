/**
 * Determines whether a product belongs strictly to T-Shirts (including knit/polo tees)
 * or Shirts (casual/formal shirts) for rendering a visual Size Guide schematic.
 * Returns 'tshirt' | 'shirt' | 'pants' | null.
 */
export function getSizeChartDiagramType(product) {
   if (!product) return null;
   const text = [
      product.category?.name,
      product.category?.slug,
      ...(Array.isArray(product.categories)
         ? product.categories.map((c) => `${c?.name || ''} ${c?.slug || ''}`)
         : []),
      product.productType,
      product.name
   ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

   if (/\b(trousers?|chinos?|pants?|denims?|jeans?|joggers?|cargos?)\b/.test(text) && !/\bshorts?\b/.test(text)) {
      return 'pants';
   }
   if (/\b(short|shorts|hoodie|jacket|bomber|windbreaker|tie|cap|sock|belt|perfume)\b/.test(text)) {
      return null;
   }
   if (/\b(t[-\s]?shirt|tee|polo|jersey)\b/.test(text)) {
      return 'tshirt';
   }
   if (/\bshirt|overshirt|oxford|pinstripe\b/.test(text)) {
      return 'shirt';
   }
   return null;
}
