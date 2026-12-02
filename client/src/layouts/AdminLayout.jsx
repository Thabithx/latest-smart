import React, { useState, useEffect, useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
   Home,
   Inbox,
   Tag,
   Users,
   Percent,
   BarChart3,
   Settings,
   LogOut,
   Search,
   Eye,
   Menu,
   X,
   Boxes,
   FolderKanban,
   FileText,
   HelpCircle,
   MessageSquare,
   Command
} from 'lucide-react';
import { cn } from '../utils/cn';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const QUICK_COMMANDS = [
   { label: 'Home Dashboard', to: '/admin', group: 'Pages' },
   { label: 'Orders', to: '/admin/orders', group: 'Sales' },
   { label: 'Draft Orders', to: '/admin/orders/drafts', group: 'Sales' },
   { label: 'Products Catalog', to: '/admin/products', group: 'Catalog' },
   { label: 'Inventory Editor', to: '/admin/inventory', group: 'Catalog' },
   { label: 'Collections', to: '/admin/categories', group: 'Catalog' },
   { label: 'Customers', to: '/admin/users', group: 'Audience' },
   { label: 'Discounts & Promo Codes', to: '/admin/discounts', group: 'Marketing' },
   { label: 'Analytics & Reports', to: '/admin/analytics', group: 'Insights' },
   { label: 'FAQ Content', to: '/admin/faq', group: 'Online Store' },
   { label: 'Client Inbox', to: '/admin/contact', group: 'Online Store' },
   { label: 'Store Settings', to: '/admin/settings', group: 'Configuration' },
   { label: 'View Live Storefront', to: '/', group: 'Storefront', external: true }
];

