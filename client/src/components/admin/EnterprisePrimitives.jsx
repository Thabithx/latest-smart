import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
   ArrowLeft,
   Check,
   ChevronLeft,
   ChevronRight,
   Columns3,
   Download,
   Plus,
   RefreshCw,
   Search,
   Trash2,
   X
} from 'lucide-react';

const BADGE_TONES = {
   success: 'bg-[#CDFEE1] text-[#0C5132] border-[#A7F3D0]',
   warning: 'bg-[#FFE5B4] text-[#78350F] border-[#FDE68A]',
   attention: 'bg-[#FFF3CD] text-[#664D03] border-[#FFECB5]',
   critical: 'bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]',
   info: 'bg-[#E0F2FE] text-[#075985] border-[#BAE6FD]',
   neutral: 'bg-[#E3E3E3]/70 text-[#303030] border-[#D4D4D4]'
};

export function ShopifyBadge({ tone = 'neutral', dot = true, children, className = '' }) {
   const palette = BADGE_TONES[tone] || BADGE_TONES.neutral;
   return (
      <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${palette} ${className}`}>
         {dot && <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />}
         {children}
      </span>
   );
}

export function ShopifyCard({ title, subtitle, actions, children, className = '', bodyClassName = 'p-4 sm:p-5' }) {
   return (
      <div className={`bg-white border border-[#E3E3E3] rounded-xl shadow-[0_1px_2px_rgba(0,0,0,0.03)] ${className}`}>
         {(title || actions) && (
            <div className="px-4 sm:px-5 py-3.5 border-b border-[#EBEBEB] flex flex-wrap items-center justify-between gap-3">
               <div>
                  {title && <h2 className="text-[14px] font-semibold text-[#1A1A1A]">{title}</h2>}
                  {subtitle && <p className="text-[12px] text-[#616161] mt-0.5">{subtitle}</p>}
               </div>
               {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
            </div>
         )}
         <div className={bodyClassName}>{children}</div>
      </div>
   );
}

export function ShopifyPageHeader({ title, subtitle, backTo, badge, actions }) {
   return (
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
         <div className="flex items-start sm:items-center gap-3">
            {backTo && (
               <Link
                  to={backTo}
                  className="p-1.5 rounded-lg border border-[#DCDCDC] bg-white hover:bg-[#F5F5F5] text-[#303030] transition-colors mt-0.5 sm:mt-0"
                  title="Back"
               >
                  <ArrowLeft size={16} />
               </Link>
            )}
            <div>
               <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-[19px] sm:text-[21px] font-bold tracking-[-0.015em] text-[#1A1A1A]">{title}</h1>
                  {badge}
               </div>
               {subtitle && <p className="text-[12.5px] text-[#616161] mt-0.5">{subtitle}</p>}
            </div>
         </div>
         {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
   );
}

export function ShopifyStatCard({ label, value, subtext, delta, tone = 'neutral', to, onClick, icon: Icon }) {
   const inner = (
      <div className={`bg-white border border-[#E3E3E3] rounded-xl p-3.5 sm:p-4 transition-all ${to || onClick ? 'hover:border-[#A3A3A3] hover:shadow-sm cursor-pointer' : ''}`}>
         <div className="flex items-center justify-between gap-2">
            <span className="text-[11.5px] font-medium text-[#616161] truncate">{label}</span>
            {Icon && <Icon size={14} className="text-[#737373] shrink-0" />}
         </div>
         <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <span className="text-[18px] sm:text-[20px] font-bold tracking-[-0.02em] text-[#1A1A1A] tabular-nums">{value}</span>
            {delta !== undefined && delta !== null && (
               <span className={`text-[11px] font-semibold px-1.5 py-0.5 rounded ${Number(delta) >= 0 ? 'bg-[#CDFEE1] text-[#0C5132]' : 'bg-[#FEE2E2] text-[#991B1B]'}`}>
                  {Number(delta) >= 0 ? `+${delta}%` : `${delta}%`}
               </span>
            )}
         </div>
         {subtext && <p className={`text-[11px] mt-1 ${tone === 'critical' ? 'text-[#991B1B] font-medium' : tone === 'warning' ? 'text-[#92400E]' : 'text-[#616161]'}`}>{subtext}</p>}
      </div>
   );

   if (to) return <Link to={to} className="block">{inner}</Link>;
   if (onClick) return <button type="button" onClick={onClick} className="block text-left w-full">{inner}</button>;
   return inner;
}

export function ShopifyModal({ open, onClose, title, subtitle, maxWidth = 'max-w-xl', children, footer }) {
   useEffect(() => {
      if (!open) return undefined;
      const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
      window.addEventListener('keydown', onKey);
      return () => window.removeEventListener('keydown', onKey);
   }, [open, onClose]);

   if (!open) return null;

   return (
      <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-4 bg-black/50 backdrop-blur-[2px]">
         <div className={`w-full ${maxWidth} bg-white rounded-xl border border-[#DCDCDC] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]`}>
            <div className="px-5 py-3.5 border-b border-[#E5E5E5] flex items-center justify-between gap-3 bg-[#FAFAFA]">
               <div>
                  <h3 className="text-[15px] font-semibold text-[#1A1A1A]">{title}</h3>
                  {subtitle && <p className="text-[12px] text-[#616161] mt-0.5">{subtitle}</p>}
               </div>
               <button
                  type="button"
                  onClick={onClose}
                  className="p-1.5 rounded-lg text-[#616161] hover:text-[#1A1A1A] hover:bg-[#EAEAEA] transition-colors"
               >
                  <X size={16} />
               </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4 text-[13px] text-[#303030]">{children}</div>
            {footer && (
               <div className="px-5 py-3 border-t border-[#E5E5E5] bg-[#FAFAFA] flex flex-wrap items-center justify-end gap-2">
                  {footer}
               </div>
            )}
         </div>
      </div>
   );
}

export function ConfirmDialog({ open, onClose, onConfirm, title = 'Confirm Action', message, confirmText = 'Confirm', danger = true, loading = false }) {
   return (
      <ShopifyModal
         open={open}
         onClose={onClose}
         title={title}
         maxWidth="max-w-md"
         footer={(
            <>
               <button
                  type="button"
                  onClick={onClose}
                  disabled={loading}
                  className="px-3.5 py-2 rounded-lg border border-[#D4D4D4] bg-white text-[12.5px] font-medium text-[#303030] hover:bg-[#F5F5F5]"
               >
                  Cancel
               </button>
               <button
                  type="button"
                  onClick={onConfirm}
                  disabled={loading}
                  className={`px-4 py-2 rounded-lg text-[12.5px] font-semibold text-white transition-colors ${danger ? 'bg-[#D71920] hover:bg-[#B8141A]' : 'bg-[#1A1A1A] hover:bg-[#333333]'} disabled:opacity-50`}
               >
                  {loading ? 'Processing...' : confirmText}
               </button>
            </>
         )}
      >
         <p className="text-[13px] text-[#404040] leading-relaxed">{message}</p>
      </ShopifyModal>
   );
}

export function DataTableToolbar({
   tabs = [],
   activeTab,
   onTabChange,
   searchValue = '',
   onSearchChange,
   searchPlaceholder = 'Filter records...',
   columns = [],
   visibleColumns = null,
   onToggleColumn,
   sortOptions = [],
   sortValue = '',
   onSortChange,
   onExportCsv,
   onRefresh,
   savedViews = [],
   onSaveView,
   onSelectSavedView,
   onDeleteSavedView,
   selectedCount = 0,
   onClearSelection,
   bulkActions = null,
   extraFilters = null
}) {
   const [showCols, setShowCols] = useState(false);

   return (
      <div className="border-b border-[#E5E5E5] bg-white">
         {tabs.length > 0 && (
            <div className="px-3 pt-2.5 flex items-center gap-1 overflow-x-auto border-b border-[#EFEFEF]">
               {tabs.map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                     <button
                        key={tab.id}
                        type="button"
                        onClick={() => onTabChange?.(tab.id)}
                        className={`px-3 py-2 text-[12px] font-medium rounded-t-lg whitespace-nowrap transition-colors border-b-2 ${
                           active
                              ? 'border-[#1A1A1A] text-[#1A1A1A] font-semibold bg-[#F7F7F7]'
                              : 'border-transparent text-[#616161] hover:text-[#1A1A1A] hover:bg-[#F5F5F5]/60'
                        }`}
                     >
                        {tab.label}
                        {tab.count !== undefined && (
                           <span className={`ml-1.5 text-[10.5px] px-1.5 py-0.5 rounded-full ${active ? 'bg-[#1A1A1A] text-white' : 'bg-[#ECECEC] text-[#525252]'}`}>
                              {tab.count}
                           </span>
                        )}
                     </button>
                  );
               })}

               {savedViews.map((v) => (
                  <div key={v._id} className="inline-flex items-center gap-1 px-2 py-1 mb-1 rounded-md bg-[#EEF2FF] text-[#3730A3] text-[11px] font-medium">
                     <button type="button" onClick={() => onSelectSavedView?.(v)}>{v.name}</button>
                     {onDeleteSavedView && (
                        <button type="button" onClick={() => onDeleteSavedView(v._id)} className="opacity-60 hover:opacity-100">
                           <X size={11} />
                        </button>
                     )}
                  </div>
               ))}

               {onSaveView && (
                  <button
                     type="button"
                     onClick={onSaveView}
                     className="ml-auto mb-1 inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#525252] hover:text-[#1A1A1A] hover:bg-[#F3F3F3] rounded-md"
                  >
                     <Plus size={12} /> Save view
                  </button>
               )}
            </div>
         )}

         <div className="p-3 flex flex-wrap items-center justify-between gap-2.5">
            <div className="relative flex-1 min-w-[210px] max-w-md">
               <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#737373]" />
               <input
                  type="text"
                  value={searchValue}
                  onChange={(e) => onSearchChange?.(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full pl-8 pr-3 py-1.5 text-[12.5px] bg-[#F7F7F7] border border-[#DFDFDF] rounded-lg text-[#1A1A1A] placeholder:text-[#737373] focus:bg-white focus:border-[#1A1A1A] outline-none"
               />
            </div>

            <div className="flex flex-wrap items-center gap-2">
               {extraFilters}

               {sortOptions.length > 0 && (
                  <select
                     value={sortValue}
                     onChange={(e) => onSortChange?.(e.target.value)}
                     className="px-2.5 py-1.5 text-[12px] bg-white border border-[#DCDCDC] rounded-lg text-[#303030] outline-none"
                  >
                     {sortOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
               )}

               {columns.length > 0 && visibleColumns && (
                  <div className="relative">
                     <button
                        type="button"
                        onClick={() => setShowCols((s) => !s)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium border border-[#DCDCDC] rounded-lg bg-white text-[#303030] hover:bg-[#F5F5F5]"
                     >
                        <Columns3 size={13} /> Columns
                     </button>
                     {showCols && (
                        <div className="absolute right-0 mt-1.5 w-48 bg-white border border-[#DCDCDC] rounded-xl shadow-lg p-2 z-30 space-y-1">
                           {columns.map((c) => {
                              const checked = visibleColumns.includes(c.key);
                              return (
                                 <button
                                    key={c.key}
                                    type="button"
                                    onClick={() => onToggleColumn?.(c.key)}
                                    className="w-full flex items-center justify-between px-2 py-1.5 rounded-lg text-[12px] text-[#303030] hover:bg-[#F5F5F5]"
                                 >
                                    <span>{c.label}</span>
                                    {checked && <Check size={13} className="text-[#0C5132]" />}
                                 </button>
                              );
                           })}
                        </div>
                     )}
                  </div>
               )}

               {onExportCsv && (
                  <button
                     type="button"
                     onClick={onExportCsv}
                     className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium border border-[#DCDCDC] rounded-lg bg-white text-[#303030] hover:bg-[#F5F5F5]"
                  >
                     <Download size={13} /> Export CSV
                  </button>
               )}

               {onRefresh && (
                  <button
                     type="button"
                     onClick={onRefresh}
                     className="p-1.5 border border-[#DCDCDC] rounded-lg bg-white text-[#525252] hover:text-[#1A1A1A] hover:bg-[#F5F5F5]"
                     title="Refresh"
                  >
                     <RefreshCw size={14} />
                  </button>
               )}
            </div>
         </div>

         {selectedCount > 0 && (
            <div className="px-4 py-2 bg-[#1A1A1A] text-white flex flex-wrap items-center justify-between gap-2 text-[12px]">
               <div className="flex items-center gap-3">
                  <span className="font-semibold">{selectedCount} selected</span>
                  {onClearSelection && (
                     <button type="button" onClick={onClearSelection} className="text-white/75 hover:text-white underline text-[11.5px]">
                        Clear
                     </button>
                  )}
               </div>
               <div className="flex flex-wrap items-center gap-1.5">{bulkActions}</div>
            </div>
         )}
      </div>
   );
}

export function TablePagination({ page, totalPages, totalItems, pageSize, onPageChange, onPageSizeChange }) {
   if (!totalItems) return null;
   return (
      <div className="px-4 py-3 border-t border-[#EBEBEB] bg-[#FAFAFA] flex flex-wrap items-center justify-between gap-3 text-[12px] text-[#616161]">
         <div className="flex items-center gap-2">
            <span>Showing page {page} of {Math.max(1, totalPages)} ({totalItems} records)</span>
            {onPageSizeChange && (
               <select
                  value={pageSize}
                  onChange={(e) => onPageSizeChange(Number(e.target.value))}
                  className="px-2 py-1 border border-[#DCDCDC] rounded bg-white text-[#1A1A1A] text-[11.5px]"
               >
                  {[10, 20, 50, 100].map((s) => <option key={s} value={s}>{s} / page</option>)}
               </select>
            )}
         </div>
         <div className="flex items-center gap-1.5">
            <button
               type="button"
               disabled={page <= 1}
               onClick={() => onPageChange(page - 1)}
               className="p-1.5 rounded-lg border border-[#DCDCDC] bg-white disabled:opacity-40 hover:bg-[#F5F5F5]"
            >
               <ChevronLeft size={14} />
            </button>
            <button
               type="button"
               disabled={page >= totalPages}
               onClick={() => onPageChange(page + 1)}
               className="p-1.5 rounded-lg border border-[#DCDCDC] bg-white disabled:opacity-40 hover:bg-[#F5F5F5]"
            >
               <ChevronRight size={14} />
            </button>
         </div>
      </div>
   );
}

export function ShopifyEmptyState({ title = 'No records found', description = 'Try clearing your filters or creating a new record.', action }) {
   return (
      <div className="py-12 px-4 text-center">
         <p className="text-[14px] font-semibold text-[#1A1A1A]">{title}</p>
         <p className="text-[12.5px] text-[#616161] mt-1 max-w-md mx-auto">{description}</p>
         {action && <div className="mt-4">{action}</div>}
      </div>
   );
}

export function ActionDeleteButton({ onClick, title = 'Delete' }) {
   return (
      <button
         type="button"
         onClick={onClick}
         title={title}
         className="p-1.5 rounded-lg text-[#737373] hover:text-[#991B1B] hover:bg-[#FEE2E2]/70 transition-colors"
      >
         <Trash2 size={14} />
      </button>
   );
}
