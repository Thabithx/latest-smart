import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { Layout } from './components/layout/Layout';
import ScrollToTop from './components/ScrollToTop';
import { BrandMark } from './components/ui/BrandMark';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import * as metaPixel from './utils/metaPixel';
import { useAuth } from './context/AuthContext';

// After a new deploy, an open tab may request old chunk files that no longer exist.
// Retry once, then do a single hard reload so the visitor gets the fresh build instead of a blank screen.
const CHUNK_RELOAD_KEY = 'ls_chunk_reload_at';
const lazyWithRetry = (factory) =>
  lazy(() =>
    factory().catch(
      (err) =>
        new Promise((resolve, reject) => {
          setTimeout(() => {
            factory()
              .then(resolve)
              .catch(() => {
                let last = 0;
                try { last = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || 0); } catch { /* storage blocked */ }
                if (Date.now() - last > 30000) {
                  try { sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now())); } catch { /* storage blocked */ }
                  window.location.reload();
                  return;
                }
                reject(err);
              });
          }, 600);
        })
    )
  );

// Lazy load pages
const Home = lazyWithRetry(() => import('./pages/Home').then(module => ({ default: module.Home })));
const ProductList = lazyWithRetry(() => import('./pages/ProductList').then(module => ({ default: module.ProductList })));
const ProductDetail = lazyWithRetry(() => import('./pages/ProductDetail').then(module => ({ default: module.ProductDetail })));
const Saved = lazyWithRetry(() => import('./pages/Saved').then(module => ({ default: module.Saved })));
const PostcardSend = lazyWithRetry(() => import('./pages/PostcardSend').then(module => ({ default: module.PostcardSend })));
const PostcardOpen = lazyWithRetry(() => import('./pages/PostcardOpen').then(module => ({ default: module.PostcardOpen })));
const Cart = lazyWithRetry(() => import('./pages/Cart').then(module => ({ default: module.Cart })));
const Checkout = lazyWithRetry(() => import('./pages/Checkout').then(module => ({ default: module.Checkout })));
const Login = lazyWithRetry(() => import('./pages/Login').then(module => ({ default: module.Login })));
const Register = lazyWithRetry(() => import('./pages/Register').then(module => ({ default: module.Register })));
const Profile = lazyWithRetry(() => import('./pages/Profile').then(module => ({ default: module.Profile })));
const ForgotPassword = lazyWithRetry(() => import('./pages/ForgotPassword'));
const ResetPassword = lazyWithRetry(() => import('./pages/ResetPassword'));
const PaymentSuccess = lazyWithRetry(() => import('./pages/PaymentSuccess').then(module => ({ default: module.PaymentSuccess })));

// Policy Pages
const ExchangePolicy = lazyWithRetry(() => import('./pages/ExchangePolicy').then(module => ({ default: module.ExchangePolicy })));
const PrivacyPolicy = lazyWithRetry(() => import('./pages/PrivacyPolicy').then(module => ({ default: module.PrivacyPolicy })));
const RefundPolicy = lazyWithRetry(() => import('./pages/RefundPolicy').then(module => ({ default: module.RefundPolicy })));
const DropPage = lazyWithRetry(() => import('./pages/DropPage').then(module => ({ default: module.DropPage })));
const ShippingPolicy = lazyWithRetry(() => import('./pages/ShippingPolicy').then(module => ({ default: module.ShippingPolicy })));
const TermsAndConditions = lazyWithRetry(() => import('./pages/TermsAndConditions').then(module => ({ default: module.TermsAndConditions })));
const ReturnPolicy = lazyWithRetry(() => import('./pages/ReturnPolicy').then(module => ({ default: module.ReturnPolicy })));

// User Pages
const Contact = lazyWithRetry(() => import('./pages/Contact').then(module => ({ default: module.Contact })));
const FAQ = lazyWithRetry(() => import('./pages/FAQ').then(module => ({ default: module.FAQ })));
const CmsPage = lazyWithRetry(() => import('./pages/CmsPage'));

