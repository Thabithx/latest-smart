import React, { useState, useRef, useEffect } from 'react';
import { Search, ChevronDown, X } from 'lucide-react';
import { cn } from '../../utils/cn';

export function SearchableSelect({ options, value, onChange, placeholder, name, required, className, id }) {
   const [isOpen, setIsOpen] = useState(false);
   const [search, setSearch] = useState('');
   const containerRef = useRef(null);
   const inputRef = useRef(null);

   const filteredOptions = options.filter(option =>
      option.toLowerCase().includes(search.toLowerCase())
   );

   useEffect(() => {
      const handleClickOutside = (event) => {
         if (containerRef.current && !containerRef.current.contains(event.target)) {
            setIsOpen(false);
         }
      };
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
   }, []);

   const handleSelect = (option) => {
      onChange({ target: { name, value: option } });
      setIsOpen(false);
      setSearch('');
   };

   return (
      <div className={cn("relative w-full", className)} ref={containerRef}>
         <button
            id={id}
            type="button"
            aria-expanded={isOpen}
            onClick={() => {
               const next = !isOpen;
               setIsOpen(next);
               if (next) setTimeout(() => inputRef.current?.focus(), 60);
            }}
            className={cn(
               "flex min-h-[48px] w-full rounded-none border border-white/20 bg-[#1C1C1C] px-4 py-3 text-base md:text-sm font-medium transition-colors items-center justify-between text-left",
               isOpen && "border-[#D71920]"
            )}
         >
            <span className={cn(value ? "text-white" : "text-white/35")}>
               {value || placeholder}
            </span>
            <ChevronDown size={16} className={cn("text-white/50 transition-transform duration-200", isOpen && "rotate-180")} />
         </button>

         {isOpen && (
            <div className="absolute z-[100] w-full bg-[#161616] border border-[#D71920] border-t-0 shadow-2xl overflow-hidden">
               <div className="p-3 border-b border-white/15 flex items-center gap-2 sticky top-0 bg-[#161616]">
                  <Search size={15} className="text-white/40 shrink-0" />
                  <input
                     ref={inputRef}
                     type="text"
                     className="w-full bg-transparent text-sm font-medium text-white outline-none placeholder:text-white/35"
                     placeholder="Search city or area..."
                     value={search}
                     onChange={(e) => setSearch(e.target.value)}
                     onClick={(e) => e.stopPropagation()}
                  />
                  {search && (
                     <button
                        type="button"
                        aria-label="Clear city search"
                        className="p-1 text-white/40 hover:text-white"
                        onClick={(e) => {
                           e.stopPropagation();
                           setSearch('');
                        }}
                     >
                        <X size={14} />
                     </button>
                  )}
               </div>

               <div className="max-h-60 overflow-y-auto">
                  {filteredOptions.length > 0 ? (
                     filteredOptions.map((option) => (
                        <button
                           type="button"
                           key={option}
                           onClick={() => handleSelect(option)}
                           className={cn(
                              "w-full text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider transition-colors hover:bg-white/10 text-white/80 hover:text-white",
                              value === option && "bg-[#D71920]/15 text-white border-l-2 border-[#D71920]"
                           )}
                        >
                           {option}
                        </button>
                     ))
                  ) : (
                     <div className="px-4 py-6 text-center text-xs text-white/45">
                        No areas found
                     </div>
                  )}
               </div>
            </div>
         )}

         <input type="hidden" name={name} value={value} required={required} />
      </div>
   );
}
