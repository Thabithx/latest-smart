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
               "ls-opaque-surface ls-thick-border flex min-h-[48px] w-full rounded-none border-2 bg-[#161616] px-4 py-3 text-base md:text-sm font-medium transition-colors items-center justify-between text-left",
               isOpen && "!border-[#D71920]"
            )}
         >
            <span className={cn(value ? "text-white" : "text-white/45")}>
               {value || placeholder}
            </span>
            <ChevronDown size={16} className={cn("text-white/60 transition-transform duration-200", isOpen && "rotate-180")} />
         </button>

         {isOpen && (
            <div className="ls-opaque-surface absolute z-[120] w-full bg-[#161616] border-2 border-[#D71920] border-t-0 shadow-2xl overflow-hidden">
               <div className="ls-opaque-surface p-3 border-b-2 border-white/20 flex items-center gap-2 sticky top-0 bg-[#161616]">
                  <Search size={15} className="text-white/50 shrink-0" />
                  <input
                     ref={inputRef}
                     type="text"
                     className="w-full bg-transparent text-sm font-medium text-white outline-none placeholder:text-white/40"
                     placeholder="Search city or area..."
                     value={search}
                     onChange={(e) => setSearch(e.target.value)}
                     onClick={(e) => e.stopPropagation()}
                  />
                  {search && (
                     <button
                        type="button"
                        aria-label="Clear city search"
                        className="p-1 text-white/50 hover:text-white"
                        onClick={(e) => {
                           e.stopPropagation();
                           setSearch('');
                        }}
                     >
                        <X size={14} />
                     </button>
                  )}
               </div>

               <div className="ls-opaque-surface max-h-60 overflow-y-auto bg-[#161616]">
                  {filteredOptions.length > 0 ? (
                     filteredOptions.map((option) => (
                        <button
                           type="button"
                           key={option}
                           onClick={() => handleSelect(option)}
                           className={cn(
                              "w-full text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider transition-colors hover:bg-[#D71920]/15 text-white",
                              value === option && "bg-[#D71920]/20 text-white border-l-4 border-[#D71920]"
                           )}
                        >
                           {option}
                        </button>
                     ))
                  ) : (
                     <div className="px-4 py-6 text-center text-xs text-white/55">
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
