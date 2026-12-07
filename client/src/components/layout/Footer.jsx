import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion as Motion } from 'framer-motion';
import { ChevronDown, ArrowRight, Check, MapPin, Phone, MessageCircle, Clock } from 'lucide-react';
import { BrandMark } from '../ui/BrandMark';
import api from '../../services/api';

const FooterSection = ({ title, children, id, activeSection, toggleSection }) => {
   const isOpen = activeSection === id;

   return (
      <div className="border-b border-white/10 lg:border-b-0 lg:border-r last:border-r-0 border-white/10">
         <button
            type="button"
            onClick={() => toggleSection(id)}
            aria-expanded={isOpen}
            className="w-full flex justify-between items-center px-5 py-5 lg:hidden text-xs font-bold uppercase tracking-[0.18em] text-white"
         >
            {title}
            <ChevronDown size={15} className={`transition-transform duration-300 text-white/60 ${isOpen ? 'rotate-180' : ''}`} />
         </button>

         <div className={`overflow-hidden transition-all duration-300 lg:max-h-none ${isOpen ? 'max-h-[420px]' : 'max-h-0 lg:max-h-none'}`}>
            <div className="px-5 pb-7 space-y-5 lg:py-10 lg:px-8">
               <h3 className="hidden lg:block text-xs font-bold uppercase tracking-[0.18em] text-white mb-5">{title}</h3>
               {children}
            </div>
         </div>
      </div>
   );
};

