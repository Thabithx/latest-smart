import React, { useEffect, useRef, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
   Activity,
   Award,
   BarChart3,
   Bell,
   Boxes,
   CalendarRange,
   ChevronDown,
   ChevronRight,
   ClipboardList,
   CreditCard,
   ExternalLink,
   Factory,
   FileText,
   FolderKanban,
   Globe,
   Home,
   Inbox,
   Layers,
   LogOut,
   Mail,
   Menu,
   Navigation as NavIcon,
   Package,
   Palette,
   Percent,
   Receipt,
   RefreshCw,
   RotateCcw,
   Search,
   Settings as SettingsIcon,
   Shield,
   ShieldCheck,
   ShoppingBag,
   ShoppingCart,
   Sparkles,
   Store,
   Tag,
   Truck,
   Users,
   UserCheck,
   Wallet,
   Warehouse,
   X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import api from '../services/api';

const NAV_GROUPS = [
   {
      id: 'overview',
      label: 'OVERVIEW',
      items: [
         { to: '/admin', exact: true, label: 'Home', icon: Home, module: 'dashboard' },
         { to: '/admin/notifications', label: 'Notifications', icon: Bell, module: 'notifications', badgeKey: 'unreadNotifications' }
      ]
   },
   {
      id: 'sales',
      label: 'SALES',
      items: [
         { to: '/admin/orders', label: 'Orders', icon: Inbox, module: 'orders' },
         { to: '/admin/drafts', label: 'Draft Orders', icon: FileText, module: 'drafts' },
         { to: '/admin/abandoned-checkouts', label: 'Abandoned Checkouts', icon: ShoppingCart, module: 'abandoned' }
      ]
   },
   {
      id: 'catalogue',
      label: 'CATALOGUE',
      items: [
         { to: '/admin/products', label: 'Products', icon: Package, module: 'products' },
         { to: '/admin/launches', label: 'Launches', icon: CalendarRange, module: 'products' },
         { to: '/admin/categories', label: 'Collections', icon: Layers, module: 'collections' },
         { to: '/admin/inventory', label: 'Inventory', icon: Warehouse, module: 'inventory' },
         { to: '/admin/purchase-orders', label: 'Purchase Orders', icon: ClipboardList, module: 'purchase_orders' },
         { to: '/admin/suppliers', label: 'Suppliers', icon: Factory, module: 'suppliers' },
         { to: '/admin/gift-cards', label: 'Gift Cards', icon: Award, module: 'gift_cards' }
      ]
   },
   {
      id: 'customers',
      label: 'CUSTOMERS',
      items: [
         { to: '/admin/customers', label: 'All Customers', icon: Users, module: 'customers' },
         { to: '/admin/segments', label: 'Customer Segments', icon: UserCheck, module: 'segments' },
         { to: '/admin/messages', label: 'Client Inbox', icon: Mail, module: 'customers' }
      ]
   },
   {
      id: 'fulfilment',
      label: 'FULFILMENT',
      items: [
         { to: '/admin/fulfilment/packing', label: 'Packing Queue', icon: Boxes, module: 'packing' },
         { to: '/admin/fulfilment/shipments', label: 'Shipments', icon: ShoppingBag, module: 'shipments' },
         { to: '/admin/fulfilment/fadar', label: 'Fadar Courier', icon: Truck, module: 'fadar' },
         { to: '/admin/fulfilment/tracking', label: 'Tracking', icon: NavIcon, module: 'tracking' },
         { to: '/admin/fulfilment/returns', label: 'Returns & Exchanges', icon: RotateCcw, module: 'returns' },
         { to: '/admin/fulfilment/refunds', label: 'Refunds', icon: RefreshCw, module: 'refunds' },
         { to: '/admin/fulfilment/cod', label: 'COD Reconciliation', icon: Wallet, module: 'cod' }
      ]
   },
   {
      id: 'growth',
      label: 'GROWTH',
      items: [
         { to: '/admin/discounts', label: 'Discounts', icon: Percent, module: 'discounts' },
         { to: '/admin/marketing', label: 'Marketing', icon: Sparkles, module: 'marketing' },
         { to: '/admin/automations', label: 'Automations', icon: Activity, module: 'automations' }
      ]
   },
   {
      id: 'analytics',
      label: 'ANALYTICS',
      items: [
         { to: '/admin/analytics', label: 'Overview', icon: BarChart3, module: 'analytics' },
         { to: '/admin/analytics?tab=pixel', label: 'Meta Pixel & Activity', icon: Activity, module: 'analytics' },
         { to: '/admin/reports', label: 'Reports', icon: FolderKanban, module: 'reports' }
      ]
   },
   {
      id: 'finance',
      label: 'FINANCE',
      items: [
         { to: '/admin/finance/revenue', label: 'Revenue', icon: CreditCard, module: 'finance' },
         { to: '/admin/finance/expenses', label: 'Expenses', icon: Receipt, module: 'finance' },
         { to: '/admin/finance/transactions', label: 'Transactions', icon: Wallet, module: 'finance' },
         { to: '/admin/finance/supplier-payments', label: 'Supplier Payments', icon: Factory, module: 'finance' },
         { to: '/admin/finance/pnl', label: 'Profit & Loss', icon: BarChart3, module: 'finance' }
      ]
   },
   {
      id: 'online_store',
      label: 'ONLINE STORE',
      items: [
         { to: '/admin/store/themes', label: 'Themes', icon: Palette, module: 'storefront' },
         { to: '/admin/store/pages', label: 'Pages', icon: FileText, module: 'storefront' },
         { to: '/admin/store/navigation', label: 'Navigation', icon: NavIcon, module: 'storefront' },
         { to: '/admin/store/blog', label: 'Blog Posts', icon: FileText, module: 'storefront' },
         { to: '/admin/store/files', label: 'Files', icon: FolderKanban, module: 'storefront' },
         { to: '/admin/store/seo', label: 'SEO', icon: Tag, module: 'storefront' },
         { to: '/admin/store/domains', label: 'Domains', icon: Globe, module: 'storefront' },
         { to: '/admin/faqs', label: 'Storefront FAQs', icon: FileText, module: 'storefront' }
      ]
   },
   {
      id: 'management',
      label: 'MANAGEMENT',
      items: [
         { to: '/admin/management/staff', label: 'Staff', icon: Users, module: 'staff' },
         { to: '/admin/management/roles', label: 'Roles & Permissions', icon: Shield, module: 'roles' },
         { to: '/admin/management/logs', label: 'Activity Logs', icon: ShieldCheck, module: 'logs' }
      ]
   },
   {
      id: 'settings',
      label: 'SETTINGS',
      items: [
         { to: '/admin/settings/store', label: 'Store Details', icon: Store, module: 'settings' },
         { to: '/admin/settings/products', label: 'Products', icon: Package, module: 'settings' },
         { to: '/admin/settings/inventory', label: 'Inventory', icon: Warehouse, module: 'settings' },
         { to: '/admin/settings/checkout', label: 'Checkout', icon: ShoppingCart, module: 'settings' },
         { to: '/admin/settings/payments', label: 'Payments', icon: CreditCard, module: 'settings' },
         { to: '/admin/settings/shipping', label: 'Shipping and Delivery', icon: Truck, module: 'settings' },
         { to: '/admin/settings/taxes', label: 'Taxes', icon: Receipt, module: 'settings' },
         { to: '/admin/settings/accounts', label: 'Customer Accounts', icon: Users, module: 'settings' },
         { to: '/admin/settings/notifications', label: 'Notifications', icon: Bell, module: 'settings' },
         { to: '/admin/settings/markets', label: 'Markets', icon: Globe, module: 'settings' },
         { to: '/admin/settings/integrations', label: 'Integrations', icon: Sparkles, module: 'settings' },
         { to: '/admin/settings/security', label: 'Security', icon: Shield, module: 'settings' }
      ]
   }
];

export function AdminLayout({ children }) {
   const { user, logout, loading, isStaff, hasPermission } = useAuth();
   const { isDark } = useTheme();
   const navigate = useNavigate();
   const location = useLocation();

   const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
   const [searchOpen, setSearchOpen] = useState(false);
   const [searchQuery, setSearchQuery] = useState('');
   const [searchResults, setSearchResults] = useState([]);
   const [searching, setSearching] = useState(false);
   const [unreadNotifications, setUnreadNotifications] = useState(0);
   const [collapsedGroups, setCollapsedGroups] = useState({ settings: true, online_store: false });
   const searchInputRef = useRef(null);

   useEffect(() => {
      const root = document.documentElement;
      const hadDark = root.classList.contains('dark');
      root.classList.remove('dark');
      return () => {
         if (isDark && hadDark) root.classList.add('dark');
      };
   }, [isDark]);

   useEffect(() => {
      if (!loading && (!user || !isStaff)) {
         navigate(`/login?next=${encodeURIComponent(location.pathname + location.search)}`, { replace: true });
      }
   }, [user, isStaff, loading, navigate]);

   useEffect(() => {
      setMobileSidebarOpen(false);
   }, [location.pathname]);

   useEffect(() => {
      if (!user || !isStaff) return;
      api.get('/notifications')
         .then((res) => {
            const list = res.data?.data || [];
            setUnreadNotifications(list.filter((n) => !n.isRead).length);
         })
         .catch(() => {});
   }, [user, isStaff, location.pathname]);

   useEffect(() => {
      const onKey = (e) => {
         if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            setSearchOpen(true);
            setTimeout(() => searchInputRef.current?.focus(), 40);
         }
         if (e.key === 'Escape') setSearchOpen(false);
      };
      window.addEventListener('keydown', onKey);
      return () => window.removeEventListener('keydown', onKey);
   }, []);

   useEffect(() => {
      if (!searchOpen) return undefined;
      const timer = setTimeout(async () => {
         const q = searchQuery.trim();
         if (!q) {
            setSearchResults([]);
            return;
         }
         setSearching(true);
         try {
            const res = await api.get(`/enterprise/search?q=${encodeURIComponent(q)}`);
            setSearchResults(res.data?.data || []);
         } catch {
            setSearchResults([]);
         } finally {
            setSearching(false);
         }
      }, 180);
      return () => clearTimeout(timer);
   }, [searchQuery, searchOpen]);

   if (loading) {
      return (
         <div className="min-h-screen flex items-center justify-center bg-[#F1F2F4]">
            <div className="w-7 h-7 border-2 border-[#303030] border-t-transparent rounded-full animate-spin" />
         </div>
      );
   }

   if (!user || !isStaff) return null;

   const isItemActive = (item) => {
      if (item.exact) return location.pathname === item.to;
      return location.pathname === item.to || location.pathname.startsWith(`${item.to}/`);
   };

   const toggleGroup = (id) => {
      setCollapsedGroups((prev) => ({ ...prev, [id]: !prev[id] }));
   };

   const handlePickSearchResult = (res) => {
      setSearchOpen(false);
      setSearchQuery('');
      navigate(res.to || '/admin');
   };

   return (
      <div className="ls-admin-shell min-h-screen flex flex-col bg-[#F1F2F4] text-[#303030] font-sans antialiased">
         {/* Shopify Top Global Header */}
         <header className="h-[56px] bg-[#1A1A1A] text-white flex items-center justify-between px-3 sm:px-5 sticky top-0 z-50 shrink-0 shadow-sm">
            <div className="flex items-center gap-3 min-w-0">
               <button
                  type="button"
                  onClick={() => setMobileSidebarOpen((v) => !v)}
                  className="lg:hidden p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/10"
                  aria-label="Toggle Navigation"
               >
                  {mobileSidebarOpen ? <X size={19} /> : <Menu size={19} />}
               </button>

               <Link to="/admin" className="flex items-center gap-2.5 group shrink-0">
                  <div className="w-7 h-7 rounded-md bg-[#D71920] flex items-center justify-center font-black text-xs text-white tracking-tight">
                     LS
                  </div>
                  <div className="hidden sm:flex items-baseline gap-1.5">
                     <span className="text-[13.5px] font-bold tracking-tight text-white">Latest Smart</span>
                     <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-white/15 text-white/90">
                        Admin
                     </span>
                  </div>
               </Link>
            </div>

            {/* Live Global Search Button (Cmd+K) */}
            <div className="flex-1 max-w-xl mx-3">
               <button
                  type="button"
                  onClick={() => { setSearchOpen(true); setTimeout(() => searchInputRef.current?.focus(), 40); }}
                  className="w-full h-9 bg-[#303030] hover:bg-[#3A3A3A] border border-white/10 rounded-lg px-3 flex items-center justify-between text-[12.5px] text-white/75 transition-colors"
               >
                  <span className="flex items-center gap-2 truncate">
                     <Search size={14} className="text-white/55 shrink-0" />
                     <span className="truncate">Search orders, products, SKUs, customers, POs, tracking...</span>
                  </span>
                  <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-semibold bg-[#1A1A1A] text-white/60 rounded border border-white/15">
                     ⌘K
                  </kbd>
               </button>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2.5">
               <Link
                  to="/admin/notifications"
                  className="relative p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
                  title="Notifications"
               >
                  <Bell size={16} />
                  {unreadNotifications > 0 && (
                     <span className="absolute top-1 right-1 min-w-[15px] h-[15px] px-1 rounded-full bg-[#D71920] text-white text-[9px] font-bold flex items-center justify-center">
                        {unreadNotifications > 99 ? '99+' : unreadNotifications}
                     </span>
                  )}
               </Link>

               <Link
                  to="/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-[12px] font-medium text-white transition-colors"
               >
                  <span>Online Store</span>
                  <ExternalLink size={12} />
               </Link>

               <div className="flex items-center gap-2 pl-2 sm:pl-3 border-l border-white/15">
                  <div className="w-7 h-7 rounded-full bg-[#008060] text-white text-[11px] font-bold flex items-center justify-center uppercase shrink-0">
                     {(user.name || 'A')[0]}
                  </div>
                  <div className="hidden md:flex flex-col leading-tight">
                     <span className="text-[12px] font-semibold text-white truncate max-w-[120px]">{user.name}</span>
                     <span className="text-[10px] text-white/60 capitalize">{String(user.role || 'staff').replace(/_/g, ' ')}</span>
                  </div>
               </div>
            </div>
         </header>

         {/* Command Palette Search Modal */}
         {searchOpen && (
            <div
               className="fixed inset-0 z-[130] bg-black/50 backdrop-blur-[2px] flex items-start justify-center pt-16 sm:pt-20 px-4"
               onClick={() => setSearchOpen(false)}
            >
               <div
                  className="w-full max-w-2xl bg-white rounded-xl border border-[#DCDCDC] shadow-2xl overflow-hidden"
                  onClick={(e) => e.stopPropagation()}
               >
                  <div className="flex items-center gap-3 px-4 py-3 border-b border-[#EBEBEB]">
                     <Search size={16} className="text-[#737373]" />
                     <input
                        ref={searchInputRef}
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Type order #, tracking ID, customer name/phone, product title, SKU, supplier, or PO..."
                        className="w-full text-[13.5px] text-[#1A1A1A] placeholder:text-[#737373] outline-none bg-transparent"
                     />
                     <button type="button" onClick={() => setSearchOpen(false)} className="text-[11px] font-medium px-2 py-0.5 rounded border border-[#DCDCDC] text-[#616161]">
                        ESC
                     </button>
                  </div>

                  <div className="max-h-[380px] overflow-y-auto p-2 space-y-1">
                     {!searchQuery.trim() && (
                        <div className="px-3 py-4 text-[12px] text-[#616161] space-y-2">
                           <p className="font-semibold text-[#1A1A1A]">Quick Shortcuts</p>
                           <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                              {[
                                 { label: 'Create Order', to: '/admin/orders?create=1' },
                                 { label: 'Packing Queue', to: '/admin/fulfilment/packing' },
                                 { label: 'Fadar Courier', to: '/admin/fulfilment/fadar' },
                                 { label: 'Add Product', to: '/admin/products?new=1' },
                                 { label: 'Inventory Matrix', to: '/admin/inventory' },
                                 { label: 'Profit & Loss', to: '/admin/finance/pnl' }
                              ].map((s) => (
                                 <button
                                    key={s.to}
                                    type="button"
                                    onClick={() => handlePickSearchResult(s)}
                                    className="text-left px-3 py-2 rounded-lg bg-[#F5F5F5] hover:bg-[#EAEAEA] text-[#1A1A1A] font-medium text-[12px]"
                                 >
                                    {s.label}
                                 </button>
                              ))}
                           </div>
                        </div>
                     )}

                     {searching && <p className="px-3 py-4 text-[12px] text-[#616161]">Searching workspace...</p>}

                     {!searching && searchQuery.trim() && searchResults.length === 0 && (
                        <p className="px-3 py-6 text-center text-[12.5px] text-[#616161]">
                           No matching orders, products, SKUs, customers, or shipments for &ldquo;{searchQuery}&rdquo;.
                        </p>
                     )}

                     {!searching && searchResults.map((res, idx) => (
                        <button
                           key={`${res.type}-${res.id}-${idx}`}
                           type="button"
                           onClick={() => handlePickSearchResult(res)}
                           className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg hover:bg-[#F3F4F6] text-left transition-colors"
                        >
                           <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                 <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-[#E5E7EB] text-[#374151]">
                                    {res.category || res.type || 'Result'}
                                 </span>
                                 <span className="text-[13px] font-semibold text-[#1A1A1A] truncate">{res.title}</span>
                              </div>
                              <p className="text-[11.5px] text-[#616161] truncate mt-0.5">{res.subtitle}</p>
                           </div>
                           <ChevronRight size={14} className="text-[#9CA3AF] shrink-0" />
                        </button>
                     ))}
                  </div>
               </div>
            </div>
         )}

         {/* Shell Body */}
         <div className="flex-1 flex min-h-0 relative">
            {mobileSidebarOpen && (
               <div
                  className="fixed inset-0 top-[56px] z-30 bg-black/40 lg:hidden"
                  onClick={() => setMobileSidebarOpen(false)}
               />
            )}

            {/* Shopify Sidebar */}
            <aside
               className={`fixed lg:static top-[56px] bottom-0 left-0 z-40 w-[252px] bg-[#EBEBEB] border-r border-[#DCDCDC] flex flex-col justify-between transition-transform duration-200 lg:translate-x-0 shrink-0 ${
                  mobileSidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
               }`}
            >
               <div className="p-2.5 overflow-y-auto flex-1 space-y-3">
                  {NAV_GROUPS.map((group) => {
                     const visibleItems = group.items.filter((it) => hasPermission(it.module, 'view'));
                     if (visibleItems.length === 0) return null;
                     const collapsed = Boolean(collapsedGroups[group.id]);

                     return (
                        <div key={group.id}>
                           <button
                              type="button"
                              onClick={() => toggleGroup(group.id)}
                              className="w-full flex items-center justify-between px-2.5 py-1 text-[10.5px] font-bold tracking-[0.08em] text-[#616161] hover:text-[#1A1A1A]"
                           >
                              <span>{group.label}</span>
                              {collapsed ? <ChevronRight size={12} /> : <ChevronDown size={12} />}
                           </button>

                           {!collapsed && (
                              <nav className="mt-1 space-y-0.5">
                                 {visibleItems.map((item) => {
                                    const active = isItemActive(item);
                                    const Icon = item.icon;
                                    const badge = item.badgeKey === 'unreadNotifications' ? unreadNotifications : 0;
                                    return (
                                       <Link
                                          key={item.to}
                                          to={item.to}
                                          className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[12.5px] font-medium transition-all ${
                                             active
                                                ? 'bg-white text-[#1A1A1A] font-semibold shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                                                : 'text-[#4A4A4A] hover:bg-[#DFDFDF]/75 hover:text-[#1A1A1A]'
                                          }`}
                                       >
                                          <span className="flex items-center gap-2.5 min-w-0">
                                             <Icon size={15} className={active ? 'text-[#1A1A1A] shrink-0' : 'text-[#616161] shrink-0'} />
                                             <span className="truncate">{item.label}</span>
                                          </span>
                                          {badge > 0 && (
                                             <span className="ml-2 px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-[#D71920] text-white">
                                                {badge}
                                             </span>
                                          )}
                                       </Link>
                                    );
                                 })}
                              </nav>
                           )}
                        </div>
                     );
                  })}
               </div>

               <div className="p-2.5 border-t border-[#DCDCDC] bg-[#E5E5E5]/80 space-y-1.5">
                  <Link
                     to="/admin/settings/store"
                     className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[12.5px] font-medium text-[#4A4A4A] hover:bg-white/80 hover:text-[#1A1A1A]"
                  >
                     <SettingsIcon size={15} className="text-[#616161]" />
                     <span>Settings</span>
                  </Link>
                  <button
                     type="button"
                     onClick={() => {
                        logout();
                        navigate('/');
                     }}
                     className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[12.5px] font-medium text-[#991B1B] hover:bg-[#FEE2E2]/70 transition-colors"
                  >
                     <LogOut size={15} />
                     <span>Sign Out</span>
                  </button>
               </div>
            </aside>

            <main className="flex-1 min-w-0 overflow-y-auto p-3.5 sm:p-6 lg:p-7">
               <div className="max-w-[1440px] mx-auto">
                  {children || <Outlet />}
               </div>
            </main>
         </div>
      </div>
   );
}
export default AdminLayout;
