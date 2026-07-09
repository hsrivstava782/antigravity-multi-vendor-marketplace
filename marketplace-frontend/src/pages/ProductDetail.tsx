import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ShoppingCart, Heart, Star, ChevronLeft, ChevronRight, Package, Shield, Truck, Store, CheckCircle } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import api from '../services/api';
import { cartStart, cartSuccess, cartFail } from '../store/slices/cartSlice';
import type { RootState } from '../store/store';
import LoadingSpinner from '../components/Common/LoadingSpinner';

const ProductDetail: React.FC = () => {
  const { productId } = useParams<{ productId: string }>();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);

  const [product, setProduct] = useState<any>(null);
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [addingToCart, setAddingToCart] = useState(false);
  const [inWishlist, setInWishlist] = useState(false);
  const [togglingWishlist, setTogglingWishlist] = useState(false);

  useEffect(() => {
    const fetchProduct = async () => {
      setLoading(true);
      try {
        const requests: Promise<any>[] = [
          api.get(`/products/${productId}`),
          api.get(`/reviews/product/${productId}?limit=5`)
        ];
        if (isAuthenticated && user?.userType === 'buyer') {
          requests.push(api.get('/users/wishlist'));
        }
        const results = await Promise.allSettled(requests);
        const [prodRes, reviewRes, wishlistRes] = results;
        if (prodRes.status === 'fulfilled' && prodRes.value.data.success) setProduct(prodRes.value.data.product);
        if (reviewRes.status === 'fulfilled' && reviewRes.value.data.success) setReviews(reviewRes.value.data.reviews);
        if (wishlistRes && wishlistRes.status === 'fulfilled' && wishlistRes.value.data.success) {
          const items = wishlistRes.value.data.wishlist?.items || [];
          setInWishlist(items.some((item: any) => item.product?._id === productId || item.product === productId));
        }
      } catch (err) {
        console.error('Error fetching product:', err);
        toast.error('Product not found');
        navigate('/products');
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
  }, [productId]);

  const handleAddToCart = async () => {
    if (!isAuthenticated || user?.userType !== 'buyer') {
      toast.error('Please log in as a buyer to add items to cart');
      navigate('/login');
      return;
    }
    setAddingToCart(true);
    dispatch(cartStart());
    try {
      const res = await api.post('/cart/add', { productId, quantity });
      if (res.data.success) {
        dispatch(cartSuccess(res.data.cart.items));
        toast.success(`${product.name} added to cart!`);
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Could not add to cart';
      dispatch(cartFail(msg));
      toast.error(msg);
    } finally {
      setAddingToCart(false);
    }
  };

  const handleToggleWishlist = async () => {
    if (!isAuthenticated || user?.userType !== 'buyer') {
      toast.error('Please log in as a buyer to save to wishlist');
      navigate('/login');
      return;
    }
    setTogglingWishlist(true);
    try {
      if (inWishlist) {
        await api.delete(`/users/wishlist/remove/${productId}`);
        setInWishlist(false);
        toast.success('Removed from wishlist');
      } else {
        await api.post('/users/wishlist/add', { productId });
        setInWishlist(true);
        toast.success('Added to wishlist!');
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update wishlist');
    } finally {
      setTogglingWishlist(false);
    }
  };

  const StarRating = ({ rating }: { rating: number }) => (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map(s => (
        <Star key={s} size={14} className={s <= Math.round(rating) ? 'text-amber-400 fill-amber-400' : 'text-slate-600'} />
      ))}
    </div>
  );

  if (loading) return <LoadingSpinner fullScreen />;
  if (!product) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 py-10">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-slate-500 mb-8">
        <Link to="/" className="hover:text-brand-400">Home</Link>
        <span>/</span>
        <Link to="/products" className="hover:text-brand-400">Products</Link>
        <span>/</span>
        <Link to={`/products?category=${product.category}`} className="hover:text-brand-400 capitalize">{product.category}</Link>
        <span>/</span>
        <span className="text-slate-300 truncate max-w-[200px]">{product.name}</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-10 mb-16">
        {/* Image Gallery */}
        <div>
          <div className="relative aspect-square rounded-2xl overflow-hidden bg-slate-900 border border-slate-800 mb-3">
            <img
              src={product.images[activeImage]}
              alt={product.name}
              className="w-full h-full object-cover"
            />
            {product.images.length > 1 && (
              <>
                <button onClick={() => setActiveImage(i => Math.max(0, i - 1))}
                  className="absolute left-3 top-1/2 -translate-y-1/2 bg-slate-900/70 border border-slate-700 p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-brand-600 transition">
                  <ChevronLeft size={18} />
                </button>
                <button onClick={() => setActiveImage(i => Math.min(product.images.length - 1, i + 1))}
                  className="absolute right-3 top-1/2 -translate-y-1/2 bg-slate-900/70 border border-slate-700 p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-brand-600 transition">
                  <ChevronRight size={18} />
                </button>
              </>
            )}
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {product.images.map((img: string, idx: number) => (
              <button key={idx} onClick={() => setActiveImage(idx)}
                className={`w-16 h-16 shrink-0 rounded-xl overflow-hidden border-2 transition ${activeImage === idx ? 'border-brand-500' : 'border-slate-800 hover:border-slate-600'}`}>
                <img src={img} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        {/* Product Info */}
        <div className="flex flex-col gap-4">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-brand-400 border border-brand-500/30 bg-brand-500/10 px-2.5 py-1 rounded-full">{product.category}</span>
            <h1 className="text-2xl md:text-3xl font-extrabold text-white mt-3 leading-tight">{product.name}</h1>
            {product.brand && <p className="text-sm text-slate-400 mt-1">by <span className="text-slate-300 font-semibold">{product.brand}</span></p>}
          </div>

          {/* Rating */}
          <div className="flex items-center gap-3">
            <StarRating rating={product.rating} />
            <span className="text-sm font-bold text-amber-400">{product.rating.toFixed(1)}</span>
            <span className="text-xs text-slate-500">({product.reviewCount} reviews)</span>
          </div>

          {/* Pricing */}
          <div className="flex items-end gap-3">
            <span className="text-4xl font-black text-white">${product.pricing.finalPrice}</span>
            {product.pricing.discount > 0 && (
              <>
                <span className="text-lg text-slate-500 line-through">${product.pricing.basePrice}</span>
                <span className="text-sm font-bold text-red-400 bg-red-500/10 border border-red-500/20 px-2 py-0.5 rounded-lg">{product.pricing.discount}% OFF</span>
              </>
            )}
          </div>

          {/* Stock status */}
          <div className={`flex items-center gap-1.5 text-sm font-semibold ${product.inventory.quantity > 0 ? 'text-green-400' : 'text-red-400'}`}>
            <CheckCircle size={15} />
            {product.inventory.quantity > 0
              ? `In Stock (${product.inventory.quantity} units available)`
              : 'Out of Stock'}
          </div>

          {/* Quantity selector */}
          {product.inventory.quantity > 0 && (
            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Quantity:</span>
              <div className="flex items-center border border-slate-700 rounded-xl overflow-hidden">
                <button onClick={() => setQuantity(q => Math.max(1, q - 1))} className="px-3 py-2 hover:bg-slate-800 transition text-slate-300">−</button>
                <span className="px-4 py-2 bg-slate-900 text-white text-sm font-bold">{quantity}</span>
                <button onClick={() => setQuantity(q => Math.min(product.inventory.quantity, q + 1))} className="px-3 py-2 hover:bg-slate-800 transition text-slate-300">+</button>
              </div>
            </div>
          )}

          {/* CTA Buttons */}
          <div className="flex gap-3 mt-2">
            <button onClick={handleAddToCart} disabled={addingToCart || product.inventory.quantity === 0}
              className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm transition shadow-lg shadow-brand-600/30 disabled:opacity-50 disabled:cursor-not-allowed">
              <ShoppingCart size={17} />
              {addingToCart ? 'Adding...' : 'Add to Cart'}
            </button>
            <button
              onClick={handleToggleWishlist}
              disabled={togglingWishlist}
              title={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
              className={`p-3.5 rounded-xl border transition ${
                inWishlist
                  ? 'border-rose-500/60 bg-rose-500/15 text-rose-400 hover:bg-rose-500/25'
                  : 'border-slate-700 hover:border-rose-500 hover:bg-red-500/10 hover:text-red-400 text-slate-400'
              }`}
            >
              <Heart size={17} className={inWishlist ? 'fill-rose-500 text-rose-500' : ''} />
            </button>
          </div>

          {/* Trust badges */}
          <div className="grid grid-cols-3 gap-3 mt-4 pt-4 border-t border-slate-800">
            {[
              { icon: Truck, label: 'Free Shipping', sub: 'Orders over $100' },
              { icon: Shield, label: 'Buyer Protection', sub: 'Full refund guarantee' },
              { icon: Package, label: 'Easy Returns', sub: '30-day return policy' }
            ].map(({ icon: Icon, label, sub }) => (
              <div key={label} className="flex flex-col items-center text-center gap-1.5 p-3 rounded-xl bg-slate-900/50 border border-slate-800">
                <Icon size={16} className="text-brand-400" />
                <span className="text-[10px] font-bold text-slate-300">{label}</span>
                <span className="text-[9px] text-slate-500">{sub}</span>
              </div>
            ))}
          </div>

          {/* Seller info */}
          {product.seller && (
            <div className="flex items-center gap-3 p-4 rounded-xl border border-slate-800 bg-slate-900/40">
              <div className="h-10 w-10 rounded-full bg-brand-700 flex items-center justify-center text-white font-bold text-sm">
                {product.seller.sellerProfile?.shopName?.charAt(0) || 'S'}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-200">{product.seller.sellerProfile?.shopName}</span>
                  {product.seller.sellerProfile?.verificationStatus === 'verified' && (
                    <span className="text-[9px] font-bold text-green-400 border border-green-500/30 bg-green-500/10 px-1.5 py-0.5 rounded-full">✓ VERIFIED</span>
                  )}
                </div>
                <div className="flex items-center gap-1 mt-0.5">
                  <Star size={10} className="text-amber-400 fill-amber-400" />
                  <span className="text-xs text-slate-400">{product.seller.sellerProfile?.rating?.toFixed(1)} seller rating</span>
                </div>
              </div>
              <Store size={16} className="text-slate-500" />
            </div>
          )}
        </div>
      </div>

      {/* Description & Specs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
        <div className="glass-card rounded-2xl p-6 border border-slate-800">
          <h2 className="font-bold text-slate-200 mb-4 text-lg">Product Description</h2>
          <p className="text-sm text-slate-400 leading-relaxed whitespace-pre-wrap">
            {product.description || 'No description available for this product.'}
          </p>
        </div>

        {product.specifications && Object.keys(product.specifications).length > 0 && (
          <div className="glass-card rounded-2xl p-6 border border-slate-800">
            <h2 className="font-bold text-slate-200 mb-4 text-lg">Specifications</h2>
            <div className="space-y-2">
              {Object.entries(product.specifications).map(([key, val]) => (
                <div key={key} className="flex items-start gap-3 py-2 border-b border-slate-800/60 last:border-0">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider w-28 shrink-0 pt-0.5">{key}</span>
                  <span className="text-xs text-slate-300">{String(val)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Reviews Section */}
      <div className="glass-card rounded-2xl p-6 border border-slate-800">
        <h2 className="font-bold text-slate-200 mb-6 text-lg">Customer Reviews ({product.reviewCount})</h2>
        {reviews.length === 0 ? (
          <p className="text-sm text-slate-500">No reviews yet. Be the first to review this product!</p>
        ) : (
          <div className="space-y-5">
            {reviews.map((review: any) => (
              <div key={review._id} className="p-4 rounded-xl border border-slate-800 bg-slate-900/40">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-full bg-slate-700 flex items-center justify-center text-xs font-bold text-white">
                      {review.buyer?.firstName?.charAt(0) || '?'}
                    </div>
                    <div>
                      <span className="text-sm font-semibold text-slate-200">{review.buyer?.firstName}</span>
                      {review.verified && (
                        <span className="ml-2 text-[9px] font-bold text-green-400 border border-green-500/20 bg-green-500/10 px-1.5 py-0.5 rounded-full">✓ Verified Purchase</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map(s => (
                      <Star key={s} size={12} className={s <= review.rating ? 'text-amber-400 fill-amber-400' : 'text-slate-600'} />
                    ))}
                  </div>
                </div>
                {review.title && <p className="text-sm font-bold text-slate-200 mb-1">{review.title}</p>}
                <p className="text-xs text-slate-400 leading-relaxed">{review.description}</p>
                <p className="text-[10px] text-slate-600 mt-2">{new Date(review.createdAt).toLocaleDateString()}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProductDetail;
