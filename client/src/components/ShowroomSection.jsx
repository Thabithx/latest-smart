import React, { useState } from 'react';
import { MapPin, Clock, Phone, Navigation, MessageCircle, Check, Sparkles } from 'lucide-react';
import showroomImg from '../assets/hero.jpg';

const LOCATIONS = [
   {
      id: 'anuradhapura',
      code: '01',
      city: 'Anuradhapura',
      badge: 'Flagship Showroom',
      addressLines: [
         'Latest Smart',
         'New Bus Stand, Near BOC Bank',
         'Anuradhapura, 50000',
         'Sri Lanka'
      ],
      hours: 'Mon – Sat: 9:00 AM – 7:00 PM',
      note: 'Same-day pickup, full size try-on, & custom hemming',
      phone: '076 480 0541',
      whatsapp: '94781423168',
      coordinates: '8.3340° N, 80.4095° E',
      directionsUrl: 'https://www.google.com/maps/search/?api=1&query=New+Bus+Stand+Near+BOC+Bank+Anuradhapura+50000+Sri+Lanka',
      mapEmbedUrl: 'https://www.openstreetmap.org/export/embed.html?bbox=80.3985%2C8.3260%2C80.4205%2C8.3420&layer=mapnik&marker=8.3340%2C80.4095',
      zones: [
         { id: 'rack', label: '01 / Studio Rack', title: 'Full Men\'s Archive', desc: 'Try every heavyweight tee, overshirt, fleece hoodie, and bomber jacket in person.' },
         { id: 'pickup', label: '02 / Express Counter', title: 'Same-Day Pickup', desc: 'Order online and collect your packed pieces directly from our showroom counter.' },
         { id: 'tailor', label: '03 / Fit Bar', title: 'Complimentary Sizing Help', desc: 'Get exact chest, shoulder, and length advice from our in-store stylists.' }
      ]
   },
   {
      id: 'dispatch',
      code: '02',
      city: 'Islandwide Studio',
      badge: 'Express Dispatch Hub',
      addressLines: [
         'Latest Smart Central Dispatch',
         'Anuradhapura Fulfillment Center',
         'Islandwide Courier Network',
         '1–3 Business Days Delivery'
      ],
      hours: 'Dispatches Daily Before 2:00 PM',
      note: 'Free delivery over LKR 10,000 · Cash on Delivery & Koko Pay supported',
      phone: '078 142 3168',
      whatsapp: '94781423168',
      coordinates: 'COLOMBO · KANDY · GALLE',
      directionsUrl: 'https://www.google.com/maps/search/?api=1&query=New+Bus+Stand+Near+BOC+Bank+Anuradhapura+50000+Sri+Lanka',
      mapEmbedUrl: 'https://www.openstreetmap.org/export/embed.html?bbox=79.5%2C6.0%2C81.9%2C9.8&layer=mapnik&marker=8.3340%2C80.4095',
      zones: [
         { id: 'courier', label: '01 / Same-Day Pack', title: '2:00 PM Cut-Off', desc: 'Orders placed before 2:00 PM leave our Anuradhapura hub the exact same day.' },
         { id: 'cod', label: '02 / Doorstep Pay', title: 'Cash on Delivery', desc: 'Pay at your doorstep anywhere in Sri Lanka or split in 3 with Koko Pay.' },
         { id: 'exchange', label: '03 / Easy Exchange', title: '7-Day Size Swap', desc: 'Instant courier size exchanges arranged directly via WhatsApp support.' }
      ]
   }
];

