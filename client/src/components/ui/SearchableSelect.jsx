import React, { useState, useRef, useEffect, useId, useMemo } from 'react';
import { Search, ChevronDown, X, Check } from 'lucide-react';
import { cn } from '../../utils/cn';

/**
 * Fully opaque searchable city/area selector with pointer-safe touch/mouse selection
 * and keyboard navigation across light (white), crimson, and dark storefront themes.
 */
export function SearchableSelect({ options = [], value = '', onChange, placeholder, name, required, className, id }) {
   const [isOpen, setIsOpen] = useState(false);
   const [search, setSearch] = useState('');
   const [highlightedIndex, setHighlightedIndex] = useState(0);
   const containerRef = useRef(null);
   const triggerRef = useRef(null);
   const inputRef = useRef(null);
   const listRef = useRef(null);
   const generatedId = useId();
   const listboxId = id ? `${id}-listbox` : `${generatedId}-listbox`;

   const filteredOptions = useMemo(() => {
      const q = search.trim().toLowerCase();
      if (!q) return options;
      const starts = [];
      const contains = [];
      for (const option of options) {
         const lower = option.toLowerCase();
         if (lower.startsWith(q)) starts.push(option);
         else if (lower.includes(q)) contains.push(option);
      }
      return [...starts, ...contains];
   }, [options, search]);

   useEffect(() => {
      const handlePointerOutside = (event) => {
         if (containerRef.current && !containerRef.current.contains(event.target)) {
            setIsOpen(false);
         }
      };
      document.addEventListener('pointerdown', handlePointerOutside, true);
      return () => document.removeEventListener('pointerdown', handlePointerOutside, true);
   }, []);

   useEffect(() => {
      if (!isOpen) return;
      const timer = setTimeout(() => {
         inputRef.current?.focus({ preventScroll: true });
      }, 30);
      return () => clearTimeout(timer);
   }, [isOpen]);

   const activeIndex = highlightedIndex < filteredOptions.length ? highlightedIndex : 0;

   const openMenu = () => {
      const idx = value ? filteredOptions.indexOf(value) : 0;
      setHighlightedIndex(idx >= 0 ? idx : 0);
      setIsOpen(true);
   };

   const handleSelect = (option) => {
      if (!option) return;
      onChange?.({ target: { name, value: option } });
      setIsOpen(false);
      setSearch('');
      setHighlightedIndex(0);
      triggerRef.current?.focus();
   };

   const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
         e.preventDefault();
         setIsOpen(false);
         triggerRef.current?.focus();
         return;
      }
      if (!isOpen) {
         if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openMenu();
         }
         return;
      }
      if (e.key === 'ArrowDown') {
         e.preventDefault();
         setHighlightedIndex((prev) => Math.min((prev < filteredOptions.length ? prev : 0) + 1, Math.max(0, filteredOptions.length - 1)));
      } else if (e.key === 'ArrowUp') {
         e.preventDefault();
         setHighlightedIndex((prev) => Math.max((prev < filteredOptions.length ? prev : 0) - 1, 0));
      } else if (e.key === 'Enter') {
         e.preventDefault();
         const target = filteredOptions[activeIndex] || filteredOptions[0];
         if (target) handleSelect(target);
      }
   };

   return (
      <div
         ref={containerRef}
         onKeyDown={handleKeyDown}
         className={cn("relative w-full", isOpen && "z-[140]", className)}
      >
         <button
            ref={triggerRef}
            id={id}
            type="button"
            role="combobox"
            aria-haspopup="listbox"
            aria-expanded={isOpen}
            aria-controls={listboxId}
            aria-required={required ? 'true' : undefined}
            onClick={() => (isOpen ? setIsOpen(false) : openMenu())}
            className={cn(
               "ls-opaque-surface flex min-h-[48px] w-full rounded-none border border-white/20 bg-[#161616] px-4 py-3 text-base md:text-sm font-medium transition-colors items-center justify-between text-left",
               isOpen && "border-[#D71920]"
            )}
         >
            <span className={cn(value ? "text-white font-semibold" : "text-white/45")}>
               {value || placeholder}
            </span>
            <ChevronDown size={16} className={cn("text-white/60 shrink-0 transition-transform duration-200", isOpen && "rotate-180")} />
         </button>

         {isOpen && (
            <div className="ls-opaque-surface absolute left-0 right-0 top-full z-[140] w-full bg-[#161616] border border-[#D71920] border-t-0 shadow-2xl overflow-hidden">
               <div className="ls-opaque-surface p-3 border-b border-white/15 flex items-center gap-2 sticky top-0 bg-[#161616] z-10">
                  <Search size={15} className="text-white/50 shrink-0" />
                  <input
                     ref={inputRef}
                     type="text"
                     autoComplete="off"
                     autoCorrect="off"
                     spellCheck={false}
                     aria-label="Filter city or area"
                     className="w-full bg-transparent text-base md:text-sm font-medium text-white outline-none placeholder:text-white/40"
                     placeholder="Type city or area..."
                     value={search}
                     onChange={(e) => {
                        setSearch(e.target.value);
                        setHighlightedIndex(0);
                     }}
                     onClick={(e) => e.stopPropagation()}
                  />
                  {search && (
                     <button
                        type="button"
                        aria-label="Clear city search"
                        className="p-1.5 text-white/50 hover:text-white"
                        onClick={(e) => {
                           e.stopPropagation();
                           setSearch('');
                           setHighlightedIndex(0);
                           inputRef.current?.focus();
                        }}
                     >
                        <X size={14} />
                     </button>
                  )}
               </div>

               <div
                  ref={listRef}
                  id={listboxId}
                  role="listbox"
                  aria-label="Available Sri Lankan cities"
                  className="ls-opaque-surface max-h-64 overflow-y-auto overscroll-contain bg-[#161616] divide-y divide-white/5"
               >
                  {filteredOptions.length > 0 ? (
                     filteredOptions.map((option, idx) => {
                        const isSelected = value === option;
                        const isHighlighted = activeIndex === idx;
                        return (
                           <button
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              key={option}
                              onMouseDown={(e) => e.preventDefault()}
                              onMouseEnter={() => setHighlightedIndex(idx)}
                              onClick={(e) => {
                                 e.stopPropagation();
                                 handleSelect(option);
                              }}
                              className={cn(
                                 "w-full min-h-[44px] text-left px-4 py-2.5 text-xs font-semibold uppercase tracking-wider transition-colors flex items-center justify-between gap-2 text-white cursor-pointer",
                                 isHighlighted && "bg-[#D71920]/12",
                                 isSelected && "bg-[#D71920]/20 text-white border-l-2 border-[#D71920]"
                              )}
                           >
                              <span>{option}</span>
                              {isSelected && <Check size={14} className="text-[#D71920] shrink-0" />}
                           </button>
                        );
                     })
                  ) : (
                     <div className="px-4 py-6 text-center text-xs text-white/55">
                        No cities found matching &ldquo;{search}&rdquo;
                     </div>
                  )}
               </div>
            </div>
         )}

         <input type="hidden" name={name} value={value || ''} />
      </div>
   );
}
