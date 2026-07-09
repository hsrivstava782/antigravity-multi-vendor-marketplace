import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { Search, ShoppingCart, Heart, User, LogOut, ChevronDown, ShieldAlert, BarChart3 } from 'lucide-react';
import type { RootState } from '../../store/store';
import { logout } from '../../store/slices/authSlice';
import { selectCartCount } from '../../store/slices/cartSlice';

const Navbar: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);
  const cartCount = useSelector(selectCartCount);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/products?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const handleLogout = () => {
    dispatch(logout());
    setDropdownOpen(false);
    navigate('/');
  };

  return (
    <nav className="sticky top-0 z-50 glass-panel border-b border-slate-800 py-3.5 px-6 flex items-center justify-between text-slate-100">
      {/* Brand Logo */}
      <Link to="/" className="flex items-center gap-2 font-extrabold text-2xl tracking-tight bg-gradient-to-r from-indigo-400 to-cyan-400 bg-clip-text text-transparent">
        <span>ANTIGRAVITY</span>
        <span className="hidden sm:inline text-xs font-semibold px-2 py-0.5 rounded bg-brand-500/10 text-brand-400 border border-brand-500/20">5% FEE</span>
      </Link>

      {/* Search Bar */}
      <form onSubmit={handleSearchSubmit} className="hidden md:flex flex-1 max-w-lg mx-6 relative">
        <input
          type="text"
          placeholder="Search products, brands, categories..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-4 pr-10 py-1.5 rounded-full glass-input text-sm"
        />
        <button type="submit" className="absolute right-3.5 top-2.5 text-slate-400 hover:text-brand-400">
          <Search size={16} />
        </button>
      </form>

      {/* Navigation Controls */}
      <div className="flex items-center gap-5">
        <Link to="/products" className="text-sm text-slate-300 hover:text-brand-400 transition">
          Browse
        </Link>

        {isAuthenticated && user?.userType === 'buyer' && (
          <>
            {/* Wishlist */}
            <Link to="/wishlist" className="relative text-slate-300 hover:text-brand-400 transition" title="Wishlist">
              <Heart size={20} />
            </Link>

            {/* Cart */}
            <Link to="/cart" className="relative text-slate-300 hover:text-brand-400 transition" title="Shopping Cart">
              <ShoppingCart size={20} />
              {cartCount > 0 && (
                <span className="absolute -top-2.5 -right-2.5 bg-brand-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                  {cartCount}
                </span>
              )}
            </Link>
          </>
        )}

        {/* User Account Controls */}
        {isAuthenticated && user ? (
          <div className="relative">
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="flex items-center gap-1.5 text-sm font-medium hover:text-brand-400 focus:outline-none"
            >
              <div className="h-7 w-7 rounded-full bg-brand-600 flex items-center justify-center text-white text-xs font-bold uppercase">
                {user.firstName.charAt(0)}
              </div>
              <span className="max-w-[100px] truncate hidden sm:inline">{user.firstName}</span>
              <ChevronDown size={14} />
            </button>

            {dropdownOpen && (
              <div className="absolute right-0 mt-3.5 w-56 rounded-xl border border-slate-800 bg-slate-900/95 p-1.5 shadow-2xl backdrop-blur-xl">
                <div className="px-3 py-2 border-b border-slate-800/50 mb-1">
                  <p className="text-xs text-slate-400">Signed in as</p>
                  <p className="text-sm font-semibold truncate text-slate-200">{user.email}</p>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-brand-400 mt-0.5">{user.userType}</p>
                </div>

                {user.userType === 'buyer' && (
                  <>
                    <Link
                      to="/profile"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-slate-800 hover:text-white"
                    >
                      <User size={15} /> My Profile
                    </Link>
                    <Link
                      to="/orders"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-slate-800 hover:text-white"
                    >
                      <ShoppingCart size={15} /> My Orders
                    </Link>
                  </>
                )}

                {user.userType === 'seller' && (
                  <>
                    <Link
                      to="/profile"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-slate-800 hover:text-white"
                    >
                      <User size={15} /> My Profile
                    </Link>
                    <Link
                      to="/seller"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-brand-300 bg-brand-500/10 hover:bg-brand-500/20"
                    >
                      <BarChart3 size={15} /> Seller Dashboard
                    </Link>
                  </>
                )}

                {user.userType === 'admin' && (
                  <>
                    <Link
                      to="/profile"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-slate-800 hover:text-white"
                    >
                      <User size={15} /> My Profile
                    </Link>
                    <Link
                      to="/admin"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-cyan-300 bg-cyan-500/10 hover:bg-cyan-500/20"
                    >
                      <ShieldAlert size={15} /> Admin Console
                    </Link>
                  </>
                )}

                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-400 hover:bg-red-500/10"
                >
                  <LogOut size={15} /> Log Out
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <Link to="/login" className="text-sm text-slate-300 hover:text-brand-400 transition font-medium">
              Sign In
            </Link>
            <Link
              to="/register"
              className="text-xs bg-brand-600 hover:bg-brand-700 text-white font-semibold px-4 py-1.5 rounded-full transition shadow-lg shadow-brand-500/25"
            >
              Sign Up
            </Link>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