export function ShowroomSection() {
   const [selectedLocId, setSelectedLocId] = useState('anuradhapura');
   const [activeTab, setActiveTab] = useState('showroom'); // 'showroom' | 'map' | 'book'
   const [activeZoneIdx, setActiveZoneIdx] = useState(0);
   const [booking, setBooking] = useState({ name: '', phone: '', slot: 'Today · Afternoon' });
   const [bookedCode, setBookedCode] = useState('');

   const loc = LOCATIONS.find((l) => l.id === selectedLocId) || LOCATIONS[0];
   const activeZone = loc.zones[activeZoneIdx] || loc.zones[0];

   const handleBookSubmit = (e) => {
      e.preventDefault();
      if (!booking.name.trim() || !booking.phone.trim()) return;
      const code = `LS-${Math.floor(1000 + Math.random() * 9000)}`;
      setBookedCode(code);
   };

   return (
      <section id="showroom" className="max-w-7xl mx-auto px-4 sm:px-8 py-14 sm:py-20 border-t border-white/15">
         <div className="border border-white/15 bg-[#161616]">
            {/* Top Architectural Header Bar */}
            <div className="px-5 sm:px-8 py-5 border-b border-white/15 flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-[#1C1C1C]">
               <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D71920]">
                     Physical Showroom & Locations
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white mt-0.5">
                     Experience <span className="text-[#D71920]">L</span>atest Smart In Person
                  </h2>
               </div>

               {/* Interactive View Switcher */}
               <div className="flex flex-wrap items-center gap-1.5">
                  {[
                     { id: 'showroom', label: 'Showroom' },
                     { id: 'map', label: 'Live Map' },
                     { id: 'book', label: 'Book Fitting' }
                  ].map((tab) => (
                     <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`px-4 min-h-[40px] text-xs font-bold uppercase tracking-wider border transition-colors ${
                           activeTab === tab.id
                              ? 'bg-[#D71920] text-white border-[#D71920]'
                              : 'bg-[#161616] text-white/70 border-white/15 hover:text-white hover:border-white/35'
                        }`}
                     >
                        {tab.label}
                     </button>
                  ))}
               </div>
            </div>

            {/* Interactive Location Selector Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 border-b border-white/15 bg-[#161616] divide-y sm:divide-y-0 sm:divide-x divide-white/15">
               {LOCATIONS.map((item) => {
                  const isSelected = item.id === selectedLocId;
                  return (
                     <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                           setSelectedLocId(item.id);
                           setActiveZoneIdx(0);
                           setBookedCode('');
                        }}
                        className={`p-4 sm:px-8 sm:py-5 text-left flex items-center justify-between gap-4 transition-colors ${
                           isSelected ? 'bg-[#202020]' : 'bg-[#161616] hover:bg-[#1C1C1C]'
                        }`}
                     >
                        <div className="flex items-center gap-4 min-w-0">
                           <span className={`text-xs font-black px-2.5 py-1 border ${
                              isSelected ? 'bg-[#D71920] text-white border-[#D71920]' : 'bg-[#1C1C1C] text-white/50 border-white/15'
                           }`}>
                              {item.code}
                           </span>
                           <div className="min-w-0">
                              <p className="text-sm sm:text-base font-extrabold text-white truncate">{item.city}</p>
                              <p className="text-[11px] font-semibold uppercase tracking-wider text-white/50 truncate">
                                 {item.badge}
                              </p>
                           </div>
                        </div>
                        <span className="text-[10px] font-bold uppercase tracking-widest text-white/40 hidden md:block">
                           {item.coordinates}
                        </span>
                     </button>
                  );
               })}
            </div>

            {/* Boxed Split Content */}
            <div className="grid grid-cols-1 lg:grid-cols-12">
               {/* Left: Visual / Map / Fitting Reservation */}
               <div className="lg:col-span-7 border-b lg:border-b-0 lg:border-r border-white/15 bg-[#1C1C1C] relative min-h-[340px] sm:min-h-[410px] flex flex-col">
                  {activeTab === 'map' ? (
                     <iframe
                        title={`${loc.city} Showroom Map`}
                        src={loc.mapEmbedUrl}
                        loading="lazy"
                        className="w-full flex-1 min-h-[340px] sm:min-h-[410px] border-0 grayscale contrast-125 invert-[0.9] hue-rotate-180"
                     />
                  ) : activeTab === 'book' ? (
                     <div className="p-6 sm:p-10 flex-1 flex flex-col justify-center">
                        {bookedCode ? (
                           <div className="border border-[#D71920] bg-[#161616] p-6 sm:p-8 space-y-4">
                              <div className="flex items-center gap-2 text-[#D71920]">
                                 <Check size={18} />
                                 <span className="text-xs font-bold uppercase tracking-[0.16em]">Fitting Reserved</span>
                              </div>
                              <h3 className="text-2xl font-black text-white">Pass Code: {bookedCode}</h3>
                              <p className="text-xs text-white/70 leading-relaxed">
                                 Show this code at <span className="text-white font-bold">{loc.city} ({booking.slot})</span> for priority fitting and express styling assistance.
                              </p>
                              <button
                                 type="button"
                                 onClick={() => {
                                    setBookedCode('');
                                    setBooking({ name: '', phone: '', slot: 'Today · Afternoon' });
                                 }}
                                 className="btn-brand-outline"
                              >
                                 Book Another Slot
                              </button>
                           </div>
                        ) : (
                           <form onSubmit={handleBookSubmit} className="space-y-4 max-w-md">
                              <div className="space-y-1">
                                 <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#D71920]">
                                    VIP In-Store Experience
                                 </p>
                                 <h3 className="text-xl font-extrabold text-white">Reserve a Try-On Session</h3>
                                 <p className="text-xs text-white/60">
                                    Let our team pull your sizes ahead of your visit to {loc.city}.
                                 </p>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                 <div>
                                    <label htmlFor="fit-name" className="block text-[10px] font-bold uppercase tracking-wider text-white/60 mb-1.5">
                                       Your Name
                                    </label>
                                    <input
                                       id="fit-name"
                                       type="text"
                                       required
                                       placeholder="Full name"
                                       value={booking.name}
                                       onChange={(e) => setBooking({ ...booking, name: e.target.value })}
                                       className="w-full min-h-[44px] bg-[#161616] border border-white/20 px-3.5 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-[#D71920]"
                                    />
                                 </div>
                                 <div>
                                    <label htmlFor="fit-phone" className="block text-[10px] font-bold uppercase tracking-wider text-white/60 mb-1.5">
                                       Phone / WhatsApp
                                    </label>
                                    <input
                                       id="fit-phone"
                                       type="tel"
                                       required
                                       placeholder="07X XXX XXXX"
                                       value={booking.phone}
                                       onChange={(e) => setBooking({ ...booking, phone: e.target.value })}
                                       className="w-full min-h-[44px] bg-[#161616] border border-white/20 px-3.5 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-[#D71920]"
                                    />
                                 </div>
                              </div>

                              <div>
                                 <span className="block text-[10px] font-bold uppercase tracking-wider text-white/60 mb-1.5">
                                    Preferred Time
                                 </span>
                                 <div className="grid grid-cols-3 gap-2">
                                    {['Today · Morning', 'Today · Afternoon', 'Tomorrow'].map((slot) => (
                                       <button
                                          key={slot}
                                          type="button"
                                          onClick={() => setBooking({ ...booking, slot })}
                                          className={`min-h-[38px] px-2 text-[10px] font-bold uppercase tracking-wider border transition-colors ${
                                             booking.slot === slot
                                                ? 'bg-[#D71920] text-white border-[#D71920]'
                                                : 'bg-[#161616] text-white/70 border-white/15 hover:border-white/40'
                                          }`}
                                       >
                                          {slot}
                                       </button>
                                    ))}
                                 </div>
                              </div>

                              <button type="submit" className="btn-brand w-full sm:w-auto">
                                 <Sparkles size={14} /> Confirm Visit Pass
                              </button>
                           </form>
                        )}
                     </div>
                  ) : (
                     <>
                        <div className="relative flex-1 min-h-[250px] overflow-hidden">
                           <img
                              src={showroomImg}
                              alt="Latest Smart physical showroom collection"
                              loading="lazy"
                              className="w-full h-full object-cover object-center"
                           />
                           <div className="absolute inset-0 bg-gradient-to-t from-[#161616] via-transparent to-transparent" />
                           <div className="absolute bottom-4 left-4 right-4 sm:right-auto bg-[#161616]/95 border border-white/20 px-4 py-3 max-w-sm">
                              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#D71920]">
                                 {activeZone.title}
                              </p>
                              <p className="text-xs text-white/85 mt-1 leading-relaxed">
                                 {activeZone.desc}
                              </p>
                           </div>
                        </div>

                        {/* Interactive Boxed Zone Switcher */}
                        <div className="grid grid-cols-3 border-t border-white/15 divide-x divide-white/15 bg-[#161616]">
                           {loc.zones.map((zone, idx) => (
                              <button
                                 key={zone.id}
                                 type="button"
                                 onClick={() => setActiveZoneIdx(idx)}
                                 className={`px-3 py-3 text-[10px] font-bold uppercase tracking-wider text-left transition-colors ${
                                    activeZoneIdx === idx
                                       ? 'bg-[#1C1C1C] text-white border-t-2 border-t-[#D71920]'
                                       : 'text-white/50 hover:text-white'
                                 }`}
                              >
                                 {zone.label}
                              </button>
                           ))}
                        </div>
                     </>
                  )}
               </div>

               {/* Right: Structured Store Details */}
               <div className="lg:col-span-5 flex flex-col justify-between divide-y divide-white/15">
                  <div className="p-6 sm:p-8 space-y-6">
                     <div className="flex items-start gap-3.5">
                        <MapPin size={18} className="text-[#D71920] shrink-0 mt-0.5" />
                        <div className="space-y-1">
                           <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/50">Address</p>
                           <p className="text-sm font-bold text-white leading-relaxed">
                              {loc.addressLines.map((line, idx) => (
                                 <React.Fragment key={idx}>
                                    {line}
                                    {idx < loc.addressLines.length - 1 && <br />}
                                 </React.Fragment>
                              ))}
                           </p>
                        </div>
                     </div>

                     <div className="flex items-start gap-3.5">
                        <Clock size={18} className="text-[#D71920] shrink-0 mt-0.5" />
                        <div className="space-y-1">
                           <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/50">Hours</p>
                           <p className="text-sm font-semibold text-white/95">{loc.hours}</p>
                           <p className="text-xs text-white/55">{loc.note}</p>
                        </div>
                     </div>

                     <div className="flex items-start gap-3.5">
                        <Phone size={18} className="text-[#D71920] shrink-0 mt-0.5" />
                        <div className="space-y-1">
                           <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/50">Direct Line</p>
                           <div className="flex flex-col gap-1 text-sm font-semibold">
                              <a href={`tel:${loc.phone.replace(/\s+/g, '')}`} className="text-white hover:text-[#D71920] transition-colors">
                                 Store Phone: {loc.phone}
                              </a>
                              <a href="tel:0781423168" className="text-white/80 hover:text-[#D71920] transition-colors">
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
                        href={loc.directionsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-brand w-full"
                     >
                        <Navigation size={14} /> Get Directions
                     </a>
                     <a
                        href={`https://wa.me/${loc.whatsapp}`}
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