// Admin Pages
const AdminLayout = lazyWithRetry(() => import('./layouts/AdminLayout'));
const Dashboard = lazyWithRetry(() => import('./pages/admin/Dashboard'));
const AdminNotifications = lazyWithRetry(() => import('./pages/admin/AdminNotifications'));
const AdminProducts = lazyWithRetry(() => import('./pages/admin/AdminProducts'));
const AdminLaunches = lazyWithRetry(() => import('./pages/admin/AdminLaunches'));
const AdminInventory = lazyWithRetry(() => import('./pages/admin/AdminInventory'));
const AdminCategories = lazyWithRetry(() => import('./pages/admin/AdminCategories'));
const AdminSuppliers = lazyWithRetry(() => import('./pages/admin/AdminSuppliers'));
const AdminPurchaseOrders = lazyWithRetry(() => import('./pages/admin/AdminPurchaseOrders'));
const AdminGiftCards = lazyWithRetry(() => import('./pages/admin/AdminGiftCards'));
const AdminOrders = lazyWithRetry(() => import('./pages/admin/AdminOrders'));
const AdminDraftOrders = lazyWithRetry(() => import('./pages/admin/AdminDraftOrders'));
const AdminAbandonedCheckouts = lazyWithRetry(() => import('./pages/admin/AdminAbandonedCheckouts'));
const AdminUsers = lazyWithRetry(() => import('./pages/admin/AdminUsers'));
const AdminCustomerSegments = lazyWithRetry(() => import('./pages/admin/AdminCustomerSegments'));
const AdminFulfilment = lazyWithRetry(() => import('./pages/admin/AdminFulfilment'));
const AdminDiscounts = lazyWithRetry(() => import('./pages/admin/AdminDiscounts'));
const AdminGrowth = lazyWithRetry(() => import('./pages/admin/AdminGrowth'));
const AdminAnalytics = lazyWithRetry(() => import('./pages/admin/AdminAnalytics'));
const AdminReports = lazyWithRetry(() => import('./pages/admin/AdminReports'));
const AdminFinance = lazyWithRetry(() => import('./pages/admin/AdminFinance'));
const AdminOnlineStore = lazyWithRetry(() => import('./pages/admin/AdminOnlineStore'));
const AdminManagement = lazyWithRetry(() => import('./pages/admin/AdminManagement'));
const AdminFAQ = lazyWithRetry(() => import('./pages/admin/AdminFAQ'));
const AdminContact = lazyWithRetry(() => import('./pages/admin/AdminContact'));
const AdminSettings = lazyWithRetry(() => import('./pages/admin/AdminSettings'));

const NotFound = lazyWithRetry(() => import('./pages/NotFound'));

const Loading = () => (
  <div className="min-h-screen flex items-center justify-center bg-[#1C1C1C] text-white">
    <div className="animate-pulse">
      <BrandMark className="text-base sm:text-lg" />
    </div>
  </div>
);

// Lightweight in-page placeholder so the navbar/footer stay put while a page chunk loads
const PageLoading = () => (
  <div className="min-h-[70vh] flex items-center justify-center" aria-busy="true">
    <div className="w-8 h-8 border-2 border-white/15 border-t-[#E53935] animate-spin" />
  </div>
);

// Persistent storefront shell: Navbar & Footer are mounted once, only the page swaps
function StorefrontShell() {
  const location = useLocation();
  return (
    <Layout>
      <ErrorBoundary resetKey={location.pathname}>
        <Suspense fallback={<PageLoading />}>
          <Outlet />
        </Suspense>
      </ErrorBoundary>
    </Layout>
  );
}

function RoutedErrorBoundary({ children }) {
  const location = useLocation();
  return <ErrorBoundary resetKey={location.pathname}>{children}</ErrorBoundary>;
}

import api from './services/api';

function PixelTracker() {
  const location = useLocation();
  const { user } = useAuth();

  React.useEffect(() => {
    metaPixel.init(user);
    api.get('/settings')
      .then((res) => {
        const cfgPixel = res.data?.data?.metaPixelId;
        if (cfgPixel && String(cfgPixel).trim() !== metaPixel.LEGACY_PIXEL_ID) {
          metaPixel.configurePixelId(cfgPixel);
          metaPixel.init(user, cfgPixel);
        }
      })
      .catch(() => {});
  }, [user]);

  React.useEffect(() => {
    const fullPath = `${location.pathname}${location.search || ''}`;
    metaPixel.pageview(fullPath);

    // Log visit to internal analytics (ignore admin)
    if (!location.pathname.startsWith('/admin')) {
      api.post('/analytics/log-visit', { path: location.pathname }).catch(() => {});
    }
  }, [location]);

  // Idle-prefetch main shop routes & chunks on fast connections (respect Data Saver / 2G)
  React.useEffect(() => {
    const conn = typeof navigator !== 'undefined' ? (navigator.connection || navigator.mozConnection || navigator.webkitConnection) : null;
    if (conn?.saveData || conn?.effectiveType === '2g' || conn?.effectiveType === 'slow-2g') return;
    const warm = () => {
      import('./pages/ProductList').catch(() => {});
      import('./pages/ProductDetail').catch(() => {});
    };
    const timer = window.requestIdleCallback
      ? window.requestIdleCallback(warm, { timeout: 2500 })
      : window.setTimeout(warm, 1400);
    return () => {
      if (window.cancelIdleCallback && typeof timer === 'number') window.cancelIdleCallback(timer);
      else clearTimeout(timer);
    };
  }, []);

  return null;
}

