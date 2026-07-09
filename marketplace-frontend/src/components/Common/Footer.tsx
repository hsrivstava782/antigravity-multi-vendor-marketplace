import React from 'react';
import { ShoppingBag } from 'lucide-react';

const Footer: React.FC = () => {
  return (
    <footer className="bg-slate-900 border-t border-slate-800 text-slate-400 py-10 px-6 mt-auto">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8">
        {/* Info Column */}
        <div className="md:col-span-2">
          <div className="flex items-center gap-2 font-black text-white text-lg tracking-wider mb-4">
            <ShoppingBag className="text-brand-500" size={20} />
            <span>ANTIGRAVITY MARKETPLACE</span>
          </div>
          <p className="text-sm text-slate-400 max-w-sm mb-4 leading-relaxed">
            The next-generation marketplace putting power back into the hands of local merchants. By slashing standard 30% platform commissions down to just 5%, we ensure our vendors retain 95% of their hard-earned profits.
          </p>
          <div className="text-xs bg-slate-800/50 border border-slate-700/50 inline-block px-3 py-1.5 rounded-lg text-slate-300">
            Platform Commission Rate: <strong className="text-brand-400">5.0% Flat</strong>
          </div>
        </div>

        {/* Links Column */}
        <div>
          <h4 className="font-bold text-white text-sm uppercase tracking-wider mb-4">For Buyers</h4>
          <ul className="space-y-2 text-sm">
            <li><a href="/products" className="hover:text-brand-400 transition">Browse Products</a></li>
            <li><a href="/cart" className="hover:text-brand-400 transition">Shopping Cart</a></li>
            <li><a href="/orders" className="hover:text-brand-400 transition">Track Orders</a></li>
            <li><a href="/wishlist" className="hover:text-brand-400 transition">My Wishlist</a></li>
          </ul>
        </div>

        {/* Info Links Column */}
        <div>
          <h4 className="font-bold text-white text-sm uppercase tracking-wider mb-4">For Sellers</h4>
          <ul className="space-y-2 text-sm">
            <li><a href="/register?type=seller" className="hover:text-brand-400 transition">Open a Shop</a></li>
            <li><a href="/seller" className="hover:text-brand-400 transition">Seller Dashboard</a></li>
            <li><a href="#" className="hover:text-brand-400 transition">Seller Fees & Benefits</a></li>
            <li><a href="#" className="hover:text-brand-400 transition">Verification Process</a></li>
          </ul>
        </div>
      </div>
      
      <div className="max-w-7xl mx-auto border-t border-slate-800/80 mt-8 pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500">
        <span>© {new Date().getFullYear()} Antigravity Inc. All rights reserved.</span>
        <div className="flex gap-4 mt-4 sm:mt-0">
          <a href="#" className="hover:text-slate-300 transition">Privacy Policy</a>
          <a href="#" className="hover:text-slate-300 transition">Terms of Service</a>
          <a href="#" className="hover:text-slate-300 transition">Dispute Resolution</a>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
