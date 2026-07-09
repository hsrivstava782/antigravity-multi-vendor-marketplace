import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import { CreditCard, Smartphone, MapPin, Package, ChevronRight, AlertCircle } from 'lucide-react';
import api from '../services/api';
import type { RootState } from '../store/store';
import { selectCartTotal } from '../store/slices/cartSlice';
import LoadingSpinner from '../components/Common/LoadingSpinner';

const Checkout: React.FC = () => {
  const navigate = useNavigate();
  const { items } = useSelector((state: RootState) => state.cart);
  const subtotal = useSelector(selectCartTotal);
  const taxAmount = Math.round(subtotal * 0.18 * 100) / 100;
  const shipping = subtotal > 100 ? 0 : 15;
  const total = Math.round((subtotal + taxAmount + shipping) * 100) / 100;

  const [savedAddresses, setSavedAddresses] = useState<any[]>([]);
  const [selectedAddress, setSelectedAddress] = useState<any>(null);
  const [paymentMethod, setPaymentMethod] = useState<'stripe' | 'razorpay'>('stripe');
  const [placing, setPlacing] = useState(false);
  const [useNewAddress, setUseNewAddress] = useState(true);

  const { register, handleSubmit, formState: { errors } } = useForm();

  useEffect(() => {
    if (items.length === 0) navigate('/cart');
    fetchAddresses();
  }, []);

  const fetchAddresses = async () => {
    try {
      const res = await api.get('/users/addresses');
      if (res.data.success && res.data.addresses.length > 0) {
        setSavedAddresses(res.data.addresses);
        const def = res.data.addresses.find((a: any) => a.isDefault) || res.data.addresses[0];
        setSelectedAddress(def);
        setUseNewAddress(false);
      }
    } catch (err) { console.error('Error fetching addresses'); }
  };

  const onSubmit = async (formData: any) => {
    setPlacing(true);
    const deliveryAddress = useNewAddress ? {
      recipientName: formData.recipientName,
      phone: formData.phone,
      street: formData.street,
      city: formData.city,
      state: formData.state,
      postalCode: formData.postalCode,
      country: formData.country || 'India'
    } : selectedAddress;

    try {
      const res = await api.post('/orders/create', { deliveryAddress, paymentMethod });
      if (res.data.success) {
        const { orderId, sessionId, razorpayOrderId, url } = res.data;

        // For mock payment — auto verify and redirect
        if (paymentMethod === 'stripe') {
          const verifyRes = await api.post('/payments/verify-stripe', {
            sessionId: sessionId || `mock_stripe_${orderId}`,
            orderId
          });
          if (verifyRes.data.success) {
            toast.success('🎉 Order placed successfully!');
            navigate(`/orders/${orderId}`);
          }
        } else {
          const verifyRes = await api.post('/payments/verify-razorpay', {
            razorpayOrderId,
            razorpayPaymentId: `mock_rzp_pay_${Date.now()}`,
            razorpaySignature: 'mock_signature',
            orderId
          });
          if (verifyRes.data.success) {
            toast.success('🎉 Order placed successfully!');
            navigate(`/orders/${orderId}`);
          }
        }
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to place order. Please try again.');
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-extrabold text-white mb-8">Checkout</h1>

      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left: Address + Payment */}
          <div className="lg:col-span-2 space-y-6">
            {/* Delivery Address Section */}
            <div className="glass-card rounded-2xl p-6 border border-slate-800">
              <div className="flex items-center gap-2 mb-5">
                <MapPin size={18} className="text-brand-400" />
                <h2 className="font-bold text-slate-200 text-lg">Delivery Address</h2>
              </div>

              {savedAddresses.length > 0 && (
                <div className="space-y-3 mb-5">
                  {savedAddresses.map(addr => (
                    <div
                      key={addr._id}
                      onClick={() => { setSelectedAddress(addr); setUseNewAddress(false); }}
                      className={`cursor-pointer p-4 rounded-xl border transition ${!useNewAddress && selectedAddress?._id === addr._id ? 'border-brand-500 bg-brand-500/10' : 'border-slate-800 bg-slate-900/40 hover:border-slate-600'}`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-semibold text-sm text-slate-200">{addr.recipientName}</span>
                        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 border border-slate-700 px-2 py-0.5 rounded-full">{addr.label}</span>
                      </div>
                      <p className="text-xs text-slate-400">{addr.street}, {addr.city}, {addr.state} - {addr.postalCode}</p>
                      <p className="text-xs text-slate-500 mt-0.5">📞 {addr.phone}</p>
                    </div>
                  ))}
                  <button type="button" onClick={() => setUseNewAddress(true)}
                    className={`w-full p-3 rounded-xl border-2 border-dashed text-xs font-semibold transition ${useNewAddress ? 'border-brand-500 text-brand-400' : 'border-slate-700 text-slate-500 hover:border-slate-500'}`}>
                    + Use a Different Address
                  </button>
                </div>
              )}

              {(useNewAddress || savedAddresses.length === 0) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {[
                    { name: 'recipientName', label: 'Full Name', placeholder: 'John Doe', required: true },
                    { name: 'phone', label: 'Phone Number', placeholder: '+91 9876543210', required: true },
                    { name: 'street', label: 'Street Address', placeholder: '123 Main St', required: true },
                    { name: 'city', label: 'City', placeholder: 'Mumbai', required: true },
                    { name: 'state', label: 'State', placeholder: 'Maharashtra', required: true },
                    { name: 'postalCode', label: 'Postal Code', placeholder: '400001', required: true },
                  ].map(field => (
                    <div key={field.name} className={field.name === 'street' ? 'sm:col-span-2' : ''}>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 block">{field.label}</label>
                      <input
                        type="text"
                        placeholder={field.placeholder}
                        {...register(field.name as any, { required: field.required ? `${field.label} is required` : false })}
                        className="w-full px-3 py-2.5 rounded-xl glass-input text-sm"
                      />
                      {errors[field.name] && <p className="text-red-400 text-xs mt-1">{errors[field.name]?.message as string}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Payment Method Selection */}
            <div className="glass-card rounded-2xl p-6 border border-slate-800">
              <div className="flex items-center gap-2 mb-5">
                <CreditCard size={18} className="text-brand-400" />
                <h2 className="font-bold text-slate-200 text-lg">Payment Method</h2>
              </div>
              <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 mb-5">
                <AlertCircle size={15} className="text-amber-400 shrink-0" />
                <p className="text-xs text-amber-300">Running in <strong>Demo Mode</strong>. Orders will be auto-confirmed without real payment processing.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { value: 'stripe', label: 'Stripe', icon: CreditCard, sub: 'Credit / Debit Card' },
                  { value: 'razorpay', label: 'Razorpay', icon: Smartphone, sub: 'UPI / Net Banking' }
                ].map(method => (
                  <div
                    key={method.value}
                    onClick={() => setPaymentMethod(method.value as any)}
                    className={`cursor-pointer p-4 rounded-xl border-2 flex items-center gap-3 transition ${paymentMethod === method.value ? 'border-brand-500 bg-brand-500/10' : 'border-slate-800 bg-slate-900/40 hover:border-slate-600'}`}
                  >
                    <method.icon size={20} className={paymentMethod === method.value ? 'text-brand-400' : 'text-slate-500'} />
                    <div>
                      <p className={`font-bold text-sm ${paymentMethod === method.value ? 'text-brand-300' : 'text-slate-300'}`}>{method.label}</p>
                      <p className="text-[10px] text-slate-500">{method.sub}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Order Summary */}
          <div className="space-y-4">
            <div className="glass-card rounded-2xl p-6 border border-slate-800 h-fit sticky top-24">
              <div className="flex items-center gap-2 mb-5">
                <Package size={18} className="text-brand-400" />
                <h2 className="font-bold text-slate-200 text-lg">Order Summary</h2>
              </div>

              <div className="space-y-3 mb-1">
                {items.map((item: any) => (
                  <div key={item.product?._id} className="flex items-center gap-3 py-2 border-b border-slate-800/60 last:border-0">
                    <img src={item.product?.images?.[0]} alt={item.product?.name} className="w-10 h-10 object-cover rounded-lg" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-slate-300 truncate">{item.product?.name}</p>
                      <p className="text-[10px] text-slate-500">Qty: {item.quantity}</p>
                    </div>
                    <p className="text-xs font-bold text-slate-200">${(item.price * item.quantity).toFixed(2)}</p>
                  </div>
                ))}
              </div>

              <div className="space-y-2 py-4 border-t border-b border-slate-800 mb-4">
                <div className="flex justify-between text-xs"><span className="text-slate-400">Subtotal</span><span className="text-slate-200">${subtotal.toFixed(2)}</span></div>
                <div className="flex justify-between text-xs"><span className="text-slate-400">GST (18%)</span><span className="text-slate-200">${taxAmount.toFixed(2)}</span></div>
                <div className="flex justify-between text-xs"><span className="text-slate-400">Shipping</span><span className={shipping === 0 ? 'text-green-400 font-semibold' : 'text-slate-200'}>{shipping === 0 ? 'FREE' : `$${shipping}`}</span></div>
              </div>

              <div className="flex justify-between mb-6">
                <span className="font-bold text-slate-200">Total</span>
                <span className="font-extrabold text-2xl text-brand-400">${total.toFixed(2)}</span>
              </div>

              <button type="submit" disabled={placing}
                className="w-full py-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm transition shadow-lg shadow-brand-600/30 flex items-center justify-center gap-2 disabled:opacity-50">
                {placing ? 'Placing Order...' : <>Place Order <ChevronRight size={16} /></>}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};

export default Checkout;
