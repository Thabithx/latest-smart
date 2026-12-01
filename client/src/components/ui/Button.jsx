import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function Button({
   children,
   variant = 'primary',
   size = 'md',
   className,
   ...props
}) {
   const baseStyles = 'inline-flex items-center justify-center gap-2 font-bold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E53935] disabled:opacity-40 disabled:pointer-events-none uppercase tracking-[0.14em] rounded-none border';

   const variants = {
      primary: 'bg-[#E53935] text-white border-[#E53935] hover:bg-[#C62828]',
      secondary: 'bg-[#222222] text-white border-white/15 hover:border-white/40 hover:bg-[#2A2A2A]',
      outline: 'bg-transparent border-white/25 text-white hover:bg-white hover:text-[#1C1C1C]',
      ghost: 'bg-transparent text-white/80 hover:text-white hover:bg-white/5 border-transparent',
      white: 'bg-white text-[#1C1C1C] border-white hover:bg-white/90'
   };

   const sizes = {
      sm: 'min-h-[40px] px-4 text-[11px]',
      md: 'min-h-[46px] px-6 text-xs',
      lg: 'min-h-[52px] px-8 text-xs',
      icon: 'h-11 w-11',
   };

   return (
      <button
         className={twMerge(clsx(baseStyles, variants[variant], sizes[size], className))}
         {...props}
      >
         {children}
      </button>
   );
}