export function Footer() {
   const [activeSection, setActiveSection] = useState(null);
   const [email, setEmail] = useState('');
   const [newsletterStatus, setNewsletterStatus] = useState('');
   const [isSubmitting, setIsSubmitting] = useState(false);

   const toggleSection = (id) => {
      setActiveSection(activeSection === id ? null : id);
   };

   const handleNewsletterSubmit = async (e) => {
      e.preventDefault();
      if (!email || isSubmitting) return;

      setIsSubmitting(true);
      setNewsletterStatus('');

      try {
         await api.post('/newsletter/subscribe', { email });
         setNewsletterStatus('success');
         setEmail('');
         setTimeout(() => setNewsletterStatus(''), 4000);
      } catch {
         setNewsletterStatus('error');
         setTimeout(() => setNewsletterStatus(''), 4000);
      } finally {
         setIsSubmitting(false);
      }
   };

   return (
      <Motion.footer
         initial={{ opacity: 0, y: 12 }}
         whileInView={{ opacity: 1, y: 0 }}
         viewport={{ once: true, amount: 0.08 }}
         transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
         className="ls-glass-section mt-6 sm:mt-10 text-white border-t border-white/15 pb-[calc(5.25rem+env(safe-area-inset-bottom,0px))] md:pb-0"
      >
         <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-5">
               <FooterSection
                  title="Help & Orders"
                  id="services"
                  activeSection={activeSection}
                  toggleSection={toggleSection}
               >
                  <ul className="space-y-3 text-xs font-medium text-white/65">
                     <li><Link to="/products" className="hover:text-white transition-colors">Shop All</Link></li>
                     <li><Link to="/#showroom" className="hover:text-white transition-colors">Store Location</Link></li>
                     <li><Link to="/faq" className="hover:text-white transition-colors">FAQ</Link></li>
                     <li><Link to="/privacy-policy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
                  </ul>
               </FooterSection>

               <FooterSection
                  title="Latest Smart"
                  id="company"
                  activeSection={activeSection}
                  toggleSection={toggleSection}
               >
                  <ul className="space-y-3 text-xs font-medium text-white/65">
                     <li><Link to="/#showroom" className="hover:text-white transition-colors">Our Store</Link></li>
                     <li><Link to="/contact" className="hover:text-white transition-colors">Contact Us</Link></li>
                     <li><Link to="/terms-and-conditions" className="hover:text-white transition-colors">Terms & Conditions</Link></li>
                     <li><Link to="/exchange-policy" className="hover:text-white transition-colors">Exchange Policy</Link></li>
                  </ul>
               </FooterSection>

               <FooterSection
                  title="Store & Social"
                  id="follow"
                  activeSection={activeSection}
                  toggleSection={toggleSection}
               >
                  <div className="space-y-4 text-xs text-white/65">
                     <p className="leading-relaxed">
                        New Bus Stand, Near BOC Bank<br />
                        Anuradhapura, 50000
                     </p>
                     <ul className="space-y-2">
                        <li>
                           <a href="https://www.instagram.com/luzziopremium?igsh=cDV2OGoyZjM5aXZx" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
                              Instagram →
                           </a>
                        </li>
                        <li>
                           <a href="https://www.facebook.com/share/1CHDMDgT1Q/?mibextid=wwXIfr" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
                              Facebook →
                           </a>
                        </li>
                     </ul>
                  </div>
               </FooterSection>

               <FooterSection
                  title="Newsletter"
                  id="newsletter"
                  activeSection={activeSection}
                  toggleSection={toggleSection}
               >
                  <form onSubmit={handleNewsletterSubmit} className="space-y-3">
                     <p className="text-xs text-white/55">
                        Early access to new drops and store exclusives.
                     </p>
                     <div className="flex border border-white/20 bg-[#1C1C1C] focus-within:border-[#D71920]">
                        <label htmlFor="footer-newsletter-email" className="visually-hidden">Email address</label>
                        <input
                           id="footer-newsletter-email"
                           type="email"
                           value={email}
                           onChange={(e) => setEmail(e.target.value)}
                           placeholder="Email address"
                           required
                           disabled={isSubmitting}
                           className="flex-1 min-w-0 bg-transparent px-3.5 py-2.5 text-xs text-white placeholder:text-white/35 focus:outline-none"
                        />
                        <button
                           type="submit"
                           disabled={isSubmitting || !email}
                           aria-label="Subscribe to newsletter"
                           className="px-4 bg-[#D71920] hover:bg-[#B8141A] text-white text-xs font-bold flex items-center justify-center transition-colors disabled:opacity-40"
                        >
                           {newsletterStatus === 'success' ? <Check size={15} /> : <ArrowRight size={15} />}
                        </button>
                     </div>
                     {newsletterStatus === 'success' && (
                        <p className="text-[11px] text-emerald-400 font-medium">Subscribed to Latest Smart updates.</p>
                     )}
                     {newsletterStatus === 'error' && (
                        <p className="text-[11px] text-[#D71920] font-medium">Could not subscribe. Try again.</p>
                     )}
                  </form>
               </FooterSection>

               <FooterSection
                  title="Customer Support"
                  id="contact"
                  activeSection={activeSection}
                  toggleSection={toggleSection}
               >
                  <div className="space-y-4 text-xs">
                     <div className="space-y-1">
                        <p className="text-white/45 uppercase text-[10px] font-bold tracking-wider">Store Phone</p>
                        <a href="tel:0720902629" className="text-white font-semibold hover:text-[#D71920] transition-colors">
                           072 090 2629
                        </a>
                     </div>
                     <div className="space-y-1">
                        <p className="text-white/45 uppercase text-[10px] font-bold tracking-wider">WhatsApp</p>
                        <a href="https://wa.me/94720902629" target="_blank" rel="noopener noreferrer" className="text-white font-semibold hover:text-[#D71920] transition-colors">
                           072 090 2629
                        </a>
                     </div>
                     <div className="space-y-1">
                        <p className="text-white/45 uppercase text-[10px] font-bold tracking-wider">Support</p>
                        <Link to="/contact" className="text-white font-semibold hover:text-[#D71920] transition-colors">
                           Direct Message →
                        </Link>
                     </div>
                  </div>
               </FooterSection>
            </div>

            <div className="px-5 py-5 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/50">
               <div className="flex items-center gap-3">
                  <BrandMark className="text-base sm:text-sm" />
                  <span>© {new Date().getFullYear()} All rights reserved.</span>
               </div>
               <p className="font-semibold tracking-[0.2em] uppercase text-[10px] opacity-75">Make it yours.</p>
            </div>
         </div>

         {/* Bottom-most Direct Contact & Showroom Address Bar */}
         <div className="w-full bg-[#121212] border-t border-white/12 px-4 sm:px-8 py-4">
            <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-[11px] text-white/70">
               <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                  <a
                     href="https://www.google.com/maps/search/?api=1&query=New+Bus+Stand+Near+BOC+Bank+Anuradhapura+50000+Sri+Lanka"
                     target="_blank"
                     rel="noopener noreferrer"
                     className="inline-flex items-center gap-2 hover:text-white transition-colors"
                  >
                     <MapPin size={13} className="text-[#D71920] shrink-0" />
                     <span>New Bus Stand, Near BOC Bank, Anuradhapura 50000, Sri Lanka</span>
                  </a>

                  <span className="inline-flex items-center gap-2 text-white/55">
                     <Clock size={13} className="text-white/40 shrink-0" />
                     <span>Mon – Sat · 9:00 AM – 7:00 PM</span>
                  </span>
               </div>

               <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                  <a href="tel:0720902629" className="inline-flex items-center gap-1.5 font-medium text-white hover:text-[#D71920] transition-colors">
                     <Phone size={12} className="text-[#D71920]" />
                     <span>Store: 072 090 2629</span>
                  </a>
                  <a
                     href="https://wa.me/94720902629"
                     target="_blank"
                     rel="noopener noreferrer"
                     className="inline-flex items-center gap-1.5 font-medium text-white hover:text-[#D71920] transition-colors"
                  >
                     <MessageCircle size={12} className="text-[#D71920]" />
                     <span>WhatsApp: 072 090 2629</span>
                  </a>
                  <Link to="/contact" className="font-semibold uppercase tracking-wider text-white/80 hover:text-white underline underline-offset-4">
                     Contact Desk
                  </Link>
               </div>
            </div>
         </div>
      </Motion.footer>
   );
}
