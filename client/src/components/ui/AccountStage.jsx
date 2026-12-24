import React from 'react';
import { SilkFilm } from './SilkFilm';
import { ClientCard } from './ClientCard';

/** Sign-in and register pages: the client card on silk beside the form. */
export function AccountStage({ name, children }) {
   return (
      <div className="lx-account">
         <div className="lx-account-stage">
            <SilkFilm />
            <ClientCard name={name} />
         </div>
         <div className="lx-account-form">{children}</div>
      </div>
   );
}