const AdminLayout = ({ children }) => {
   const location = useLocation();
   const navigate = useNavigate();
   const { logout, user, loading: authLoading } = useAuth();

   const [mobileNavOpen, setMobileNavOpen] = useState(false);
   const [searchOpen, setSearchOpen] = useState(false);
   const [searchQuery, setSearchQuery] = useState('');
   const [counts, setCounts] = useState({ unfulfilled: 0, drafts: 0 });

   useEffect(() => {
      if (!authLoading && (!user || user.role !== 'admin')) {
         navigate('/login');
      }
   }, [user, authLoading, navigate]);

   useEffect(() => {
      if (!user || user.role !== 'admin') return;
      api.get('/admin/stats?range=all')
         .then((res) => {
            const d = res.data?.data;
            if (d) {
               setCounts({
                  unfulfilled: d.fulfillmentNeededCount || 0,
                  drafts: d.draftOrdersCount || 0
               });
            }
         })
         .catch(() => {});
   }, [user, location.pathname]);

   useEffect(() => {
      const onKeyDown = (e) => {
         if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            setSearchOpen((prev) => !prev);
         } else if (e.key === 'Escape') {
            setSearchOpen(false);
         }
      };
      window.addEventListener('keydown', onKeyDown);
      return () => window.removeEventListener('keydown', onKeyDown);
   }, []);

   const handleLogout = () => {
      logout();
      navigate('/login');
   };

   const navSections = useMemo(() => [
      {
         items: [
            { to: '/admin', icon: Home, label: 'Home', exact: true },
            {
               to: '/admin/orders',
               icon: Inbox,
               label: 'Orders',
               badge: counts.unfulfilled > 0 ? counts.unfulfilled : null,
               subItems: [
                  { to: '/admin/orders/drafts', icon: FileText, label: 'Drafts', badge: counts.drafts > 0 ? counts.drafts : null }
               ]
            },
            {
               to: '/admin/products',
               icon: Tag,
               label: 'Products',
               subItems: [
                  { to: '/admin/inventory', icon: Boxes, label: 'Inventory' },
                  { to: '/admin/categories', icon: FolderKanban, label: 'Collections' }
               ]
            },
            { to: '/admin/users', icon: Users, label: 'Customers' },
            { to: '/admin/discounts', icon: Percent, label: 'Discounts' },
            { to: '/admin/analytics', icon: BarChart3, label: 'Analytics' }
         ]
      },
      {
         title: 'Online Store',
         items: [
            { to: '/admin/faq', icon: HelpCircle, label: 'Storefront FAQ' },
            { to: '/admin/contact', icon: MessageSquare, label: 'Customer Inbox' }
         ]
      }
   ], [counts]);

   const isRouteActive = (path, exact = false) => {
      if (exact) return location.pathname === path;
      if (path === '/admin/orders' && location.pathname.startsWith('/admin/orders/drafts')) return false;
      return location.pathname.startsWith(path);
   };

   const filteredCommands = QUICK_COMMANDS.filter((c) =>
      c.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.group.toLowerCase().includes(searchQuery.toLowerCase())
   );

   const sidebarMarkup = (
      <div className="flex flex-col h-full bg-[#EBEBEB] text-[#303030] select-none">
         <nav aria-label="Shopify Admin Navigation" className="flex-1 overflow-y-auto px-2.5 py-3 space-y-5">
            {navSections.map((section, sIdx) => (
               <div key={sIdx} className="space-y-0.5">
                  {section.title && (
                     <p className="px-2.5 pt-2 pb-1 text-[11px] font-semibold text-[#616161]">
                        {section.title}
                     </p>
                  )}
                  {section.items.map((item) => {
                     const Icon = item.icon;
                     const active = isRouteActive(item.to, item.exact);
                     const subActive = item.subItems?.some((s) => location.pathname.startsWith(s.to));

                     return (
                        <div key={item.to} className="space-y-0.5">
                           <Link
                              to={item.to}
                              onClick={() => setMobileNavOpen(false)}
                              className={cn(
                                 "flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[13px] font-medium transition-colors",
                                 active
                                    ? "bg-white text-[#1A1A1A] font-semibold shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                                    : "text-[#4A4A4A] hover:bg-[#E2E2E2] hover:text-[#1A1A1A]"
                              )}
                           >
                              <span className="flex items-center gap-2.5">
                                 <Icon size={16} strokeWidth={active ? 2.2 : 1.8} className={active ? "text-[#1A1A1A]" : "text-[#5C5F62]"} />
                                 <span>{item.label}</span>
                              </span>
                              {item.badge != null && (
                                 <span className="px-1.5 py-0.5 text-[11px] font-semibold rounded-full bg-[#DCDCDC] text-[#303030] leading-none">
                                    {item.badge}
                                 </span>
                              )}
                           </Link>

                           {item.subItems && (active || subActive) && (
                              <div className="ml-4 pl-3 border-l border-[#D4D4D4] space-y-0.5 pt-0.5">
                                 {item.subItems.map((sub) => {
                                    const sActive = location.pathname.startsWith(sub.to);
                                    return (
                                       <Link
                                          key={sub.to}
                                          to={sub.to}
                                          onClick={() => setMobileNavOpen(false)}
                                          className={cn(
                                             "flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[12.5px] transition-colors",
                                             sActive
                                                ? "bg-white text-[#1A1A1A] font-semibold shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
                                                : "text-[#5C5F62] hover:bg-[#E2E2E2] hover:text-[#1A1A1A]"
                                          )}
                                       >
                                          <span>{sub.label}</span>
                                          {sub.badge != null && (
                                             <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded-full bg-[#DCDCDC] text-[#303030] leading-none">
                                                {sub.badge}
                                             </span>
                                          )}
                                       </Link>
                                    );
                                 })}
                              </div>
                           )}
                        </div>
                     );
                  })}
               </div>
            ))}
         </nav>

         {/* Bottom Settings & Session */}
         <div className="p-2.5 border-t border-[#DCDCDC] space-y-1">
            <Link
               to="/admin/settings"
               onClick={() => setMobileNavOpen(false)}
               className={cn(
                  "flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition-colors",
                  location.pathname.startsWith('/admin/settings')
                     ? "bg-white text-[#1A1A1A] font-semibold shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                     : "text-[#4A4A4A] hover:bg-[#E2E2E2] hover:text-[#1A1A1A]"
               )}
            >
               <Settings size={16} strokeWidth={1.8} />
               <span>Settings</span>
            </Link>

            <button
               type="button"
               onClick={handleLogout}
               className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium text-[#616161] hover:bg-red-50 hover:text-red-700 transition-colors"
            >
               <LogOut size={16} strokeWidth={1.8} />
               <span>Sign out</span>
            </button>
         </div>
      </div>
   );

   return (
      <div className="min-h-screen flex flex-col bg-[#F1F1F1] text-[#303030] font-sans">
         {/* SHOPIFY TOP GLOBAL HEADER BAR */}
         <header className="sticky top-0 z-50 h-14 bg-[#1A1A1A] text-white px-3 sm:px-5 flex items-center justify-between gap-4 border-b border-black print:hidden">
            <div className="flex items-center gap-3 min-w-0">
               <button
                  type="button"
                  onClick={() => setMobileNavOpen((prev) => !prev)}
                  aria-label="Toggle admin navigation"
                  className="md:hidden p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/10"
               >
                  {mobileNavOpen ? <X size={20} /> : <Menu size={20} />}
               </button>

               <Link to="/admin" className="flex items-center gap-2.5 shrink-0">
                  <span className="w-7 h-7 rounded-md bg-[#D71920] text-white font-black text-xs flex items-center justify-center">
                     LS
                  </span>
                  <span className="text-sm font-semibold tracking-tight hidden sm:inline">
                     Latest Smart
                  </span>
               </Link>
            </div>

            {/* Global Command Search Bar */}
            <button
               type="button"
               onClick={() => setSearchOpen(true)}
               className="flex-1 max-w-lg h-9 px-3 rounded-lg bg-[#303030] hover:bg-[#3A3A3A] border border-white/10 flex items-center justify-between text-xs text-white/60 transition-colors"
            >
               <span className="flex items-center gap-2">
                  <Search size={14} />
                  <span>Search admin (orders, products, settings)...</span>
               </span>
               <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#1F1F1F] text-[10px] font-medium text-white/60 border border-white/10">
                  <Command size={10} /> K
               </kbd>
            </button>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
               <Link
                  to="/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#303030] hover:bg-[#3C3C3C] text-xs font-medium text-white flex items-center gap-1.5 transition-colors"
               >
                  <Eye size={14} />
                  <span className="hidden sm:inline">View Store</span>
               </Link>

               <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-white/10">
                  <div className="w-7 h-7 rounded-full bg-emerald-600 text-white text-[11px] font-bold flex items-center justify-center">
                     {(user?.name || 'A')[0].toUpperCase()}
                  </div>
                  <span className="text-xs font-medium text-white/85 max-w-[110px] truncate">
                     {user?.name || 'Admin'}
                  </span>
               </div>
            </div>
         </header>

         {/* BODY: LEFT SIDEBAR + MAIN CANVAS */}
         <div className="flex-1 flex relative">
            <aside className="hidden md:block w-60 shrink-0 border-r border-[#DCDCDC] print:hidden">
               <div className="sticky top-14 h-[calc(100vh-3.5rem)]">
                  {sidebarMarkup}
               </div>
            </aside>

            {/* Mobile Drawer */}
            {mobileNavOpen && (
               <div className="fixed inset-0 z-40 md:hidden flex">
                  <div
                     className="fixed inset-0 bg-black/50"
                     onClick={() => setMobileNavOpen(false)}
                  />
                  <aside className="relative w-64 max-w-[80vw] h-full z-50 pt-14 shadow-2xl">
                     {sidebarMarkup}
                  </aside>
               </div>
            )}

            <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 print:p-0">
               <div className="max-w-6xl mx-auto">
                  {children}
               </div>
            </main>
         </div>

         {/* SHOPIFY QUICK COMMAND PALETTE (⌘K) */}
         {searchOpen && (
            <div
               className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-[2px] flex items-start justify-center pt-16 px-4"
               onClick={() => setSearchOpen(false)}
            >
               <div
                  className="w-full max-w-lg bg-white rounded-xl border border-[#E3E3E3] shadow-2xl overflow-hidden"
                  onClick={(e) => e.stopPropagation()}
               >
                  <div className="px-4 py-3 border-b border-[#E3E3E3] flex items-center gap-3">
                     <Search size={16} className="text-[#5C5F62]" />
                     <input
                        autoFocus
                        type="text"
                        placeholder="Jump to orders, inventory, discounts..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="flex-1 text-sm text-[#303030] focus:outline-none placeholder:text-[#8C9196]"
                     />
                     <button
                        type="button"
                        onClick={() => setSearchOpen(false)}
                        className="text-xs font-medium text-[#5C5F62] hover:text-[#1A1A1A]"
                     >
                        Esc
                     </button>
                  </div>

                  <div className="max-h-80 overflow-y-auto p-2 divide-y divide-[#F1F1F1]">
                     {filteredCommands.map((cmd) => (
                        <button
                           key={cmd.to}
                           type="button"
                           onClick={() => {
                              setSearchOpen(false);
                              setSearchQuery('');
                              if (cmd.external) {
                                 window.open(cmd.to, '_blank');
                              } else {
                                 navigate(cmd.to);
                              }
                           }}
                           className="w-full px-3 py-2.5 rounded-lg hover:bg-[#F6F6F7] flex items-center justify-between text-left transition-colors"
                        >
                           <span className="text-sm font-medium text-[#303030]">{cmd.label}</span>
                           <span className="text-[11px] text-[#6D7175]">{cmd.group}</span>
                        </button>
                     ))}
                     {filteredCommands.length === 0 && (
                        <p className="p-6 text-center text-xs text-[#6D7175]">No matching admin sections.</p>
                     )}
                  </div>
               </div>
            </div>
         )}
      </div>
   );
};

export default AdminLayout;
