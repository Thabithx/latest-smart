import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function Input({ className, label, id, ...props }) {
   const inputEl = (
      <input
         id={id}
         className={twMerge(
            clsx(
               'flex min-h-[46px] w-full rounded-none border border-white/15 bg-[#161616] px-4 py-3 text-base md:text-sm font-medium text-white transition-colors file:border-0 file:bg-transparent file:text-xs file:font-semibold placeholder:text-white/35 focus-visible:outline-none focus-visible:border-[#E53935] focus-visible:ring-1 focus-visible:ring-[#E53935] disabled:cursor-not-allowed disabled:opacity-50',
               className
            )
         )}
         {...props}
      />
   );

   if (!label) return inputEl;

   return (
      <div className="space-y-2">
         <label htmlFor={id} className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-white/70">
            {label}
         </label>
         {inputEl}
      </div>
   );
}
