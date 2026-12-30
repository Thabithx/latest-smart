import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { BrandMark } from '../ui/BrandMark';
import { VipMark } from '../ui/VipMark';
import { SOCIAL_LINKS } from '../ui/SocialLinks';
import { advisorLink } from '../../utils/clientService';
import api from '../../services/api';
import { useTheme } from '../../context/ThemeContext';

const LINKS = [
   ['The collection', '/products'],
   ['The Riviera Drop', '/the-riviera-drop'],
   ['Visit us', '/#showroom'],
   ['Questions', '/faq'],
   ['Exchanges', '/exchange-policy'],
   ['Terms', '/terms-and-conditions'],
   ['Privacy', '/privacy-policy']
];

const MAP_LINK = 'https://www.google.com/maps/search/?api=1&query=New+Bus+Stand+Near+BOC+Bank+Anuradhapura+50000+Sri+Lanka';

export function Footer() {
   const { isWhiteMode, toggleTheme } = useTheme();
   const [email, setEmail] = useState('');
   const [status, setStatus] = useState('');
   const [sending, setSending] = useState(false);

   const handleSubmit = async (e) => {
      e.preventDefault();
      if (!email || sending) return;
      setSending(true);
      setStatus('');
      try {
         await api.post('/newsletter/subscribe', { email });
         setStatus('Thank you. You will hear from us first.');
         setEmail('');
      } catch {
         setStatus('We could not add you just now. Please try again.');
      } finally {
         setSending(false);
      }
   };

   return (
      <footer className="lx-footer">
         <div className="lx-footer-invite">
            <h2 className="lx-serif">Be the first to know</h2>
            <form onSubmit={handleSubmit}>
               <label htmlFor="footer-newsletter-email" className="visually-hidden">Email address</label>
               <input
                  id="footer-newsletter-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Your email address"
                  required
                  disabled={sending}
               />
               <button type="submit" disabled={sending}>{sending ? 'Sending' : 'Request access'}</button>
            </form>
            <p role="status">{status || 'New pieces, shown to our private list before anyone else.'}</p>
         </div>

         <div className="lx-footer-sign">
            <Link to="/" aria-label="Latest Smart Home"><BrandMark bare /><VipMark /></Link>
         </div>

         <nav aria-label="Footer" className="lx-footer-links">
            {LINKS.map(([label, to]) => <Link key={to} to={to}>{label}</Link>)}
         </nav>

         <div className="lx-footer-end">
            <p>
               <a href={MAP_LINK} target="_blank" rel="noopener noreferrer">New Bus Stand, near BOC Bank, Anuradhapura</a>
               <br />
               Monday to Saturday, 9:30 AM to 7:30 PM
            </p>
            <p>
               <a href="tel:0776984018">077 698 4018</a>
               <br />
               <a href={advisorLink()} target="_blank" rel="noopener noreferrer">WhatsApp 072 090 2629</a>
            </p>
            <p>
               {SOCIAL_LINKS.map((s) => (
                  <a key={s.id} href={s.href} target="_blank" rel="noopener noreferrer me" className="lx-footer-social">{s.label}</a>
               ))}
               <br />
               © {new Date().getFullYear()} Latest Smart <button type="button" onClick={toggleTheme}>{isWhiteMode ? 'Dark red view' : 'Light view'}</button>
            </p>
         </div>
      </footer>
   );
}
