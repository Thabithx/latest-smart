import { useEffect, useState } from 'react';
import api from '../services/api';

export const SHIPPING_LABEL = 'Express Fast Shipping';
export const SHIPPING_ETA = '1-2 business days';
const DEFAULT_RATE = 390;
const DEFAULT_FREE_FROM = 10000;

let rulesPromise = null;

/** Delivery rules set in admin (Settings > Shipping & Delivery), fetched once per visit. */
export function useShippingRules() {
   const [rules, setRules] = useState([]);
   useEffect(() => {
      let alive = true;
      rulesPromise = rulesPromise || api.get('/enterprise/public/cms')
         .then((res) => res.data?.data?.shippingRules || [])
         .catch(() => {
            rulesPromise = null;
            return [];
         });
      rulesPromise.then((r) => { if (alive) setRules(r); });
      return () => { alive = false; };
   }, []);
   return rules;
}

/** Same rule the server uses when it prices the order, so the bag, checkout and charge agree. */
export function computeShipping(rules = [], city = '', subtotal = 0) {
   if (subtotal <= 0) return { fee: 0, freeFrom: DEFAULT_FREE_FROM };
   const cityKey = String(city || '').toLowerCase();
   const live = (rules || []).filter((r) => r && r.active !== false);
   const matched = live.find((r) => cityKey && String(r.zone || '').toLowerCase().includes(cityKey)) || live[0];
   const freeFrom = matched?.freeThreshold > 0 ? Number(matched.freeThreshold) : DEFAULT_FREE_FROM;
   const rate = matched?.rate > 0 ? Number(matched.rate) : DEFAULT_RATE;
   return { fee: subtotal >= freeFrom ? 0 : rate, freeFrom };
}
