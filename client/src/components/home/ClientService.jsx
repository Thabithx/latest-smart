import React from 'react';
import { Link } from 'react-router-dom';
import { advisorLink } from '../../utils/clientService';

const MAP_LINK = 'https://www.google.com/maps/search/?api=1&query=New+Bus+Stand+Near+BOC+Bank+Anuradhapura+50000+Sri+Lanka';

/** Drawings: Pearson Scott Foresman archive on Wikimedia Commons, released to the public domain. */
export function ClientService() {
   return (
      <section id="showroom" className="lx-service" aria-labelledby="lx-service-title">
         <h2 id="lx-service-title" className="lx-serif">At your service</h2>
         <div className="lx-service-row">
            <div>
               <img src="/images/service-delivery.webp" alt="" width="519" height="460" loading="lazy" decoding="async" />
               <h3 className="lx-serif">Delivered to your door</h3>
               <p>Anywhere in Sri Lanka in one to three business days. Complimentary above LKR 10,000.</p>
               <Link to="/shipping-policy">Discover more</Link>
            </div>
            <div>
               <img src="/images/service-returns.webp" alt="" width="401" height="460" loading="lazy" decoding="async" />
               <h3 className="lx-serif">Seven days to return</h3>
               <p>Send it back within seven days of delivery. No reason needed.</p>
               <Link to="/return-policy">Discover more</Link>
            </div>
            <div>
               <img src="/images/service-visit.webp" alt="" width="491" height="460" loading="lazy" decoding="async" />
               <h3 className="lx-serif">Book a private visit in store</h3>
               <p>Tell us when you are coming, and your selection will be waiting.</p>
               <a href={advisorLink('Hello Latest Smart, I would like to arrange a private visit.')} target="_blank" rel="noopener noreferrer">Arrange a visit</a>
            </div>
         </div>
         <p className="lx-address">
            New Bus Stand, near BOC Bank, Anuradhapura. Monday to Saturday, 9:30 AM to 7:30 PM. <a href={MAP_LINK} target="_blank" rel="noopener noreferrer">Directions</a>
         </p>
      </section>
   );
}
