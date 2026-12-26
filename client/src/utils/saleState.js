/**
 * Launches run between two dates, and the admin can take any piece off sale. The server has the final say
 * (server/utils/saleState.js); this copy keeps the store from offering what it would refuse.
 */
export const shopDate = (value, options = { day: 'numeric', month: 'long', year: 'numeric' }) =>
   new Date(value).toLocaleDateString('en-GB', { timeZone: 'Asia/Colombo', ...options });

/** 'upcoming', 'open' or 'closed' */
export function launchPhase(launch, now = Date.now()) {
   if (now < new Date(launch.startsAt).getTime()) return 'upcoming';
   return now > new Date(launch.endsAt).getTime() ? 'closed' : 'open';
}

const launchOf = (product) => (product?.launch?.startsAt && product.launch.endsAt ? product.launch : null);

/** Why this piece can't be bought, in words for the shopper, or null. Shop-only pieces have their own wording. */
export function offSale(product) {
   if (product?.notForSale) {
      return { note: 'Not for sale', title: 'Not for sale', text: 'This piece is shown for you to see and can’t be bought.', hidePrice: true };
   }
   const launch = launchOf(product);
   if (!launch) return null;
   const phase = launchPhase(launch);
   if (phase === 'upcoming') {
      const opens = shopDate(launch.startsAt);
      return { note: `Opens ${opens}`, title: `Opens ${opens}`, text: `This piece arrives with ${launch.name}.`, hidePrice: false };
   }
   if (phase === 'closed') {
      return { note: 'No longer for sale', title: `${launch.name} has closed`, text: `This piece was offered until ${shopDate(launch.endsAt)} and is no longer for sale.`, hidePrice: true };
   }
   return null;
}

/** The launch a piece is on sale with today, or null */
export function openLaunch(product) {
   const launch = launchOf(product);
   return launch && !product.notForSale && launchPhase(launch) === 'open' ? launch : null;
}

/** The launch to lead the shop with: of those open now, the one that opened last */
export function leadingLaunch(products) {
   return products.map(openLaunch).filter(Boolean).sort((a, b) => new Date(b.startsAt) - new Date(a.startsAt))[0] || null;
}

/** Pieces that can be bought first; the order inside each group stays as it was */
export const offSaleLast = (products) => [...products].sort((a, b) => Number(Boolean(offSale(a))) - Number(Boolean(offSale(b))));
