import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Plus, Minus, ShoppingBag, ArrowRight } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import api from '../services/api';
import { cartStart, cartSuccess, cartFail, clearCartLocal, selectCartTotal } from '../store/slices/cartSlice';
import type { RootState } from '../store/store';
import LoadingSpinner from '../components/Common/LoadingSpinner';

const Cart: React.FC = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { items, loading } = useSelector((state: RootState) => state.cart);
  const subtotal = useSelector(selectCartTotal);
  const taxAmount = Math.round(subtotal * 0.18 * 100) / 100;
  const shipping = subtotal > 100 ? 0 : 15;
  const total = Math.round((subtotal + taxAmount + shipping) * 100) / 100;

  useEffect(() => {
    fetchCart();
  }, []);

  const fetchCart = async () => {
    dispatch(cartStart());
    try {
      const res = await api.get('/cart');
      if (res.data.success) dispatch(cartSuccess(res.data.cart.items || []));
    } catch (err: any) {
      dispatch(cartFail(err.message));
    }
  };

  const updateQuantity = async (productId: string, quantity: number) => {
    try {
      const res = await api.put(`/cart/update/${productId}`, { quantity });
      if (res.data.success) dispatch(cartSuccess(res.data.cart.items));
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update quantity');
    }
  };

  const removeItem = async (productId: string) => {
    try {
      const res = await api.delete(`/cart/remove/${productId}`);
      if (res.data.success) {
        dispatch(cartSuccess(res.data.cart.items));
        toast.success('Item removed from cart');
      }
    } catch (err: any) {
      toast.error('Failed to remove item');
    }
  };

  const clearCart = async () => {
    try {
      await api.delete('/cart/clear');
      dispatch(clearCartLocal());
      toast.success('Cart cleared');
    } catch (err) {
      toast.error('Failed to clear cart');
    }
  };

  if (loading) return <LoadingSpinner fullScreen />;

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <div className="w-24 h-24 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center mx-auto mb-6">
          <ShoppingBag size={36} className="text-slate-600" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-3">Your cart is empty</h2>
        <p className="text-slate-400 text-sm mb-8">Looks like you haven't added anything to your cart yet.</p>
        <Link to="/products" className="inline-flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white font-bold px-6 py-3 rounded-xl transition shadow-lg shadow-brand-600/30">
          Start Shopping <ArrowRight size={16} />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-extrabold text-white">Shopping Cart <span className="text-slate-500 font-normal text-base">({items.length} items)</span></h1>
        <button onClick={clearCart} className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1 transition">
          <Trash2 size={13} /> Clear All
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Cart Items */}
        <div className="lg:col-span-2 space-y-4">
          {items.map((item: any) => (
            <div key={item.product?._id || item._id} className="flex gap-4 p-4 rounded-2xl border border-slate-800 bg-slate-900/40 hover:border-slate-700 transition">
              <Link to={`/products/${item.product?._id}`}>
                <img
                  src={item.product?.images?.[0] || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=200'}
                  alt={item.product?.name}
                  className="w-20 h-20 object-cover rounded-xl border border-slate-800"
                />
              </Link>

              <div className="flex-1 min-w-0">
                <Link to={`/products/${item.product?._id}`} className="font-bold text-slate-200 hover:text-brand-400 text-sm line-clamp-2 transition">
                  {item.product?.name}
                </Link>
                <div className="flex items-center justify-between mt-3">
                  {/* Quantity Controls */}
                  <div className="flex items-center border border-slate-700 rounded-xl overflow-hidden">
                    <button onClick={() => updateQuantity(item.product?._id, item.quantity - 1)} disabled={item.quantity <= 1}
                      className="px-2.5 py-1.5 hover:bg-slate-800 transition text-slate-300 disabled:opacity-30">
                      <Minus size={13} />
                    </button>
                    <span className="px-3 py-1.5 bg-slate-900 text-white text-xs font-bold">{item.quantity}</span>
                    <button onClick={() => updateQuantity(item.product?._id, item.quantity + 1)}
                      disabled={item.quantity >= (item.product?.inventory?.quantity || 99)}
                      className="px-2.5 py-1.5 hover:bg-slate-800 transition text-slate-300 disabled:opacity-30">
                      <Plus size={13} />
                    </button>
                  </div>

                  <div className="text-right">
                    <p className="font-extrabold text-brand-400">${(item.price * item.quantity).toFixed(2)}</p>
                    <p className="text-[10px] text-slate-500">${item.price} each</p>
                  </div>

                  <button onClick={() => removeItem(item.product?._id)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition">
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Order Summary */}
        <div className="glass-card rounded-2xl p-6 border border-slate-800 h-fit sticky top-24">
          <h3 className="font-bold text-slate-200 text-lg mb-6">Order Summary</h3>

          <div className="space-y-3 mb-6">
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">Subtotal</span>
              <span className="font-semibold text-slate-200">${subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">GST (18%)</span>
              <span className="font-semibold text-slate-200">${taxAmount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">Shipping</span>
              {shipping === 0
                ? <span className="font-semibold text-green-400">FREE</span>
                : <span className="font-semibold text-slate-200">${shipping.toFixed(2)}</span>
              }
            </div>
            {shipping > 0 && (
              <p className="text-[10px] text-slate-500">Add ${(100 - subtotal).toFixed(2)} more for free shipping</p>
            )}
          </div>

          <div className="border-t border-slate-800 pt-4 mb-6">
            <div className="flex justify-between">
              <span className="font-bold text-slate-200">Total</span>
              <span className="font-extrabold text-2xl text-brand-400">${total.toFixed(2)}</span>
            </div>
          </div>

          <button onClick={() => navigate('/checkout')}
            className="w-full py-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm transition shadow-lg shadow-brand-600/30 flex items-center justify-center gap-2">
            Proceed to Checkout <ArrowRight size={16} />
          </button>

          <Link to="/products" className="block text-center text-xs text-slate-400 hover:text-brand-400 mt-4 transition">
            ← Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Cart;
