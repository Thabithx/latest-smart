import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import Meta from '../components/ui/Meta';

export default function NotFound() {
   return (
      <div className="min-h-[70vh] flex items-center justify-center px-4 py-16">
         <Meta title="Page not found" noindex />
         <div className="ls-glass-section max-w-lg w-full p-8 sm:p-10 text-center space-y-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#E53935]">404</p>
            <h1
               className="text-4xl sm:text-5xl uppercase leading-[0.9] text-white"
               style={{ fontFamily: "'Anton', 'Impact', sans-serif" }}
            >
               This page moved on.
            </h1>
            <p className="text-sm text-white/70">
               The link may be old or mistyped. The full Latest Smart collection is one tap away.
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-2">
               <Link to="/products" className="btn-brand">
                  Shop Collection <ArrowRight size={14} />
               </Link>
               <Link to="/" className="btn-brand-outline">
                  Home
               </Link>
            </div>
         </div>
      </div>
   );
}
