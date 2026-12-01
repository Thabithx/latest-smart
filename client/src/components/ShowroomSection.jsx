import React, { useState } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { MapPin, Clock, Phone, Navigation, MessageCircle, Check, ArrowRight } from 'lucide-react';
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
      note: 'Same-day pickup, full size try-on, & complimentary fitting advice',
      phone: '076 480 0541',
      whatsapp: '94781423168',
      coordinates: '8.3340° N, 80.4095° E',
      directionsUrl: 'https://www.google.com/maps/search/?api=1&query=New+Bus+Stand+Near+BOC+Bank+Anuradhapura+50000+Sri+Lanka',
      mapEmbedUrl: 'https://www.openstreetmap.org/export/embed.html?bbox=80.3985%2C8.3260%2C80.4205%2C8.3420&layer=mapnik&marker=8.3340%2C80.4095',
      zones: [
         { id: 'rack', label: '01 · Studio Rack', title: 'Complete Archive', desc: 'Try heavyweight tees, overshirts, fleece hoodies, and outerwear in person.' },
         { id: 'pickup', label: '02 · Express Counter', title: 'Same-Day Pickup', desc: 'Order online and collect your packed pieces straight from the showroom desk.' },
         { id: 'tailor', label: '03 · Fit Bar', title: 'Tailored Sizing Help', desc: 'Exact chest, shoulder, and length guidance from our in-store team.' }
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
      note: 'Free delivery over LKR 10,000 · Cash on Delivery & Koko Pay',
      phone: '078 142 3168',
      whatsapp: '94781423168',
      coordinates: 'COLOMBO · KANDY · GALLE',
      directionsUrl: 'https://www.google.com/maps/search/?api=1&query=New+Bus+Stand+Near+BOC+Bank+Anuradhapura+50000+Sri+Lanka',
      mapEmbedUrl: 'https://www.openstreetmap.org/export/embed.html?bbox=79.5%2C6.0%2C81.9%2C9.8&layer=mapnik&marker=8.3340%2C80.4095',
      zones: [
         { id: 'courier', label: '01 · Same-Day Pack', title: '2:00 PM Cut-Off', desc: 'Orders confirmed before 2:00 PM leave our Anuradhapura studio the same day.' },
         { id: 'cod', label: '02 · Doorstep Pay', title: 'Cash on Delivery', desc: 'Pay at your doorstep anywhere in Sri Lanka or split in 3 with Koko Pay.' },
         { id: 'exchange', label: '03 · Easy Exchange', title: '7-Day Size Swap', desc: 'Effortless courier size swaps arranged directly through WhatsApp.' }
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
      <section id="showroom" className="max-w-7xl mx-auto px-4 sm:px-8 py-16 sm:py-24 border-t border-white/10">
         <div className="border border-white/10 bg-[#181818]">
            {/* Minimal Architectural Header */}
            <div className="px-6 sm:px-8 py-6 border-b border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-5 bg-[#1C1C1C]">
               <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/45 mb-1.5">
                     Physical Showroom
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                     Visit <span className="text-[#D71920]">L</span>atest Smart
                  </h2>
               </div>

               {/* View Switcher */}
               <div className="flex items-center gap-1 border border-white/10 bg-[#181818] p-1 self-start lg:self-auto">
                  {[
                     { id: 'showroom', label: 'Showroom' },
                     { id: 'map', label: 'Live Map' },
                     { id: 'book', label: 'Book Fitting' }
                  ].map((tab) => {
                     const isActive = activeTab === tab.id;
                     return (
                        <button
                           key={tab.id}
                           type="button"
                           onClick={() => setActiveTab(tab.id)}
                           className={`relative px-4 min-h-[36px] text-xs font-medium tracking-wide transition-colors ${
                              isActive ? 'text-white' : 'text-white/50 hover:text-white/85'
                           }`}
                        >
                           {isActive && (
                              <Motion.span
                                 layoutId="showroomActiveTabBg"
                                 transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                                 className="absolute inset-0 bg-[#1C1C1C] border border-white/15"
                              />
                           )}
                           <span className="relative z-10">{tab.label}</span>
                        </button>
                     );
                  })}
               </div>
            </div>

            {/* Minimal Location Selector Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 border-b border-white/10 divide-y sm:divide-y-0 sm:divide-x divide-white/10">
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
                        className={`px-6 sm:px-8 py-5 text-left flex items-center justify-between gap-4 transition-colors ${
                           isSelected ? 'bg-[#1F1F1F]' : 'bg-[#181818] hover:bg-[#1C1C1C]'
                        }`}
                     >
                        <div className="flex items-center gap-4 min-w-0">
                           <span
                              className={`text-[11px] font-semibold px-2.5 py-1 border transition-colors ${
                                 isSelected
                                    ? 'bg-white text-[#1C1C1C] border-white'
                                    : 'bg-transparent text-white/45 border-white/15'
                              }`}
                           >
                              {item.code}
                           </span>
                           <div className="min-w-0">
                              <p className="text-sm sm:text-base font-semibold text-white truncate">{item.city}</p>
                              <p className="text-[11px] text-white/45 truncate mt-0.5">{item.badge}</p>
                           </div>
                        </div>
                        <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-white/35 hidden md:block">
                           {item.coordinates}
                        </span>
                     </button>
                  );
               })}
            </div>

            {/* Boxed Split Content */}
            <div className="grid grid-cols-1 lg:grid-cols-12">
               {/* Left: Interactive Visual / Map / Fitting Reservation */}
               <div className="lg:col-span-7 border-b lg:border-b-0 lg:border-r border-white/10 bg-[#181818] min-h-[360px] sm:min-h-[430px] flex flex-col">
                  <AnimatePresence mode="wait">
                     {activeTab === 'map' ? (
                        <Motion.div
                           key={`map-${loc.id}`}
                           initial={{ opacity: 0 }}
                           animate={{ opacity: 1 }}
                           exit={{ opacity: 0 }}
                           transition={{ duration: 0.2 }}
                           className="flex-1 flex flex-col min-h-[360px] sm:min-h-[430px]"
                        >
                           <iframe
                              title={`${loc.city} Showroom Map`}
                              src={loc.mapEmbedUrl}
                              loading="lazy"
                              className="w-full flex-1 min-h-[360px] sm:min-h-[430px] border-0 grayscale contrast-125 invert-[0.9] hue-rotate-180"
                           />
                        </Motion.div>
                     ) : activeTab === 'book' ? (
                        <Motion.div
                           key={`book-${loc.id}`}
                           initial={{ opacity: 0, y: 6 }}
                           animate={{ opacity: 1, y: 0 }}
                           exit={{ opacity: 0, y: -6 }}
                           transition={{ duration: 0.2 }}
                           className="p-6 sm:p-10 flex-1 flex flex-col justify-center"
                        >
                           {bookedCode ? (
                              <div className="border border-white/15 bg-[#1C1C1C] p-6 sm:p-8 space-y-4 max-w-md">
                                 <div className="flex items-center gap-2 text-white">
                                    <Check size={16} className="text-[#D71920]" />
                                    <span className="text-xs font-semibold uppercase tracking-[0.16em]">Fitting Reserved</span>
                                 </div>
                                 <h3 className="text-2xl font-bold text-white tracking-tight">Pass {bookedCode}</h3>
                                 <p className="text-xs text-white/65 leading-relaxed">
                                    Present this code at <span className="text-white font-medium">{loc.city} ({booking.slot})</span> for direct fitting assistance.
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
                              <form onSubmit={handleBookSubmit} className="space-y-5 max-w-md">
                                 <div className="space-y-1">
                                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/45">
                                       In-Store Fitting
                                    </p>
                                    <h3 className="text-xl font-bold text-white">Reserve a Try-On Session</h3>
                                    <p className="text-xs text-white/55">
                                       We will prepare your sizes ahead of your visit to {loc.city}.
                                    </p>
                                 </div>

                                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                       <label htmlFor="fit-name" className="block text-[10px] font-semibold uppercase tracking-wider text-white/50 mb-1.5">
                                          Your Name
                                       </label>
                                       <input
                                          id="fit-name"
                                          type="text"
                                          required
                                          placeholder="Full name"
                                          value={booking.name}
                                          onChange={(e) => setBooking({ ...booking, name: e.target.value })}
                                          className="w-full min-h-[42px] bg-[#1C1C1C] border border-white/15 px-3.5 text-xs text-white placeholder:text-white/30 focus:outline-none focus:border-white/45"
                                       />
                                    </div>
                                    <div>
                                       <label htmlFor="fit-phone" className="block text-[10px] font-semibold uppercase tracking-wider text-white/50 mb-1.5">
                                          Phone / WhatsApp
                                       </label>
                                       <input
                                          id="fit-phone"
                                          type="tel"
                                          required
                                          placeholder="07X XXX XXXX"
                                          value={booking.phone}
                                          onChange={(e) => setBooking({ ...booking, phone: e.target.value })}
                                          className="w-full min-h-[42px] bg-[#1C1C1C] border border-white/15 px-3.5 text-xs text-white placeholder:text-white/30 focus:outline-none focus:border-white/45"
                                       />
                                    </div>
                                 </div>

                                 <div>
                                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-white/50 mb-1.5">
                                       Preferred Time
                                    </span>
                                    <div className="grid grid-cols-3 gap-2">
                                       {['Today · Morning', 'Today · Afternoon', 'Tomorrow'].map((slot) => (
                                          <button
                                             key={slot}
                                             type="button"
                                             onClick={() => setBooking({ ...booking, slot })}
                                             className={`min-h-[38px] px-2 text-[10px] font-medium border transition-colors ${
                                                booking.slot === slot
                                                   ? 'bg-white text-[#1C1C1C] border-white'
                                                   : 'bg-[#1C1C1C] text-white/65 border-white/10 hover:border-white/30'
                                             }`}
                                          >
                                             {slot}
                                          </button>
                                       ))}
                                    </div>
                                 </div>

                                 <button type="submit" className="btn-brand w-full sm:w-auto">
                                    Confirm Visit Pass <ArrowRight size={14} />
                                 </button>
                              </form>
                           )}
                        </Motion.div>
                     ) : (
                        <Motion.div
                           key={`showroom-${loc.id}`}
                           initial={{ opacity: 0 }}
                           animate={{ opacity: 1 }}
                           exit={{ opacity: 0 }}
                           transition={{ duration: 0.2 }}
                           className="flex-1 flex flex-col justify-between"
                        >
                           <div className="relative h-64 sm:h-72 bg-[#141414] overflow-hidden border-b border-white/10">
                              <img
                                 src={showroomImg}
                                 alt="Latest Smart physical showroom collection"
                                 loading="lazy"
                                 className="w-full h-full object-cover object-center"
                              />
                           </div>

                           {/* Clean Boxed Zone Caption & Switcher (Zero Gradients) */}
                           <div className="p-5 sm:p-6 bg-[#1C1C1C] border-b border-white/10 flex-1 flex flex-col justify-center">
                              <AnimatePresence mode="wait">
                                 <Motion.div
                                    key={`${loc.id}-${activeZone.id}`}
                                    initial={{ opacity: 0, y: 4 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -4 }}
                                    transition={{ duration: 0.18 }}
                                 >
                                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D71920]">
                                       {activeZone.title}
                                    </p>
                                    <p className="text-sm text-white/75 mt-1.5 leading-relaxed">
                                       {activeZone.desc}
                                    </p>
                                 </Motion.div>
                              </AnimatePresence>
                           </div>

                           <div className="grid grid-cols-3 divide-x divide-white/10 bg-[#181818]">
                              {loc.zones.map((zone, idx) => (
                                 <button
                                    key={zone.id}
                                    type="button"
                                    onClick={() => setActiveZoneIdx(idx)}
                                    className={`px-3 sm:px-4 py-3.5 text-[10px] font-semibold uppercase tracking-wider text-left transition-colors border-t-2 ${
                                       activeZoneIdx === idx
                                          ? 'bg-[#1C1C1C] text-white border-t-[#D71920]'
                                          : 'text-white/45 border-t-transparent hover:text-white/80'
                                    }`}
                                 >
                                    {zone.label}
                                 </button>
                              ))}
                           </div>
                        </Motion.div>
                     )}
                  </AnimatePresence>
               </div>

               {/* Right: Structured Store Details */}
               <div className="lg:col-span-5 flex flex-col justify-between divide-y divide-white/10 bg-[#181818]">
                  <div className="p-6 sm:p-8 space-y-6">
                     <div className="flex items-start gap-3.5">
                        <MapPin size={17} className="text-white/50 shrink-0 mt-0.5" />
                        <div className="space-y-1">
                           <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/45">Address</p>
                           <p className="text-sm font-medium text-white leading-relaxed">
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
                        <Clock size={17} className="text-white/50 shrink-0 mt-0.5" />
                        <div className="space-y-1">
                           <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/45">Hours</p>
                           <p className="text-sm font-medium text-white/90">{loc.hours}</p>
                           <p className="text-xs text-white/50">{loc.note}</p>
                        </div>
                     </div>

                     <div className="flex items-start gap-3.5">
                        <Phone size={17} className="text-white/50 shrink-0 mt-0.5" />
                        <div className="space-y-1">
                           <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/45">Direct Contact</p>
                           <div className="flex flex-col gap-1 text-sm">
                              <a href={`tel:${loc.phone.replace(/\s+/g, '')}`} className="text-white hover:text-white/75 transition-colors">
                                 Store: {loc.phone}
                              </a>
                              <a href="tel:0781423168" className="text-white/75 hover:text-white transition-colors">
                                 WhatsApp: 078 142 3168
                              </a>
                           </div>
                        </div>
                     </div>
                  </div>

                  <div className="p-6 sm:p-8 bg-[#1C1C1C] grid grid-cols-1 sm:grid-cols-2 gap-3">
                     <a
                        href={loc.directionsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-brand w-full"
                     >
                        <Navigation size={14} /> Directions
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
