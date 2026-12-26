import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Music } from 'lucide-react';
import '../../sound.css';

/** An original piece made for the shop, played with the Steinway sounds that come with GarageBand (Apple allows these in your own music). */
const TRACK = '/audio/latest-smart-theme.mp3';
const KEY = 'ls_music';
const LEVEL = 0.8;
/** A moment of silence, played inside a tap that comes before the track has arrived: iPhones then let the track start by itself */
const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';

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
   const trackRef = useRef('');
   const fadeRef = useRef(0);
   const wantedRef = useRef(!isOff());
   const [playing, setPlaying] = useState(false);

   const load = useCallback(() => {
      loadRef.current ??= fetch(TRACK, { priority: 'low' })
         .then((res) => (res.ok ? res.blob() : Promise.reject(new Error('music unavailable'))))
         .then((blob) => {
            if (!audioRef.current) return;
            trackRef.current = URL.createObjectURL(new Blob([blob], { type: 'audio/mpeg' }));
            audioRef.current.src = trackRef.current;
         })
         .catch(() => { loadRef.current = null; });
      return loadRef.current;
   }, []);

   const start = useCallback(() => {
      const audio = audioRef.current;
      if (!trackRef.current || !wantedRef.current || document.hidden || !audio.paused) return;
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
      // Try at once, for the browsers that allow it. On data saver, wait for a tap before downloading.
      if (wantedRef.current && !navigator.connection?.saveData) load().then(start);
      const gesture = (e) => {
         if (!wantedRef.current || buttonRef.current?.contains(e.target)) return;
         if (trackRef.current) return start();
         audio.src = SILENCE;
         audio.play().catch(() => {});
         load().then(start);
      };
      const visibility = () => { if (document.hidden) audio.pause(); else start(); };
      const events = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'];
      events.forEach((name) => window.addEventListener(name, gesture, { capture: true, passive: true }));
      document.addEventListener('visibilitychange', visibility);
      return () => {
         clearInterval(fadeRef.current);
         events.forEach((name) => window.removeEventListener(name, gesture, { capture: true }));
         document.removeEventListener('visibilitychange', visibility);
         audio.pause();
         if (trackRef.current) URL.revokeObjectURL(trackRef.current);
         trackRef.current = '';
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
      } else if (trackRef.current) start();
      else {
         audioRef.current.src = SILENCE;
         audioRef.current.play().catch(() => {});
         load().then(start);
      }
   };

   return (
      <>
         <audio ref={audioRef} loop preload="none" onPlaying={() => setPlaying(Boolean(trackRef.current))} onPause={() => setPlaying(false)} />
         <button
            ref={buttonRef}
            type="button"
            onClick={toggle}
            aria-label={playing ? 'Mute music' : 'Play music'}
            title={playing ? 'Mute music' : 'Play music'}
            className="lx-sound"
            data-playing={playing || undefined}
         >
            <Music size={18} strokeWidth={1.5} />
         </button>
      </>
   );
}
