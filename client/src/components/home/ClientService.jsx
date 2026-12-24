import React from 'react';
import { advisorLink } from '../../utils/clientService';

const MAP_LINK = 'https://www.google.com/maps/search/?api=1&query=New+Bus+Stand+Near+BOC+Bank+Anuradhapura+50000+Sri+Lanka';

export function ClientService() {
   return (
      <section id="showroom" className="lx-service" aria-labelledby="lx-service-title">
         <div className="lx-service-figure">
            <img src="/images/hero/campaign-linen.webp" alt="Natural linen trousers with a rope drawstring" width="896" height="1200" loading="lazy" decoding="async" />
         </div>
         <div className="lx-service-copy">
            <h2 id="lx-service-title" className="lx-serif">At your service</h2>
            <dl>
               <div>
                  <dt className="lx-serif">A personal advisor</dt>
                  <dd>Sizing, styling or a second opinion, from a person who knows every piece. <a href={advisorLink()} target="_blank" rel="noopener noreferrer">Begin a conversation</a></dd>
               </div>
               <div>
                  <dt className="lx-serif">A private visit</dt>
                  <dd>Tell us when you are coming, and your selection will be waiting. <a href={advisorLink('Hello Latest Smart, I would like to arrange a private visit.')} target="_blank" rel="noopener noreferrer">Arrange a visit</a></dd>
               </div>
               <div>
                  <dt className="lx-serif">Delivered to your door</dt>
                  <dd>Anywhere in Sri Lanka in one to three business days. Complimentary above LKR 10,000.</dd>
               </div>
               <div>
                  <dt className="lx-serif">Time to be certain</dt>
                  <dd>Return it within seven days of delivery. No reason needed.</dd>
               </div>
            </dl>
            <p className="lx-address">
               New Bus Stand, near BOC Bank, Anuradhapura. Monday to Saturday, 9:30 AM to 7:30 PM. <a href={MAP_LINK} target="_blank" rel="noopener noreferrer">Directions</a>
            </p>
         </div>
      </section>
   );
}
