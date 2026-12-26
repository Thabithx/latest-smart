import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { advisorLink } from '../../utils/clientService';

const NOTES = [
   { text: 'Book a private visit to our store', href: advisorLink('Hello Latest Smart, I would like to arrange a private visit.') },
   { text: 'Free express fast shipping across Sri Lanka', to: '/products' },
   { text: 'Seven days to return, no reason needed', to: '/#showroom' },
   { text: 'Speak with your personal advisor', href: advisorLink() }
];

/** One service line at a time at the top of every page. It moves on by itself, and waits while someone is reading it. */
export function PrivateOfferBar() {
   const [index, setIndex] = useState(0);
   const [held, setHeld] = useState(false);
   const step = (by) => setIndex((i) => (i + by + NOTES.length) % NOTES.length);

   useEffect(() => {
      if (held || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
      const timer = setInterval(() => setIndex((i) => (i + 1) % NOTES.length), 7000);
      return () => clearInterval(timer);
   }, [held, index]);

   const note = NOTES[index];
   return (
      <div
         className="lx-bar"
         role="group"
         aria-label="Our services"
         onMouseEnter={() => setHeld(true)}
         onMouseLeave={() => setHeld(false)}
         onFocus={() => setHeld(true)}
         onBlur={() => setHeld(false)}
      >
         <button type="button" onClick={() => step(-1)} aria-label="Previous service"><ChevronLeft size={16} strokeWidth={1.4} /></button>
         {note.href
            ? <a key={index} href={note.href} target="_blank" rel="noopener noreferrer">{note.text}</a>
            : <Link key={index} to={note.to}>{note.text}</Link>}
         <button type="button" onClick={() => step(1)} aria-label="Next service"><ChevronRight size={16} strokeWidth={1.4} /></button>
      </div>
   );
}
