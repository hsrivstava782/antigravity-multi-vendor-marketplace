import React from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { Provider } from 'react-redux';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import store from './store/store';
import Navbar from './components/Common/Navbar';
import Footer from './components/Common/Footer';
import ProtectedRoute from './components/Auth/ProtectedRoute';
import { useSelector } from 'react-redux';
import type { RootState } from './store/store';
import { useSocket } from './hooks/useSocket';

// Pages
import Home from './pages/Home';
import ProductListing from './pages/ProductListing';
import ProductDetail from './pages/ProductDetail';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Orders from './pages/Orders';
import UserProfile from './pages/UserProfile';
import Wishlist from './pages/Wishlist';
import SellerDashboard from './pages/SellerDashboard';
import AdminDashboard from './pages/AdminDashboard';
import NotFound from './pages/NotFound';

// Auth page wrappers
const LoginPage: React.FC = () => (
  <div className="min-h-screen flex items-center justify-center py-12 px-4 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-950/30 via-slate-950 to-slate-950">
    <LoginForm />
  </div>
);

const RegisterPage: React.FC = () => (
  <div className="min-h-screen flex items-center justify-center py-12 px-4 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-950/30 via-slate-950 to-slate-950">
    <RegisterForm />
  </div>
);

import LoginForm from './components/Auth/LoginForm';
import RegisterForm from './components/Auth/RegisterForm';

// Inner App with socket access to Redux user state
const AppInner: React.FC = () => {
  const { user } = useSelector((state: RootState) => state.auth);
  useSocket(user?.id); // Connects socket and joins user room for live notifications

  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<Home />} />
          <Route path="/products" element={<ProductListing />} />
          <Route path="/products/:productId" element={<ProductDetail />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Buyer Protected Routes */}
          <Route path="/cart" element={
            <ProtectedRoute allowedRoles={['buyer', 'admin']}>
              <Cart />
            </ProtectedRoute>
          } />
          <Route path="/checkout" element={
            <ProtectedRoute allowedRoles={['buyer']}>
              <Checkout />
            </ProtectedRoute>
          } />
          <Route path="/orders" element={
            <ProtectedRoute allowedRoles={['buyer', 'admin']}>
              <Orders />
            </ProtectedRoute>
          } />
          <Route path="/orders/:orderId" element={
            <ProtectedRoute allowedRoles={['buyer', 'seller', 'admin']}>
              <Orders />
            </ProtectedRoute>
          } />
          <Route path="/profile" element={
            <ProtectedRoute allowedRoles={['buyer', 'seller', 'admin']}>
              <UserProfile />
            </ProtectedRoute>
          } />
          <Route path="/wishlist" element={
            <ProtectedRoute allowedRoles={['buyer']}>
              <Wishlist />
            </ProtectedRoute>
          } />

          {/* Seller Protected Routes */}
          <Route path="/seller" element={
            <ProtectedRoute allowedRoles={['seller', 'admin']}>
              <SellerDashboard />
            </ProtectedRoute>
          } />
          <Route path="/seller/*" element={
            <ProtectedRoute allowedRoles={['seller', 'admin']}>
              <SellerDashboard />
            </ProtectedRoute>
          } />

          {/* Admin Protected Routes */}
          <Route path="/admin" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminDashboard />
            </ProtectedRoute>
          } />
          <Route path="/admin/*" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminDashboard />
            </ProtectedRoute>
          } />

          {/* 404 */}
          <Route path="*" element={<NotFound />} />
        </Routes>

        {/* Hide footer on dashboard pages */}
        <FooterWrapper />
      </div>

      <ToastContainer
        position="top-right"
        autoClose={4000}
        theme="dark"
        toastStyle={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12 }}
      />
    </BrowserRouter>
  );
};

const FooterWrapper: React.FC = () => {
  const location = useLocation();
  const isDashboard = location.pathname.startsWith('/seller') || location.pathname.startsWith('/admin');
  if (isDashboard) return null;
  return <Footer />;
};

const App: React.FC = () => (
  <Provider store={store}>
    <AppInner />
  </Provider>
);

export default App;
