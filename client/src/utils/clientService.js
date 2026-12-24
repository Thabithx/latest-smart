const WHATSAPP = '94720902629';

export const advisorLink = (message = 'Hello Latest Smart, I would like some advice on a piece.') =>
   `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(message)}`;

/** A short, stable client number taken from the account's own id. */
export function clientNumber(user) {
   return String(user?._id || '').slice(-6).toUpperCase();
}
