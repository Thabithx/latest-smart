import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { SilkFilm } from '../ui/SilkFilm';
import { ClientCard } from '../ui/ClientCard';
import { clientNumber } from '../../utils/clientService';

export function PrivateClient() {
   const { user } = useAuth();

   return (
      <section className="lx-private" aria-labelledby="lx-private-title">
         <SilkFilm />
         <div className="lx-private-inner">
            <ClientCard name={user?.name} number={clientNumber(user)} />
            <div>
               <h2 id="lx-private-title" className="lx-serif">{user ? 'Your place is kept' : 'A card in your name'}</h2>
               <p>
                  {user
                     ? 'Your orders, your addresses and your advisor, always at hand.'
                     : 'Become a private client. We remember your details, follow every order with you, and greet you by name.'}
               </p>
               <Link to={user ? '/profile' : '/register'} className="lx-link">{user ? 'View my account' : 'Claim your card'}</Link>
            </div>
         </div>
      </section>
   );
}
