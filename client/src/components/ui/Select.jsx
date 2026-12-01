import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { ChevronDown } from 'lucide-react';

export function Select({ className, options, placeholder, ...props }) {
   return (
      <div className="relative w-full">
         <select
            className={twMerge(
               clsx(
                  'flex min-h-[46px] w-full rounded-none border border-white/15 bg-[#161616] px-4 py-3 pr-10 text-base md:text-sm font-medium text-white transition-colors focus-visible:outline-none focus-visible:border-[#E53935] appearance-none cursor-pointer disabled:cursor-not-allowed disabled:opacity-50',
                  className
               )
            )}
            {...props}
         >
            <option value="" disabled className="text-white/40 bg-[#161616]">
               {placeholder || "Select an option"}
            </option>
            {options.map((option) => (
               <option key={option} value={option} className="text-white bg-[#161616]">
                  {option}
               </option>
            ))}
         </select>
         <div className="absolute inset-y-0 right-3.5 flex items-center pointer-events-none text-white/50">
            <ChevronDown size={16} />
         </div>
      </div>
   );
}
