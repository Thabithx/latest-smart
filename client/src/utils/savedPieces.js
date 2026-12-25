import { useSyncExternalStore } from 'react';

/** Pieces a visitor has saved. Kept in their own browser, so it works without signing in. */
const KEY = 'ls_saved_pieces';
const EMPTY = [];
const listeners = new Set();

const parse = (raw) => {
   try {
      const ids = JSON.parse(raw || '[]');
      return Array.isArray(ids) ? ids.filter((id) => typeof id === 'string') : EMPTY;
   } catch {
      return EMPTY;
   }
};

let saved = EMPTY;
try { saved = parse(localStorage.getItem(KEY)); } catch { /* storage blocked: saving lasts until the page closes */ }

const publish = (ids) => {
   saved = ids;
   listeners.forEach((notify) => notify());
};

// Keep other open tabs in step
if (typeof window !== 'undefined') {
   window.addEventListener('storage', (e) => {
      if (e.key === KEY || e.key === null) publish(parse(e.newValue));
   });
}

const subscribe = (notify) => {
   listeners.add(notify);
   return () => listeners.delete(notify);
};

export const useSavedPieces = () => useSyncExternalStore(subscribe, () => saved, () => EMPTY);

/** Newest first */
export function toggleSaved(id) {
   const next = saved.includes(id) ? saved.filter((x) => x !== id) : [id, ...saved];
   try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage blocked */ }
   publish(next);
}
