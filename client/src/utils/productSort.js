/**
 * "Featured" order: products the admin placed (featuredOrder 1, 2, 3...) come first in that order,
 * then everything else by rating and newest.
 */
export function compareFeatured(a, b) {
   const ra = Number(a?.featuredOrder) > 0 ? Number(a.featuredOrder) : Infinity;
   const rb = Number(b?.featuredOrder) > 0 ? Number(b.featuredOrder) : Infinity;
   if (ra !== rb) return ra - rb;
   return (Number(b?.rating) || 0) - (Number(a?.rating) || 0)
      || new Date(b?.createdAt || 0) - new Date(a?.createdAt || 0);
}

export function sortByFeatured(list = []) {
   return [...list].sort(compareFeatured);
}
