import React, { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, Star, ShoppingCart, Heart, ChevronDown, X } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import api from '../services/api';
import { cartStart, cartSuccess, cartFail } from '../store/slices/cartSlice';
import type { RootState } from '../store/store';
import LoadingSpinner from '../components/Common/LoadingSpinner';
import { CATEGORIES, ORDER_STATUS_LABELS } from '../utils/constants';

const SORT_OPTIONS = [
  { value: '-createdAt', label: 'Newest First' },
  { value: 'pricing.finalPrice', label: 'Price: Low to High' },
  { value: '-pricing.finalPrice', label: 'Price: High to Low' },
  { value: '-rating', label: 'Highest Rated' },
  { value: '-reviewCount', label: 'Most Reviews' }
];

const ProductListing: React.FC = () => {
  const dispatch = useDispatch();
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState<any[]>([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Filter state
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'all');
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [sortBy, setSortBy] = useState('-createdAt');
  const [page, setPage] = useState(1);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params: any = { page, limit: 12, sortBy };
      if (search) params.search = search;
      if (category && category !== 'all') params.category = category;
      if (minPrice) params.minPrice = minPrice;
      if (maxPrice) params.maxPrice = maxPrice;

      const res = await api.get('/products', { params });
      if (res.data.success) {
        setProducts(res.data.products);
        setPagination(res.data.pagination);
      }
    } catch (err) {
      console.error('Error fetching products:', err);
    } finally {
      setLoading(false);
    }
  }, [page, search, category, minPrice, maxPrice, sortBy]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const handleAddToCart = async (productId: string, e: React.MouseEvent) => {
    e.preventDefault();
    if (!isAuthenticated || user?.userType !== 'buyer') {
      toast.error('Please log in as a buyer to add items to cart');
      return;
    }
    dispatch(cartStart());
    try {
      const res = await api.post('/cart/add', { productId, quantity: 1 });
      if (res.data.success) {
        dispatch(cartSuccess(res.data.cart.items));
        toast.success('Added to cart!');
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Could not add to cart';
      dispatch(cartFail(msg));
      toast.error(msg);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchProducts();
  };

  const StarRating = ({ rating, count }: { rating: number; count: number }) => (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map(s => (
        <Star key={s} size={11} className={s <= Math.round(rating) ? 'text-amber-400 fill-amber-400' : 'text-slate-600'} />
      ))}
      <span className="text-[10px] text-slate-500 ml-1">({count})</span>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 flex gap-6">
      {/* Sidebar Filters */}
      <aside className={`${filtersOpen ? 'block' : 'hidden'} md:block w-56 shrink-0`}>
        <div className="glass-card rounded-2xl p-5 border border-slate-800 sticky top-24">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-bold text-sm uppercase tracking-wider text-slate-300">Filters</h3>
            <button onClick={() => { setCategory('all'); setMinPrice(''); setMaxPrice(''); setSearch(''); setPage(1); }} className="text-[10px] text-brand-400 hover:text-brand-300">Reset All</button>
          </div>

          {/* Category */}
          <div className="mb-5">
            <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-2 block">Category</label>
            <div className="space-y-1">
              {CATEGORIES.map(cat => (
                <button
                  key={cat.value}
                  onClick={() => { setCategory(cat.value); setPage(1); }}
                  className={`w-full text-left text-xs px-3 py-1.5 rounded-lg transition ${category === cat.value ? 'bg-brand-600/20 text-brand-300 font-semibold' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'}`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Price Range */}
          <div className="mb-4">
            <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-2 block">Price Range</label>
            <div className="flex gap-2">
              <input type="number" placeholder="Min" value={minPrice} onChange={e => setMinPrice(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg text-xs glass-input" />
              <input type="number" placeholder="Max" value={maxPrice} onChange={e => setMaxPrice(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg text-xs glass-input" />
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0">
        {/* Search & Sort Bar */}
        <div className="flex flex-wrap gap-3 mb-6 items-center">
          <form onSubmit={handleSearch} className="flex-1 flex gap-2 min-w-0">
            <div className="relative flex-1 min-w-0">
              <Search size={14} className="absolute left-3 top-3 text-slate-500" />
              <input
                type="text"
                placeholder="Search products..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-8 pr-4 py-2 rounded-xl glass-input text-sm"
              />
            </div>
            <button type="submit" className="bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 rounded-xl text-sm font-semibold transition">Search</button>
          </form>

          <button onClick={() => setFiltersOpen(!filtersOpen)} className="md:hidden flex items-center gap-1.5 text-xs border border-slate-700 px-3 py-2 rounded-xl text-slate-300">
            <SlidersHorizontal size={14} /> Filters
          </button>

          <select
            value={sortBy}
            onChange={e => { setSortBy(e.target.value); setPage(1); }}
            className="px-3 py-2 rounded-xl glass-input text-xs"
          >
            {SORT_OPTIONS.map(opt => (
              <option key={opt.value} value={opt.value} className="bg-slate-900">{opt.label}</option>
            ))}
          </select>
        </div>

        {/* Results Count */}
        <p className="text-xs text-slate-400 mb-4">
          Showing <span className="font-bold text-slate-200">{products.length}</span> of <span className="font-bold text-slate-200">{pagination.total}</span> products
          {category !== 'all' && <span> in <span className="text-brand-400 font-bold capitalize">{category}</span></span>}
        </p>

        {loading ? (
          <LoadingSpinner />
        ) : products.length === 0 ? (
          <div className="text-center py-20 border border-dashed border-slate-800 rounded-2xl">
            <p className="text-slate-400 text-sm">No products found matching your criteria.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {products.map((p) => (
              <div key={p._id} className="group rounded-2xl overflow-hidden border border-slate-800 bg-slate-900/40 hover:border-brand-500/30 hover:bg-slate-900/70 transition duration-300 flex flex-col">
                <Link to={`/products/${p._id}`} className="aspect-square relative overflow-hidden bg-slate-950">
                  <img src={p.images[0]} alt={p.name} className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
                  {p.pricing.discount > 0 && (
                    <span className="absolute top-2 left-2 bg-red-500 text-white text-[10px] font-black px-1.5 py-0.5 rounded-md">-{p.pricing.discount}%</span>
                  )}
                </Link>

                <div className="p-4 flex flex-col flex-grow">
                  <span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mb-1">{p.category}</span>
                  <Link to={`/products/${p._id}`} className="font-bold text-sm text-slate-200 hover:text-brand-400 line-clamp-2 mb-2 transition">{p.name}</Link>
                  <StarRating rating={p.rating} count={p.reviewCount} />
                  <span className="text-[10px] text-slate-500 mt-1 mb-3">{p.seller?.sellerProfile?.shopName || 'Unknown Seller'}</span>

                  <div className="mt-auto pt-3 border-t border-slate-800/60 flex items-center justify-between gap-2">
                    <div>
                      {p.pricing.discount > 0 && <p className="text-[10px] text-slate-500 line-through">${p.pricing.basePrice}</p>}
                      <p className="font-extrabold text-brand-400">${p.pricing.finalPrice}</p>
                    </div>
                    <button
                      onClick={(e) => handleAddToCart(p._id, e)}
                      className="p-2 rounded-lg border border-slate-700 hover:border-brand-500 hover:bg-brand-600 hover:text-white text-slate-400 transition"
                      title="Add to Cart"
                    >
                      <ShoppingCart size={15} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {pagination.pages > 1 && (
          <div className="flex justify-center gap-2 mt-10">
            {Array.from({ length: pagination.pages }, (_, i) => i + 1).map(p => (
              <button
                key={p}
                onClick={() => setPage(p)}
                className={`w-9 h-9 rounded-lg text-sm font-semibold transition ${page === p ? 'bg-brand-600 text-white' : 'border border-slate-700 text-slate-400 hover:border-brand-500 hover:text-white'}`}
              >
                {p}
              </button>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default ProductListing;
