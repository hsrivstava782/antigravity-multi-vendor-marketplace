import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingCart, Trash2, Star, AlertCircle, ExternalLink, Tag } from 'lucide-react';
import { toast } from 'react-toastify';
import api from '../services/api';
import LoadingSpinner from '../components/Common/LoadingSpinner';

interface WishlistProduct {
  _id: string;
  name: string;
  images: string[];
  pricing: {
    basePrice: number;
    discount: number;
    finalPrice: number;
  };
  rating: number;
  reviewCount: number;
  status: string;
  seller?: {
    sellerProfile?: { shopName?: string };
  };
}

interface WishlistItem {
  _id: string;
  product: WishlistProduct;
  addedAt: string;
}

const Wishlist: React.FC = () => {
  const [wishlistItems, setWishlistItems] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [addingToCartId, setAddingToCartId] = useState<string | null>(null);

  useEffect(() => {
    fetchWishlist();
  }, []);

  const fetchWishlist = async () => {
    setLoading(true);
    try {
      const res = await api.get('/users/wishlist');
      if (res.data.success) {
        setWishlistItems(res.data.wishlist?.items || []);
      }
    } catch {
      toast.error('Failed to load wishlist');
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (productId: string) => {
    setRemovingId(productId);
    try {
      const res = await api.delete(`/users/wishlist/remove/${productId}`);
      if (res.data.success) {
        setWishlistItems(res.data.wishlist?.items || []);
        toast.success('Removed from wishlist');
      }
    } catch {
      toast.error('Failed to remove item');
    } finally {
      setRemovingId(null);
    }
  };

  const handleAddToCart = async (product: WishlistProduct) => {
    setAddingToCartId(product._id);
    try {
      const res = await api.post('/cart/add', { productId: product._id, quantity: 1 });
      if (res.data.success) {
        toast.success(`${product.name} added to cart!`);
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to add to cart');
    } finally {
      setAddingToCartId(null);
    }
  };

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        size={12}
        className={i < Math.floor(rating) ? 'text-amber-400 fill-amber-400' : 'text-slate-600'}
      />
    ));
  };

  return (
    <div className="flex-grow min-h-screen bg-slate-950 py-10 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <Heart size={24} className="text-pink-500" />
              My Wishlist
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              {wishlistItems.length} {wishlistItems.length === 1 ? 'item' : 'items'} saved
            </p>
          </div>
          {wishlistItems.length > 0 && (
            <Link
              to="/products"
              className="text-sm text-brand-400 hover:text-brand-300 flex items-center gap-1.5 transition"
            >
              Continue Shopping <ExternalLink size={13} />
            </Link>
          )}
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex justify-center py-20">
            <LoadingSpinner />
          </div>
        ) : wishlistItems.length === 0 ? (
          <div className="text-center py-24">
            <div className="relative inline-block mb-6">
              <div className="absolute inset-0 bg-pink-500/20 rounded-full blur-2xl" />
              <div className="relative h-24 w-24 mx-auto rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center">
                <Heart size={40} className="text-slate-700" />
              </div>
            </div>
            <h2 className="text-xl font-semibold text-white mb-2">Your wishlist is empty</h2>
            <p className="text-slate-400 text-sm max-w-sm mx-auto mb-8">
              Save products you love by clicking the heart icon on any product page.
              They'll appear here for easy access later.
            </p>
            <Link
              to="/products"
              className="inline-flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white font-semibold px-6 py-3 rounded-xl text-sm transition shadow-lg shadow-brand-500/25"
            >
              Explore Products
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {wishlistItems.map((item) => {
              const product = item.product;
              if (!product) return null;

              const isUnavailable = product.status !== 'active';

              return (
                <div
                  key={item._id}
                  className={`glass-panel rounded-2xl overflow-hidden flex flex-col group transition-all duration-300 hover:border-slate-700 ${
                    isUnavailable ? 'opacity-60' : ''
                  }`}
                >
                  {/* Product Image */}
                  <div className="relative overflow-hidden aspect-square bg-slate-900">
                    {product.images?.[0] ? (
                      <img
                        src={product.images[0]}
                        alt={product.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <AlertCircle size={32} className="text-slate-700" />
                      </div>
                    )}

                    {/* Discount Badge */}
                    {product.pricing.discount > 0 && (
                      <div className="absolute top-2 left-2 bg-rose-500/90 text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 backdrop-blur-sm">
                        <Tag size={9} />
                        {product.pricing.discount}% OFF
                      </div>
                    )}

                    {/* Out of Stock Overlay */}
                    {isUnavailable && (
                      <div className="absolute inset-0 bg-slate-950/70 flex items-center justify-center">
                        <span className="text-xs font-bold text-slate-300 bg-slate-800 px-3 py-1.5 rounded-full">
                          Unavailable
                        </span>
                      </div>
                    )}

                    {/* Remove Button */}
                    <button
                      onClick={() => handleRemove(product._id)}
                      disabled={removingId === product._id}
                      className="absolute top-2 right-2 h-8 w-8 flex items-center justify-center rounded-full bg-slate-950/80 text-slate-400 hover:text-rose-400 hover:bg-rose-500/20 transition opacity-0 group-hover:opacity-100"
                      title="Remove from wishlist"
                    >
                      {removingId === product._id ? (
                        <div className="h-3 w-3 border-2 border-slate-400 border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <Trash2 size={13} />
                      )}
                    </button>
                  </div>

                  {/* Product Info */}
                  <div className="p-4 flex flex-col flex-1">
                    <Link
                      to={`/products/${product._id}`}
                      className="text-sm font-semibold text-white hover:text-brand-300 transition line-clamp-2 leading-snug mb-1"
                    >
                      {product.name}
                    </Link>

                    {/* Rating */}
                    {product.rating > 0 && (
                      <div className="flex items-center gap-1.5 mb-2">
                        <div className="flex">{renderStars(product.rating)}</div>
                        <span className="text-xs text-slate-400">
                          {product.rating.toFixed(1)} ({product.reviewCount})
                        </span>
                      </div>
                    )}

                    {/* Price */}
                    <div className="flex items-baseline gap-2 mt-auto pt-3">
                      <span className="text-lg font-bold text-white">
                        ₹{product.pricing.finalPrice.toLocaleString()}
                      </span>
                      {product.pricing.discount > 0 && (
                        <span className="text-xs text-slate-500 line-through">
                          ₹{product.pricing.basePrice.toLocaleString()}
                        </span>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="mt-3 flex gap-2">
                      <button
                        onClick={() => handleAddToCart(product)}
                        disabled={isUnavailable || addingToCartId === product._id}
                        className="flex-1 flex items-center justify-center gap-1.5 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-xs py-2.5 rounded-lg transition"
                      >
                        {addingToCartId === product._id ? (
                          <div className="h-3 w-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <ShoppingCart size={13} />
                        )}
                        {addingToCartId === product._id ? 'Adding...' : 'Add to Cart'}
                      </button>
                      <button
                        onClick={() => handleRemove(product._id)}
                        disabled={removingId === product._id}
                        title="Remove from wishlist"
                        className="px-3 py-2.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 transition"
                      >
                        <Heart size={13} className="fill-rose-500 text-rose-500" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Info Banner */}
        {wishlistItems.length > 0 && (
          <div className="mt-8 p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex items-start gap-3">
            <AlertCircle size={16} className="text-brand-400 mt-0.5 shrink-0" />
            <p className="text-xs text-slate-400 leading-relaxed">
              Items in your wishlist are not reserved. Prices and availability may change. 
              Add to cart when you're ready to purchase to secure your items.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Wishlist;
