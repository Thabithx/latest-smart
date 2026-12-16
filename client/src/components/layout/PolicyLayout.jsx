import React from 'react';
import { Link } from 'react-router-dom';
import Meta from '../ui/Meta';

export const POLICY_UPDATED = 'December 17, 2026';

// eslint-disable-next-line react-refresh/only-export-components
export const STORE_CONTACT = {
   whatsapp: '072 090 2629',
   whatsappLink: 'https://wa.me/94720902629',
   phone: '077 698 4018',
   phoneLink: 'tel:0776984018',
   instagram: '@latestsmart.clo',
   instagramLink: 'https://www.instagram.com/latestsmart.clo',
   address: 'New Bus Stand, Near BOC Bank, Anuradhapura 50000, Sri Lanka',
   website: 'latestsmartclothing.com'
};

export function PolicyLayout({ title, eyebrow = 'Client Policies', intro, children }) {
   return (
      <div className="min-h-screen bg-[#1C1C1C] text-white py-10 sm:py-16 px-3 sm:px-8">
         <Meta title={title} />
         <div className="max-w-4xl mx-auto ls-glass-section rounded-none p-6 sm:p-10 space-y-10">
            <div className="border-b border-white/15 pb-6">
               <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D71920] mb-1">{eyebrow}</p>
               <h1 className="text-3xl sm:text-4xl font-black tracking-tight">{title}</h1>
               <p className="text-xs text-white/45 mt-2">Last updated: {POLICY_UPDATED}</p>
               {intro && <p className="text-base text-white/80 mt-5 leading-relaxed">{intro}</p>}
            </div>
            <div className="space-y-8 text-sm text-white/75 leading-relaxed">
               {children}
            </div>
         </div>
      </div>
   );
}

/** A numbered or plain section of a policy page. */
export function PolicySection({ n, title, children }) {
   return (
      <section className="space-y-3">
         <h2 className="text-base sm:text-lg font-extrabold text-white">
            {n ? <span className="text-[#D71920] mr-2 tabular-nums">{n}.</span> : null}
            {title}
         </h2>
         {children}
      </section>
   );
}

export function Bullets({ items }) {
   return (
      <ul className="space-y-1.5 pl-1">
         {items.map((item, i) => (
            <li key={i} className="flex gap-2.5">
               <span className="mt-[0.6em] h-1 w-1 shrink-0 bg-[#D71920]" aria-hidden="true" />
               <span>{item}</span>
            </li>
         ))}
      </ul>
   );
}

/** Highlighted box, for fees and key facts. */
export function PolicyCard({ title, children }) {
   return (
      <div className="bg-[#161616] p-5 sm:p-6 border border-white/15 space-y-3">
         {title && <h3 className="text-xs font-bold uppercase tracking-wider text-white/55">{title}</h3>}
         {children}
      </div>
   );
}

export function PolicyContact({ title = 'Contact Us' }) {
   const c = STORE_CONTACT;
   const linkClass = 'text-white font-semibold hover:text-[#D71920] underline-offset-2 hover:underline';
   return (
      <PolicyCard title={title}>
         <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
            <div><dt className="text-[11px] text-white/45">WhatsApp</dt><dd><a href={c.whatsappLink} target="_blank" rel="noopener noreferrer" className={linkClass}>{c.whatsapp}</a></dd></div>
            <div><dt className="text-[11px] text-white/45">Store phone</dt><dd><a href={c.phoneLink} className={linkClass}>{c.phone}</a></dd></div>
            <div><dt className="text-[11px] text-white/45">Instagram</dt><dd><a href={c.instagramLink} target="_blank" rel="noopener noreferrer" className={linkClass}>{c.instagram}</a></dd></div>
            <div><dt className="text-[11px] text-white/45">Contact page</dt><dd><Link to="/contact" className={linkClass}>{c.website}/contact</Link></dd></div>
            <div className="sm:col-span-2"><dt className="text-[11px] text-white/45">Showroom</dt><dd className="text-white">{c.address}</dd></div>
         </dl>
      </PolicyCard>
   );
}
