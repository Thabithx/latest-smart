import React, { useState } from 'react';
import { MapPin, Clock, Phone, Navigation, MessageCircle } from 'lucide-react';
import showroomImg from '../assets/hero.jpg';

const DIRECTIONS_URL = 'https://www.google.com/maps/search/?api=1&query=New+Bus+Stand+Near+BOC+Bank+Anuradhapura+50000+Sri+Lanka';
const MAP_EMBED_URL = 'https://www.openstreetmap.org/export/embed.html?bbox=80.3985%2C8.3260%2C80.4205%2C8.3420&layer=mapnik&marker=8.3340%2C80.4095';

export function ShowroomSection() {
   const [showMap, setShowMap] = useState(false);

   return (
      <section id="showroom" className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
         <div className="border border-white/15 bg-[#161616]">
            {/* Section Header Bar */}
            <div className="px-5 sm:px-8 py-5 border-b border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#1C1C1C]">
               <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#E53935]">Physical Store</p>
                  <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white mt-0.5">
                     Visit Our Showroom
                  </h2>
               </div>

               <div className="flex items-center gap-2">
                  <button
                     type="button"
                     onClick={() => setShowMap(false)}
                     className={`px-3.5 py-2 text-xs font-bold uppercase tracking-wider border transition-colors ${
                        !showMap
                           ? 'bg-[#E53935] text-white border-[#E53935]'
                           : 'bg-[#161616] text-white/70 border-white/15 hover:text-white'
                     }`}
                  >
                     Showroom
                  </button>
                  <button
                     type="button"
                     onClick={() => setShowMap(true)}
                     className={`px-3.5 py-2 text-xs font-bold uppercase tracking-wider border transition-colors ${
                        showMap
                           ? 'bg-[#E53935] text-white border-[#E53935]'
                           : 'bg-[#161616] text-white/70 border-white/15 hover:text-white'
                     }`}
                  >
                     Map Preview
                  </button>
               </div>
            </div>

            {/* Boxed Split Content */}
            <div className="grid grid-cols-1 lg:grid-cols-12">
               {/* Left: Photo or Interactive Map Preview */}
               <div className="lg:col-span-7 border-b lg:border-b-0 lg:border-r border-white/15 bg-[#1C1C1C] relative min-h-[300px] sm:min-h-[380px]">
                  {showMap ? (
                     <iframe
                        title="Latest Smart Anuradhapura Showroom Map"
                        src={MAP_EMBED_URL}
                        loading="lazy"
                        className="w-full h-full min-h-[300px] sm:min-h-[380px] border-0 grayscale contrast-125 invert-[0.9] hue-rotate-180"
                     />
                  ) : (
                     <div className="relative w-full h-full min-h-[300px] sm:min-h-[380px] overflow-hidden">
                        <img
                           src={showroomImg}
                           alt="Latest Smart physical showroom collection"
                           loading="lazy"
                           className="w-full h-full object-cover object-center"
                        />
                        <div className="absolute bottom-4 left-4 bg-[#161616]/95 border border-white/20 px-4 py-2.5">
                           <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#E53935]">Anuradhapura Flagship</p>
                           <p className="text-xs font-bold text-white mt-0.5">Try sizes in person & shop in-store exclusives</p>
                        </div>
                     </div>
                  )}
               </div>

               {/* Right: Structured Store Details */}
               <div className="lg:col-span-5 flex flex-col justify-between divide-y divide-white/10">
                  <div className="p-6 sm:p-8 space-y-6">
                     <div className="flex items-start gap-3.5">
                        <MapPin size={18} className="text-[#E53935] shrink-0 mt-0.5" />
                        <div className="space-y-1">
                           <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/50">Address</p>
                           <p className="text-sm font-bold text-white leading-relaxed">
                              Latest Smart<br />
                              New Bus Stand, Near BOC Bank<br />
                              Anuradhapura, 50000<br />
                              Sri Lanka
                           </p>
                        </div>
                     </div>

                     <div className="flex items-start gap-3.5">
                        <Clock size={18} className="text-[#E53935] shrink-0 mt-0.5" />
                        <div className="space-y-1">
                           <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/50">Hours</p>
                           <p className="text-sm font-semibold text-white/90">Monday – Friday: 9:00 AM – 6:00 PM</p>
                           <p className="text-xs text-white/55">Call ahead to confirm weekend & holiday hours</p>
                        </div>
                     </div>

                     <div className="flex items-start gap-3.5">
                        <Phone size={18} className="text-[#E53935] shrink-0 mt-0.5" />
                        <div className="space-y-1">
                           <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/50">Contact</p>
                           <div className="flex flex-col gap-1 text-sm font-semibold">
                              <a href="tel:0764800541" className="text-white hover:text-[#E53935] transition-colors">
                                 Store Phone: 076 480 0541
                              </a>
                              <a href="tel:0781423168" className="text-white/80 hover:text-[#E53935] transition-colors">
                                 WhatsApp Support: 078 142 3168
                              </a>
                              <a href="mailto:contact@luzzio.com" className="text-xs text-white/60 hover:text-white transition-colors">
                                 contact@luzzio.com
                              </a>
                           </div>
                        </div>
                     </div>
                  </div>

                  {/* Direct Action Footer */}
                  <div className="p-6 sm:p-8 bg-[#1C1C1C] grid grid-cols-1 sm:grid-cols-2 gap-3">
                     <a
                        href={DIRECTIONS_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-brand w-full"
                     >
                        <Navigation size={14} /> Get Directions
                     </a>
                     <a
                        href="https://wa.me/94781423168"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-brand-outline w-full"
                     >
                        <MessageCircle size={14} /> WhatsApp
                     </a>
                  </div>
               </div>
            </div>
         </div>
      </section>
   );
}
