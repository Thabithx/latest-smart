import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { Layout } from './components/layout/Layout';
import ScrollToTop from './components/ScrollToTop';
import { BrandMark } from './components/ui/BrandMark';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import * as metaPixel from './utils/metaPixel';
import { useAuth } from './context/AuthContext';

// Lazy load pages
const Home = lazy(() => import('./pages/Home').then(module => ({ default: module.Home })));
const ProductList = lazy(() => import('./pages/ProductList').then(module => ({ default: module.ProductList })));
const ProductDetail = lazy(() => import('./pages/ProductDetail').then(module => ({ default: module.ProductDetail })));
const Cart = lazy(() => import('./pages/Cart').then(module => ({ default: module.Cart })));
const Checkout = lazy(() => import('./pages/Checkout').then(module => ({ default: module.Checkout })));
const Login = lazy(() => import('./pages/Login').then(module => ({ default: module.Login })));
const Register = lazy(() => import('./pages/Register').then(module => ({ default: module.Register })));
const Profile = lazy(() => import('./pages/Profile').then(module => ({ default: module.Profile })));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const PaymentSuccess = lazy(() => import('./pages/PaymentSuccess').then(module => ({ default: module.PaymentSuccess })));

// Policy Pages
const ExchangePolicy = lazy(() => import('./pages/ExchangePolicy').then(module => ({ default: module.ExchangePolicy })));
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy').then(module => ({ default: module.PrivacyPolicy })));
const RefundPolicy = lazy(() => import('./pages/RefundPolicy').then(module => ({ default: module.RefundPolicy })));
const ShippingPolicy = lazy(() => import('./pages/ShippingPolicy').then(module => ({ default: module.ShippingPolicy })));
const TermsAndConditions = lazy(() => import('./pages/TermsAndConditions').then(module => ({ default: module.TermsAndConditions })));
const ReturnPolicy = lazy(() => import('./pages/ReturnPolicy').then(module => ({ default: module.ReturnPolicy })));

// User Pages
const Contact = lazy(() => import('./pages/Contact').then(module => ({ default: module.Contact })));
const FAQ = lazy(() => import('./pages/FAQ').then(module => ({ default: module.FAQ })));
const CmsPage = lazy(() => import('./pages/CmsPage'));

// Admin Pages
const AdminLayout = lazy(() => import('./layouts/AdminLayout'));
const Dashboard = lazy(() => import('./pages/admin/Dashboard'));
const AdminNotifications = lazy(() => import('./pages/admin/AdminNotifications'));
const AdminProducts = lazy(() => import('./pages/admin/AdminProducts'));
const AdminInventory = lazy(() => import('./pages/admin/AdminInventory'));
const AdminCategories = lazy(() => import('./pages/admin/AdminCategories'));
const AdminSuppliers = lazy(() => import('./pages/admin/AdminSuppliers'));
const AdminPurchaseOrders = lazy(() => import('./pages/admin/AdminPurchaseOrders'));
const AdminGiftCards = lazy(() => import('./pages/admin/AdminGiftCards'));
const AdminOrders = lazy(() => import('./pages/admin/AdminOrders'));
const AdminDraftOrders = lazy(() => import('./pages/admin/AdminDraftOrders'));
const AdminAbandonedCheckouts = lazy(() => import('./pages/admin/AdminAbandonedCheckouts'));
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers'));
const AdminCustomerSegments = lazy(() => import('./pages/admin/AdminCustomerSegments'));
const AdminFulfilment = lazy(() => import('./pages/admin/AdminFulfilment'));
const AdminDiscounts = lazy(() => import('./pages/admin/AdminDiscounts'));
const AdminGrowth = lazy(() => import('./pages/admin/AdminGrowth'));
const AdminAnalytics = lazy(() => import('./pages/admin/AdminAnalytics'));
const AdminReports = lazy(() => import('./pages/admin/AdminReports'));
const AdminFinance = lazy(() => import('./pages/admin/AdminFinance'));
const AdminOnlineStore = lazy(() => import('./pages/admin/AdminOnlineStore'));
const AdminManagement = lazy(() => import('./pages/admin/AdminManagement'));
const AdminFAQ = lazy(() => import('./pages/admin/AdminFAQ'));
const AdminContact = lazy(() => import('./pages/admin/AdminContact'));
const AdminSettings = lazy(() => import('./pages/admin/AdminSettings'));

const Loading = () => (
  <div className="min-h-screen flex items-center justify-center bg-[#1C1C1C] text-white">
    <div className="animate-pulse">
      <BrandMark className="text-base sm:text-lg" />
    </div>
  </div>
);

import api from './services/api';

function PixelTracker() {
  const location = useLocation();
  const { user } = useAuth();

  React.useEffect(() => {
    metaPixel.init(user);
    api.get('/settings')
      .then((res) => {
        const cfgPixel = res.data?.data?.metaPixelId;
        if (cfgPixel) {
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
        <ErrorBoundary>
          <Suspense fallback={<Loading />}>
            <Routes>
            {/* Storefront E-Commerce Routes */}
            <Route path="/" element={<Layout><Home /></Layout>} />
            <Route path="/products" element={<Layout><ProductList /></Layout>} />
            <Route path="/products/:id" element={<Layout><ProductDetail /></Layout>} />
            <Route path="/cart" element={<Layout><Cart /></Layout>} />
            <Route path="/checkout" element={<Layout><Checkout /></Layout>} />
            <Route path="/payment-success" element={<Layout><PaymentSuccess /></Layout>} />
            <Route path="/login" element={<Layout><Login /></Layout>} />
            <Route path="/register" element={<Layout><Register /></Layout>} />
            <Route path="/profile" element={<Layout><Profile /></Layout>} />
            <Route path="/forgot-password" element={<Layout><ForgotPassword /></Layout>} />
            <Route path="/reset-password" element={<Layout><ResetPassword /></Layout>} />

            {/* Policy Routes */}
            <Route path="/exchange-policy" element={<Layout><ExchangePolicy /></Layout>} />
            <Route path="/privacy-policy" element={<Layout><PrivacyPolicy /></Layout>} />
            <Route path="/refund-policy" element={<Layout><RefundPolicy /></Layout>} />
            <Route path="/shipping-policy" element={<Layout><ShippingPolicy /></Layout>} />
            <Route path="/terms-and-conditions" element={<Layout><TermsAndConditions /></Layout>} />
            <Route path="/return-policy" element={<Layout><ReturnPolicy /></Layout>} />

            {/* User Pages */}
            <Route path="/contact" element={<Layout><Contact /></Layout>} />
            <Route path="/faq" element={<Layout><FAQ /></Layout>} />
            <Route path="/pages/:slug" element={<Layout><CmsPage mode="page" /></Layout>} />
            <Route path="/journal" element={<Layout><CmsPage mode="journal" /></Layout>} />
            <Route path="/journal/:slug" element={<Layout><CmsPage mode="journal" /></Layout>} />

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
        </ErrorBoundary>
      </Router>
    </MotionConfig>
  );
}

export default App;
