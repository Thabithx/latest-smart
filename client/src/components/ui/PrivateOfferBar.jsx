import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { advisorLink } from '../../utils/clientService';

/** One quiet service line at the top of every page. Signed-in clients are greeted by name. */
export function PrivateOfferBar() {
   const { user } = useAuth();
   const firstName = String(user?.name || '').trim().split(/\s+/)[0];

   return (
      <div className="lx-bar">
         {firstName && <span className="lx-serif">Welcome back, {firstName}.</span>}
         <a href={advisorLink()} target="_blank" rel="noopener noreferrer">
            Speak with your personal advisor
         </a>
      </div>
   );
}
