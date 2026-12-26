import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';

/** An original piece made for the shop, played with the Steinway sounds that come with GarageBand (Apple allows these in your own music). */
const TRACK = '/audio/latest-smart-theme.mp3';
const KEY = 'ls_music';
const LEVEL = 0.8;

const isOff = () => {
   try { return localStorage.getItem(KEY) === 'off'; } catch { return false; }
};
const remember = (on) => {
   try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* storage blocked: lasts until the page closes */ }
};

/**
 * Soft background music with a sound button. Browsers refuse sound until the visitor has tapped, clicked or
 * pressed a key, so it tries at once and otherwise starts on their first one. Turning it off is remembered.
 *
 * The track is fetched whole and played from memory because Safari refuses to stream audio from a host that
 * does not answer byte-range requests, and ours does not.
 */
export function StoreMusic() {
   const audioRef = useRef(null);
   const buttonRef = useRef(null);
   const loadRef = useRef(null);
   const fadeRef = useRef(0);
   const wantedRef = useRef(!isOff());
   const [playing, setPlaying] = useState(false);

   const load = useCallback(() => {
      loadRef.current ??= fetch(TRACK)
         .then((res) => (res.ok ? res.blob() : Promise.reject(new Error('music unavailable'))))
         .then((blob) => {
            if (audioRef.current) audioRef.current.src = URL.createObjectURL(new Blob([blob], { type: 'audio/mpeg' }));
         })
         .catch(() => { loadRef.current = null; });
      return loadRef.current;
   }, []);

   const start = useCallback(() => {
      const audio = audioRef.current;
      if (!audio?.src || !wantedRef.current || document.hidden || !audio.paused) return;
      audio.volume = 0; // iPhones ignore this and play at the track's own level, which is quiet
      audio.play().then(() => {
         clearInterval(fadeRef.current);
         fadeRef.current = setInterval(() => {
            audio.volume = Math.min(LEVEL, audio.volume + 0.04);
            if (audio.volume >= LEVEL) clearInterval(fadeRef.current);
         }, 80);
      }).catch(() => {}); // not allowed yet: the next tap tries again
   }, []);

   useEffect(() => {
      const audio = audioRef.current;
      let idle;
      const ready = () => { idle = setTimeout(() => load().then(start), 1200); };
      // Fetch ahead only for visitors who will hear it, and not on data saver
      if (wantedRef.current && !navigator.connection?.saveData) {
         if (document.readyState === 'complete') ready();
         else window.addEventListener('load', ready, { once: true });
      }
      const gesture = (e) => {
         if (!wantedRef.current || buttonRef.current?.contains(e.target)) return;
         if (audio.src) start();
         else if (!navigator.connection?.saveData) load().then(start);
      };
      const visibility = () => { if (document.hidden) audio.pause(); else start(); };
      const events = ['pointerup', 'touchend', 'click', 'keydown'];
      events.forEach((name) => window.addEventListener(name, gesture, { capture: true, passive: true }));
      document.addEventListener('visibilitychange', visibility);
      return () => {
         clearTimeout(idle);
         clearInterval(fadeRef.current);
         window.removeEventListener('load', ready);
         events.forEach((name) => window.removeEventListener(name, gesture, { capture: true }));
         document.removeEventListener('visibilitychange', visibility);
         audio.pause();
         if (audio.src) URL.revokeObjectURL(audio.src);
         audio.removeAttribute('src');
         loadRef.current = null;
      };
   }, [load, start]);

   const toggle = () => {
      const on = !playing;
      wantedRef.current = on;
      remember(on);
      if (!on) {
         clearInterval(fadeRef.current);
         audioRef.current.pause();
      } else if (audioRef.current.src) start();
      else load().then(start);
   };

   return (
      <>
         <audio ref={audioRef} loop preload="none" onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)} />
         <button
            ref={buttonRef}
            type="button"
            onClick={toggle}
            aria-label={playing ? 'Mute music' : 'Play music'}
            title={playing ? 'Mute music' : 'Play music'}
            data-on-photo="true"
            style={{ backgroundColor: '#FFFFFF', color: '#2B0B0F', borderColor: 'rgba(0,0,0,0.08)' }}
            className="ls-keep-dark ls-keep-white fixed right-4 bottom-24 md:right-auto md:left-4 md:bottom-6 z-[84] w-11 h-11 inline-flex items-center justify-center rounded-full border"
         >
            {playing ? <Volume2 size={17} strokeWidth={1.4} /> : <VolumeX size={17} strokeWidth={1.4} />}
         </button>
      </>
   );
}