function App() {
  return (
    <MotionConfig reducedMotion="user">
      <Router>
        <PixelTracker />
        <ScrollToTop />
        <RoutedErrorBoundary>
          <Suspense fallback={<Loading />}>
            <Routes>
            <Route element={<StorefrontShell />}>
              {/* Storefront E-Commerce Routes */}
              <Route path="/" element={<Home />} />
              <Route path="/products" element={<ProductList />} />
              <Route path="/products/:id" element={<ProductDetail />} />
              <Route path="/saved" element={<Saved />} />
              <Route path="/the-riviera-drop" element={<DropPage />} />
              <Route path="/the-inheritance" element={<Navigate to="/the-riviera-drop" replace />} />
              <Route path="/postcard/:id" element={<PostcardSend />} />
              <Route path="/cart" element={<Cart />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/payment-success" element={<PaymentSuccess />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />

              {/* Policy Routes */}
              <Route path="/exchange-policy" element={<ExchangePolicy />} />
              <Route path="/privacy-policy" element={<PrivacyPolicy />} />
              <Route path="/refund-policy" element={<RefundPolicy />} />
              <Route path="/shipping-policy" element={<ShippingPolicy />} />
              <Route path="/terms-and-conditions" element={<TermsAndConditions />} />
              <Route path="/return-policy" element={<ReturnPolicy />} />

              {/* User Pages */}
              <Route path="/contact" element={<Contact />} />
              <Route path="/faq" element={<FAQ />} />
              <Route path="/pages/:slug" element={<CmsPage mode="page" />} />
              <Route path="/journal" element={<CmsPage mode="journal" />} />
              <Route path="/journal/:slug" element={<CmsPage mode="journal" />} />
              <Route path="*" element={<NotFound />} />
            </Route>

            {/* A friend's postcard fills the screen: no header or footer */}
            <Route path="/postcard" element={<PostcardOpen />} />

            {/* Admin Enterprise Routes */}
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<Dashboard />} />
              <Route path="notifications" element={<AdminNotifications />} />
              <Route path="orders" element={<AdminOrders />} />
              <Route path="orders/drafts" element={<AdminDraftOrders />} />
              <Route path="drafts" element={<AdminDraftOrders />} />
              <Route path="abandoned-checkouts" element={<AdminAbandonedCheckouts />} />
              <Route path="products" element={<AdminProducts />} />
              <Route path="categories" element={<AdminCategories />} />
              <Route path="launches" element={<AdminLaunches />} />
              <Route path="inventory" element={<AdminInventory />} />
              <Route path="purchase-orders" element={<AdminPurchaseOrders />} />
              <Route path="suppliers" element={<AdminSuppliers />} />
              <Route path="gift-cards" element={<AdminGiftCards />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="customers" element={<AdminUsers />} />
              <Route path="segments" element={<AdminCustomerSegments />} />
              <Route path="messages" element={<AdminContact />} />
              <Route path="contact" element={<AdminContact />} />
              <Route path="fulfilment/packing" element={<AdminFulfilment mode="packing" />} />
              <Route path="fulfilment/shipments" element={<AdminFulfilment mode="shipments" />} />
              <Route path="fulfilment/fadar" element={<AdminFulfilment mode="fadar" />} />
              <Route path="fulfilment/tracking" element={<AdminFulfilment mode="tracking" />} />
              <Route path="fulfilment/returns" element={<AdminFulfilment mode="returns" />} />
              <Route path="fulfilment/refunds" element={<AdminFulfilment mode="refunds" />} />
              <Route path="fulfilment/cod" element={<AdminFulfilment mode="cod" />} />
              <Route path="discounts" element={<AdminDiscounts />} />
              <Route path="marketing" element={<AdminGrowth mode="marketing" />} />
              <Route path="automations" element={<AdminGrowth mode="automations" />} />
              <Route path="analytics" element={<AdminAnalytics />} />
              <Route path="reports" element={<AdminReports />} />
              <Route path="finance/revenue" element={<AdminFinance mode="revenue" />} />
              <Route path="finance/expenses" element={<AdminFinance mode="expenses" />} />
              <Route path="finance/transactions" element={<AdminFinance mode="transactions" />} />
              <Route path="finance/supplier-payments" element={<AdminFinance mode="supplier-payments" />} />
              <Route path="finance/pnl" element={<AdminFinance mode="pnl" />} />
              <Route path="store/themes" element={<AdminOnlineStore mode="themes" />} />
              <Route path="store/pages" element={<AdminOnlineStore mode="pages" />} />
              <Route path="store/navigation" element={<AdminOnlineStore mode="navigation" />} />
              <Route path="store/blog" element={<AdminOnlineStore mode="blog" />} />
              <Route path="store/files" element={<AdminOnlineStore mode="files" />} />
              <Route path="store/seo" element={<AdminOnlineStore mode="seo" />} />
              <Route path="store/domains" element={<AdminOnlineStore mode="domains" />} />
              <Route path="faqs" element={<AdminFAQ />} />
              <Route path="faq" element={<AdminFAQ />} />
              <Route path="management/staff" element={<AdminManagement mode="staff" />} />
              <Route path="management/roles" element={<AdminManagement mode="roles" />} />
              <Route path="management/logs" element={<AdminManagement mode="logs" />} />
              <Route path="settings" element={<AdminSettings />} />
              <Route path="settings/:section" element={<AdminSettings />} />
            </Route>
          </Routes>
        </Suspense>
        </RoutedErrorBoundary>
      </Router>
    </MotionConfig>
  );
}

export default App;
