import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Monitor, Shirt, Home as HomeIcon, Sparkles, Trophy, BookOpen, AlertCircle, ArrowRight } from 'lucide-react';
import api from '../services/api';
import LoadingSpinner from '../components/Common/LoadingSpinner';

const HOME_CATEGORIES = [
  { value: 'electronics', label: 'Electronics', icon: Monitor, color: 'from-blue-500 to-indigo-500' },
  { value: 'fashion', label: 'Fashion', icon: Shirt, color: 'from-pink-500 to-rose-500' },
  { value: 'home', label: 'Home & Living', icon: HomeIcon, color: 'from-green-500 to-emerald-500' },
  { value: 'beauty', label: 'Beauty & Health', icon: Sparkles, color: 'from-purple-500 to-violet-500' },
  { value: 'sports', label: 'Sports & Outdoors', icon: Trophy, color: 'from-orange-500 to-amber-500' },
  { value: 'books', label: 'Books & Stationery', icon: BookOpen, color: 'from-cyan-500 to-sky-500' }
];

const Home: React.FC = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTopProducts = async () => {
      try {
        const res = await api.get('/products?limit=4');
        if (res.data.success) {
          setProducts(res.data.products);
        }
      } catch (err) {
        console.error('Error fetching home products:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchTopProducts();
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/products?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <div className="flex-grow pb-16">
      {/* Hero Header Section */}
      <section className="relative px-6 py-20 md:py-28 flex flex-col items-center justify-center text-center overflow-hidden border-b border-slate-800/50 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-950/45 via-slate-950 to-slate-950">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#020617_1px,transparent_1px),linear-gradient(to_bottom,#020617_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-20 pointer-events-none"></div>
        
        {/* Glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[500px] h-[250px] bg-brand-500/20 rounded-full blur-[120px] pointer-events-none animate-float"></div>

        <div className="max-w-3xl relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-500/10 text-brand-400 text-xs font-semibold border border-brand-500/25 mb-6">
            <AlertCircle size={13} />
            <span>Sellers Keep 95% of Sales • Platform Commission cut to 5%</span>
          </div>

          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-white mb-6 leading-[1.15]">
            Buy Direct. Support Local.<br />
            <span className="bg-gradient-to-r from-indigo-400 via-brand-400 to-cyan-400 bg-clip-text text-transparent">
              Save 25% on Vendor Fees.
            </span>
          </h1>

          <p className="text-slate-400 text-base md:text-lg max-w-xl mx-auto mb-8 leading-relaxed">
            Welcome to Antigravity—a decentralized-feel multi-vendor market. Traditional platforms take 30% of vendor profits. We only charge 5%, giving sellers more and saving you money.
          </p>

          {/* Search bar */}
          <form onSubmit={handleSearchSubmit} className="max-w-lg mx-auto flex gap-2 w-full p-1.5 rounded-full bg-slate-900 border border-slate-800 focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-500/15 transition duration-200">
            <input
              type="text"
              placeholder="What are you looking for today? (e.g. Smartwatch)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 bg-transparent px-4 py-2 border-none outline-none text-slate-100 text-sm md:text-base placeholder-slate-500"
            />
            <button
              type="submit"
              className="bg-brand-600 hover:bg-brand-700 text-white p-2.5 md:p-3 rounded-full transition flex items-center justify-center"
            >
              <Search size={18} />
            </button>
          </form>
        </div>
      </section>

      {/* Categories Grid */}
      <section className="max-w-7xl mx-auto px-6 mt-16">
        <h2 className="text-2xl font-bold text-white mb-6 tracking-tight">Explore Categories</h2>
        <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
          {HOME_CATEGORIES.map((cat) => {
            const IconComponent = cat.icon;
            return (
              <Link
                key={cat.value}
                to={`/products?category=${cat.value}`}
                className="group relative rounded-2xl p-5 border border-slate-800/80 bg-slate-900/40 text-center hover:bg-slate-900/70 hover:border-brand-500/30 transition duration-300 flex flex-col items-center justify-center overflow-hidden"
              >
                <div className={`h-12 w-12 rounded-xl bg-gradient-to-br ${cat.color} flex items-center justify-center text-white mb-4 group-hover:scale-110 transition duration-300`}>
                  <IconComponent size={20} />
                </div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-300 group-hover:text-white transition">
                  {cat.label}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Featured Products */}
      <section className="max-w-7xl mx-auto px-6 mt-20">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold text-white tracking-tight">Featured Products</h2>
            <p className="text-xs text-slate-400 mt-1">High-quality listings direct from our verified sellers</p>
          </div>
          <Link
            to="/products"
            className="text-xs font-bold text-brand-400 hover:text-brand-300 flex items-center gap-1 group"
          >
            Browse All <ArrowRight size={14} className="group-hover:translate-x-1 transition" />
          </Link>
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : products.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
            {products.map((p) => (
              <div
                key={p._id}
                className="group rounded-2xl overflow-hidden border border-slate-800 bg-slate-900/40 hover:bg-slate-900/70 hover:border-brand-500/30 transition duration-300 flex flex-col"
              >
                {/* Product Image */}
                <Link to={`/products/${p._id}`} className="aspect-square relative overflow-hidden bg-slate-950">
                  <img
                    src={p.images[0]}
                    alt={p.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  />
                  {p.pricing.discount > 0 && (
                    <span className="absolute top-3 left-3 bg-red-500 text-white text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider">
                      Save {p.pricing.discount}%
                    </span>
                  )}
                </Link>

                {/* Product Info */}
                <div className="p-4 flex flex-col flex-grow">
                  <span className="text-[10px] text-slate-500 uppercase tracking-widest font-black mb-1">
                    {p.category}
                  </span>
                  
                  <Link
                    to={`/products/${p._id}`}
                    className="font-bold text-sm text-slate-200 group-hover:text-white line-clamp-1 mb-2 hover:underline transition"
                  >
                    {p.name}
                  </Link>

                  {/* Seller Shop */}
                  <span className="text-xs text-slate-400 mb-4 truncate">
                    Shop: <span className="text-slate-300 font-semibold">{p.seller?.sellerProfile?.shopName}</span>
                  </span>

                  {/* Pricing and Button */}
                  <div className="mt-auto pt-3 border-t border-slate-800/80 flex items-center justify-between">
                    <div>
                      {p.pricing.discount > 0 && (
                        <p className="text-[10px] text-slate-500 line-through">${p.pricing.basePrice}</p>
                      )}
                      <p className="text-base font-extrabold text-brand-400">${p.pricing.finalPrice}</p>
                    </div>

                    <Link
                      to={`/products/${p._id}`}
                      className="text-xs font-semibold px-3.5 py-1.5 rounded-lg border border-slate-800 bg-slate-950 hover:bg-slate-800 hover:text-white transition"
                    >
                      View
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 border border-dashed border-slate-800 rounded-2xl bg-slate-950/30">
            <p className="text-sm text-slate-400 font-medium">No featured products available.</p>
          </div>
        )}
      </section>

      {/* Trust Banner (5% Commission Value Prop) */}
      <section className="max-w-7xl mx-auto px-6 mt-20">
        <div className="rounded-3xl bg-gradient-to-r from-brand-900/60 to-indigo-950/60 border border-brand-500/20 p-8 md:p-12 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="max-w-xl">
            <h3 className="text-xl md:text-3xl font-extrabold text-white mb-3 tracking-tight">
              Are you a merchant? Sell for just 5%.
            </h3>
            <p className="text-slate-300 text-sm leading-relaxed mb-4">
              Break free from Amazon and eBay's 15% - 30% listing margins. Antigravity takes a flat 5.0% commission fee, ensuring you hold onto 95.0% of your customer sales. Receive fast payments, verify your profile, and start selling in hours.
            </p>
            <div className="flex gap-6 text-xs text-slate-400">
              <div>
                <span className="block text-lg font-extrabold text-brand-400">95%</span>
                <span>Revenue Kept</span>
              </div>
              <div className="border-l border-slate-800 pl-6">
                <span className="block text-lg font-extrabold text-brand-400">5%</span>
                <span>Flat Commission</span>
              </div>
              <div className="border-l border-slate-800 pl-6">
                <span className="block text-lg font-extrabold text-brand-400">24h</span>
                <span>Payout Term</span>
              </div>
            </div>
          </div>
          <Link
            to="/register"
            className="whitespace-nowrap bg-white hover:bg-slate-100 text-slate-950 font-extrabold px-6 py-3 rounded-xl transition shadow-xl shadow-brand-500/10 flex items-center gap-1.5"
          >
            Start Selling <ArrowRight size={16} />
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Home;
