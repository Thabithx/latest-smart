import React from 'react';

// Card logos drawn in code, so no image files are needed.
const VisaLogo = () => (
   <svg viewBox="0 0 48 30" className="w-10 h-[25px] sm:w-12 sm:h-[30px]" aria-label="Visa" role="img">
      <rect width="48" height="30" rx="4" fill="#1434CB" />
      <text x="24" y="20.5" textAnchor="middle" fill="#FFFFFF" fontFamily="Arial, Helvetica, sans-serif" fontSize="13" fontWeight="900" fontStyle="italic" letterSpacing="-0.3">VISA</text>
   </svg>
);

const MastercardLogo = () => (
   <svg viewBox="0 0 48 30" className="w-10 h-[25px] sm:w-12 sm:h-[30px]" aria-label="Mastercard" role="img">
      <rect width="48" height="30" rx="4" fill="#252525" />
      <circle cx="19.5" cy="15" r="8" fill="#EB001B" />
      <circle cx="28.5" cy="15" r="8" fill="#F79E1B" />
      <path d="M24 8.4a8 8 0 0 1 0 13.2a8 8 0 0 1 0-13.2z" fill="#FF5F00" />
   </svg>
);

const AmexLogo = () => (
   <svg viewBox="0 0 48 30" className="w-10 h-[25px] sm:w-12 sm:h-[30px]" aria-label="American Express" role="img">
      <rect width="48" height="30" rx="4" fill="#016FD0" />
      <text x="24" y="14" textAnchor="middle" fill="#FFFFFF" fontFamily="Arial, Helvetica, sans-serif" fontSize="9.5" fontWeight="900" letterSpacing="0.5">AM</text>
      <text x="24" y="24" textAnchor="middle" fill="#FFFFFF" fontFamily="Arial, Helvetica, sans-serif" fontSize="9.5" fontWeight="900" letterSpacing="0.5">EX</text>
   </svg>
);

export function CardLogos() {
   return (
      <span className="flex items-center gap-1.5 shrink-0">
         <VisaLogo />
         <MastercardLogo />
         <span className="hidden min-[380px]:inline-flex"><AmexLogo /></span>
         <span
            className="ls-pay-plus inline-flex items-center justify-center h-[25px] sm:h-[30px] px-1.5 rounded text-xs font-medium"
            style={{ border: '1px solid #D9D9D9', backgroundColor: '#FFFFFF', color: '#1773B0' }}
            title="Frimi and Sri Lankan bank accounts"
         >
            +2
         </span>
      </span>
   );
}

/**
 * One payment choice in the checkout's payment section: a radio row with the method's
 * name and logos, and, when chosen, a grey panel saying what happens next.
 */
export function PaymentMethodOption({ title, logos, note, selected, onSelect, first, last }) {
   return (
      <div
         className="ls-pay-option ls-keep-dark ls-keep-white overflow-hidden"
         style={{
            border: `1px solid ${selected ? '#1773B0' : '#D9D9D9'}`,
            '--ls-pay-radius': first && last ? '10px' : first ? '10px 10px 0 0' : last ? '0 0 10px 10px' : '0px',
            marginTop: first ? 0 : -1,
            position: 'relative',
            zIndex: selected ? 1 : 0,
            backgroundColor: '#FFFFFF',
            color: '#000000'
         }}
      >
         <button
            type="button"
            onClick={onSelect}
            role="radio"
            aria-checked={selected}
            className="w-full flex items-center gap-3 sm:gap-3.5 px-3.5 sm:px-4 py-4 text-left"
            style={{ backgroundColor: selected ? '#F0F5FF' : '#FFFFFF' }}
         >
            <span
               className="ls-pay-radio w-[18px] h-[18px] rounded-full flex items-center justify-center shrink-0"
               style={{
                  border: selected ? '5px solid #1773B0' : '1px solid #B3B3B3',
                  backgroundColor: '#FFFFFF'
               }}
            />
            <span className="flex-1 min-w-0 text-sm sm:text-[15px] font-semibold" style={{ color: '#000000' }}>{title}</span>
            {logos}
         </button>
         {selected && note && (
            <div
               className="px-5 py-5 text-center text-sm leading-relaxed"
               style={{ backgroundColor: '#F5F5F5', color: '#000000', borderTop: '1px solid #D9D9D9' }}
            >
               {note}
            </div>
         )}
      </div>
   );
}
