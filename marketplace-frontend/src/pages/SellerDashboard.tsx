import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell, Legend
} from 'recharts';
import { toast } from 'react-toastify';
import { TrendingUp, ShoppingBag, Star, Package, DollarSign, ArrowUpRight, Clock, Truck, CheckCircle2, AlertCircle, Plus, Settings, List } from 'lucide-react';
import api from '../services/api';
import type { RootState } from '../store/store';
import LoadingSpinner from '../components/Common/LoadingSpinner';
import { ORDER_STATUS_LABELS, VERIFICATION_STATUS_LABELS } from '../utils/constants';

const COLORS = ['#6366f1', '#22d3ee', '#f59e0b', '#10b981', '#f43f5e'];

const SellerDashboard: React.FC = () => {
  const { user } = useSelector((state: RootState) => state.auth);
  const [analytics, setAnalytics] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'orders' | 'products' | 'settings'>('dashboard');
  const [updatingOrder, setUpdatingOrder] = useState<string | null>(null);
  const [newProduct, setNewProduct] = useState<any>(null);
  const [showAddProductForm, setShowAddProductForm] = useState(false);

  const verificationStatus = user?.sellerProfile?.verificationStatus;
  const isVerified = verificationStatus === 'verified';

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [analyticsRes, statsRes, ordersRes, productsRes] = await Promise.allSettled([
        api.get('/seller/analytics'),
        api.get('/seller/stats'),
        api.get('/seller/orders?limit=10'),
        api.get('/seller/products?limit=20')
      ]);

      if (analyticsRes.status === 'fulfilled') setAnalytics(analyticsRes.value.data);
      if (statsRes.status === 'fulfilled') setStats(statsRes.value.data.stats);
      if (ordersRes.status === 'fulfilled') setOrders(ordersRes.value.data.orders || []);
      if (productsRes.status === 'fulfilled') setProducts(productsRes.value.data.products || []);
    } catch (err) {
      console.error('Seller fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  const updateOrderStatus = async (orderId: string, status: string, trackingNumber?: string) => {
    setUpdatingOrder(orderId);
    try {
      const res = await api.put(`/seller/orders/${orderId}/status`, { status, trackingNumber: trackingNumber || undefined });
      if (res.data.success) {
        toast.success(`Order marked as ${status}`);
        fetchAll();
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update order');
    } finally {
      setUpdatingOrder(null);
    }
  };

  const handleCreateProduct = async (formData: any) => {
    try {
      const res = await api.post('/seller/products', formData);
      if (res.data.success) {
        toast.success('Product created successfully!');
        setShowAddProductForm(false);
        fetchAll();
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to create product');
    }
  };

  const deleteProduct = async (productId: string) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return;
    try {
      await api.delete(`/seller/products/${productId}`);
      toast.success('Product deleted');
      fetchAll();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to delete product');
    }
  };

  if (loading) return <LoadingSpinner fullScreen />;

  const metrics = analytics?.metrics || {};
  const dailySales = analytics?.dailySales || [];
  const topProducts = analytics?.topProducts || [];

  // Commission comparison chart data
  const commissionData = [
    { name: 'Amazon/eBay', commission: 30, net: 70 },
    { name: 'Antigravity', commission: 5, net: 95 },
  ];

  const StatusBadge = ({ status }: { status: string }) => {
    const config = ORDER_STATUS_LABELS[status as keyof typeof ORDER_STATUS_LABELS] || { label: status, color: 'bg-slate-500/20 text-slate-400 border-slate-500/30' };
    return <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full border ${config.color}`}>{config.label}</span>;
  };

  return (
    <div className="flex h-screen overflow-hidden bg-dark-950">
      {/* Sidebar */}
      <aside className="w-56 shrink-0 bg-slate-900 border-r border-slate-800 flex flex-col py-6 px-4">
        <div className="mb-6">
          <div className="h-10 w-10 rounded-xl bg-brand-600 flex items-center justify-center text-white font-black text-lg mb-3">
            {user?.sellerProfile?.shopName?.charAt(0) || 'S'}
          </div>
          <p className="font-bold text-slate-200 text-sm truncate">{user?.sellerProfile?.shopName}</p>
          <div className={`mt-1 text-[9px] font-black uppercase tracking-widest border px-2 py-0.5 rounded-full inline-block ${VERIFICATION_STATUS_LABELS[verificationStatus as keyof typeof VERIFICATION_STATUS_LABELS]?.color || 'text-slate-500 border-slate-700 bg-slate-800'}`}>
            {VERIFICATION_STATUS_LABELS[verificationStatus as keyof typeof VERIFICATION_STATUS_LABELS]?.label || 'Unknown'}
          </div>
        </div>

        <nav className="flex-1 space-y-1">
          {[
            { id: 'dashboard', label: 'Dashboard', icon: TrendingUp },
            { id: 'products', label: 'Products', icon: Package },
            { id: 'orders', label: 'Orders', icon: ShoppingBag },
            { id: 'settings', label: 'Shop Settings', icon: Settings }
          ].map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => setActiveTab(id as any)}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold transition ${activeTab === id ? 'bg-brand-600 text-white' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'}`}>
              <Icon size={16} />{label}
            </button>
          ))}
        </nav>

        <Link to="/" className="text-xs text-slate-500 hover:text-brand-400 flex items-center gap-1.5 mt-4">
          ← Back to Store
        </Link>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-8">
        {/* ======================== DASHBOARD TAB ======================== */}
        {activeTab === 'dashboard' && (
          <div>
            <div className="flex items-center justify-between mb-8">
              <div>
                <h1 className="text-2xl font-extrabold text-white">Seller Dashboard</h1>
                <p className="text-xs text-slate-400 mt-1">Welcome back, {user?.firstName}! Here's your performance overview.</p>
              </div>
            </div>

            {!isVerified && (
              <div className="flex items-center gap-3 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 mb-6">
                <AlertCircle size={18} className="text-amber-400 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-amber-300">Account Verification Pending</p>
                  <p className="text-xs text-amber-400/80 mt-0.5">Your shop is under review by our admin team. You'll be able to list products once verified.</p>
                </div>
              </div>
            )}

            {/* KPI Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              {[
                { label: 'Gross Revenue', value: `$${(metrics.totalRevenue || 0).toFixed(2)}`, sub: `Net (after 5%): $${(metrics.netRevenue || 0).toFixed(2)}`, icon: DollarSign, color: 'text-brand-400', bg: 'from-brand-600/20 to-brand-900/20' },
                { label: 'Total Orders', value: metrics.totalOrders || 0, sub: `Avg. order: $${(metrics.averageOrderValue || 0).toFixed(2)}`, icon: ShoppingBag, color: 'text-cyan-400', bg: 'from-cyan-600/20 to-cyan-900/20' },
                { label: 'Active Products', value: metrics.activeProducts || 0, sub: `${metrics.totalProducts || 0} total listed`, icon: Package, color: 'text-green-400', bg: 'from-green-600/20 to-green-900/20' },
                { label: 'Shop Rating', value: `${(metrics.rating || 0).toFixed(1)} ⭐`, sub: `${stats?.totalReviews || 0} reviews received`, icon: Star, color: 'text-amber-400', bg: 'from-amber-600/20 to-amber-900/20' }
              ].map(card => (
                <div key={card.label} className={`rounded-2xl border border-slate-800 bg-gradient-to-br ${card.bg} p-5`}>
                  <div className="flex items-start justify-between mb-3">
                    <card.icon size={20} className={card.color} />
                    <ArrowUpRight size={14} className="text-slate-600" />
                  </div>
                  <p className={`text-2xl font-extrabold ${card.color}`}>{card.value}</p>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">{card.label}</p>
                  <p className="text-[9px] text-slate-600 mt-1">{card.sub}</p>
                </div>
              ))}
            </div>

            {/* Order Status Counts */}
            <div className="grid grid-cols-3 gap-4 mb-8">
              {[
                { label: 'Pending', value: stats?.pendingOrders || 0, icon: Clock, color: 'text-yellow-400' },
                { label: 'Shipped', value: stats?.shippedOrders || 0, icon: Truck, color: 'text-purple-400' },
                { label: 'Delivered', value: stats?.deliveredOrders || 0, icon: CheckCircle2, color: 'text-green-400' }
              ].map(s => (
                <div key={s.label} className="glass-card rounded-xl p-4 border border-slate-800 flex items-center gap-3">
                  <s.icon size={20} className={s.color} />
                  <div>
                    <p className="text-xl font-extrabold text-white">{s.value}</p>
                    <p className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">{s.label} Orders</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Sales Chart */}
            {dailySales.length > 0 && (
              <div className="glass-card rounded-2xl border border-slate-800 p-6 mb-8">
                <h2 className="font-bold text-slate-200 mb-4">Revenue (Last 30 Days)</h2>
                <ResponsiveContainer width="100%" height={220}>
                  <AreaChart data={dailySales}>
                    <defs>
                      <linearGradient id="grossGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="netGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="date" tick={{ fill: '#475569', fontSize: 10 }} />
                    <YAxis tick={{ fill: '#475569', fontSize: 10 }} />
                    <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12, color: '#f1f5f9' }} />
                    <Area type="monotone" dataKey="revenue" stroke="#6366f1" fill="url(#grossGrad)" name="Gross Revenue" strokeWidth={2} />
                    <Area type="monotone" dataKey="netRevenue" stroke="#22d3ee" fill="url(#netGrad)" name="Net Revenue (95%)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Commission Comparison */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="glass-card rounded-2xl border border-slate-800 p-6">
                <h2 className="font-bold text-slate-200 mb-1">Commission Comparison</h2>
                <p className="text-[10px] text-slate-500 mb-4">See how much more you keep vs. traditional platforms</p>
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={commissionData} barCategoryGap="30%">
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                    <YAxis tick={{ fill: '#475569', fontSize: 10 }} unit="%" />
                    <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12, color: '#f1f5f9' }} formatter={(val, name) => [`${val}%`, name]} />
                    <Bar dataKey="net" name="Revenue You Keep" fill="#22d3ee" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="commission" name="Platform Fee" fill="#f43f5e" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
                <p className="text-xs text-center text-green-400 font-bold mt-3">
                  💰 You save ${(metrics.savingsVsStandard30 || 0).toFixed(2)} vs. 30% commission platforms
                </p>
              </div>

              {/* Top Products */}
              <div className="glass-card rounded-2xl border border-slate-800 p-6">
                <h2 className="font-bold text-slate-200 mb-4">Top Selling Products</h2>
                {topProducts.length === 0 ? (
                  <p className="text-sm text-slate-500">No sales data yet. Start listing products!</p>
                ) : (
                  <div className="space-y-3">
                    {topProducts.map((p: any, idx: number) => (
                      <div key={idx} className="flex items-center justify-between py-2 border-b border-slate-800/60 last:border-0">
                        <div className="flex items-center gap-3">
                          <div className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black" style={{ background: COLORS[idx % COLORS.length] + '33', color: COLORS[idx % COLORS.length] }}>
                            {idx + 1}
                          </div>
                          <span className="text-xs font-semibold text-slate-300 truncate max-w-[130px]">{p.name}</span>
                        </div>
                        <div className="text-right">
                          <p className="text-xs font-bold text-brand-400">${p.netRevenue?.toFixed(2)}</p>
                          <p className="text-[9px] text-slate-500">{p.sales} sold</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ======================== PRODUCTS TAB ======================== */}
        {activeTab === 'products' && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-xl font-extrabold text-white">My Products</h1>
              <button onClick={() => setShowAddProductForm(!showAddProductForm)} disabled={!isVerified}
                className="flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white font-bold px-4 py-2.5 rounded-xl text-sm transition disabled:opacity-50 disabled:cursor-not-allowed">
                <Plus size={15} /> Add Product
              </button>
            </div>

            {showAddProductForm && (
              <AddProductForm onSubmit={handleCreateProduct} onCancel={() => setShowAddProductForm(false)} />
            )}

            {products.length === 0 ? (
              <div className="text-center py-16 border border-dashed border-slate-800 rounded-2xl">
                <Package size={36} className="text-slate-700 mx-auto mb-3" />
                <p className="text-slate-400 text-sm">{isVerified ? 'No products yet. Click "Add Product" to get started!' : 'You need to be verified to add products.'}</p>
              </div>
            ) : (
              <div className="space-y-3">
                {products.map(product => (
                  <div key={product._id} className="flex items-center gap-4 p-4 rounded-2xl border border-slate-800 bg-slate-900/40 hover:border-slate-700 transition">
                    <img src={product.images?.[0]} alt={product.name} className="w-14 h-14 object-cover rounded-xl border border-slate-800 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-sm text-slate-200 truncate">{product.name}</p>
                      <div className="flex items-center gap-3 mt-1 flex-wrap">
                        <span className="text-[10px] text-slate-500 capitalize">{product.category}</span>
                        <span className="text-[10px] font-bold text-brand-400">${product.pricing?.finalPrice}</span>
                        <span className="text-[10px] text-slate-500">Stock: {product.inventory?.quantity}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full border ${product.status === 'active' ? 'text-green-400 bg-green-500/10 border-green-500/30' : 'text-slate-500 bg-slate-800 border-slate-700'}`}>
                        {product.status}
                      </span>
                      <button onClick={() => deleteProduct(product._id)} className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/10 transition text-xs border border-red-500/20">Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ======================== ORDERS TAB ======================== */}
        {activeTab === 'orders' && (
          <div>
            <h1 className="text-xl font-extrabold text-white mb-6">Orders Received</h1>
            {orders.length === 0 ? (
              <div className="text-center py-16 border border-dashed border-slate-800 rounded-2xl">
                <ShoppingBag size={36} className="text-slate-700 mx-auto mb-3" />
                <p className="text-slate-400 text-sm">No orders received yet.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map(order => (
                  <div key={order._id} className="glass-card rounded-2xl p-5 border border-slate-800">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <p className="font-bold text-slate-200 text-sm">{order.orderNumber}</p>
                        <p className="text-[10px] text-slate-500">{new Date(order.createdAt).toLocaleDateString()}</p>
                        {order.buyer && <p className="text-xs text-slate-400 mt-1">Buyer: {order.buyer.firstName} {order.buyer.lastName}</p>}
                      </div>
                      <StatusBadge status={order.status} />
                    </div>

                    <div className="space-y-2 mb-4">
                      {order.items?.map((item: any) => (
                        <div key={item._id} className="flex items-center gap-3 text-xs">
                          <img src={item.product?.images?.[0]} alt="" className="w-10 h-10 object-cover rounded-lg border border-slate-800" />
                          <span className="flex-1 text-slate-300">{item.product?.name}</span>
                          <span className="text-slate-500">×{item.quantity}</span>
                          <span className="text-brand-400 font-bold">${(item.price * item.quantity).toFixed(2)}</span>
                        </div>
                      ))}
                    </div>

                    {order.deliveryAddress && (
                      <p className="text-[10px] text-slate-500 mb-3">
                        📍 {order.deliveryAddress.street}, {order.deliveryAddress.city}, {order.deliveryAddress.state}
                      </p>
                    )}

                    {/* Fulfillment Actions */}
                    {(order.status === 'confirmed' || order.status === 'pending') && (
                      <button onClick={() => updateOrderStatus(order._id, 'shipped', `TRK${Date.now()}`)}
                        disabled={updatingOrder === order._id}
                        className="text-xs bg-purple-600 hover:bg-purple-700 text-white font-bold px-4 py-2 rounded-lg transition disabled:opacity-50 flex items-center gap-1.5">
                        <Truck size={13} />
                        {updatingOrder === order._id ? 'Updating...' : 'Mark as Shipped'}
                      </button>
                    )}
                    {order.status === 'shipped' && (
                      <button onClick={() => updateOrderStatus(order._id, 'delivered')}
                        disabled={updatingOrder === order._id}
                        className="text-xs bg-green-600 hover:bg-green-700 text-white font-bold px-4 py-2 rounded-lg transition disabled:opacity-50 flex items-center gap-1.5">
                        <CheckCircle2 size={13} />
                        {updatingOrder === order._id ? 'Updating...' : 'Mark as Delivered'}
                      </button>
                    )}
                    {order.trackingNumber && (
                      <p className="text-[10px] text-slate-500 mt-2">Tracking: {order.trackingNumber}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ======================== SETTINGS TAB ======================== */}
        {activeTab === 'settings' && (
          <div className="max-w-xl">
            <h1 className="text-xl font-extrabold text-white mb-6">Shop Settings</h1>
            <div className="glass-card rounded-2xl p-6 border border-slate-800 space-y-4">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1.5 block">Shop Name</label>
                <input type="text" defaultValue={user?.sellerProfile?.shopName} className="w-full px-4 py-2.5 rounded-xl glass-input text-sm" />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1.5 block">Shop Description</label>
                <textarea rows={3} defaultValue={user?.sellerProfile?.shopDescription} className="w-full px-4 py-2.5 rounded-xl glass-input text-sm" />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1.5 block">PAN Number</label>
                <input type="text" defaultValue={user?.sellerProfile?.panNumber} className="w-full px-4 py-2.5 rounded-xl glass-input text-sm uppercase" />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1.5 block">GST Number</label>
                <input type="text" defaultValue={user?.sellerProfile?.gstNumber} className="w-full px-4 py-2.5 rounded-xl glass-input text-sm uppercase" />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1.5 block">Bank Account</label>
                <input type="text" defaultValue={user?.sellerProfile?.bankAccount} className="w-full px-4 py-2.5 rounded-xl glass-input text-sm" />
              </div>
              <button className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm transition">Save Changes</button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

// ─── Add Product Form Component ───────────────────────────────────────────────
const AddProductForm: React.FC<{ onSubmit: (data: any) => void; onCancel: () => void }> = ({ onSubmit, onCancel }) => {
  const [formData, setFormData] = useState({ name: '', description: '', category: 'electronics', basePrice: '', discount: '0', quantity: '', sku: '' });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData(p => ({ ...p, [e.target.name]: e.target.value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ ...formData, sku: formData.sku || `SKU-${Date.now()}` });
  };

  return (
    <form onSubmit={handleSubmit} className="glass-card rounded-2xl border border-brand-500/30 p-6 mb-6">
      <h3 className="font-bold text-slate-200 mb-4">New Product Details</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {[
          { name: 'name', label: 'Product Name', placeholder: 'Wireless Headphones' },
          { name: 'sku', label: 'SKU (auto-generated if empty)', placeholder: 'SKU-001' },
          { name: 'basePrice', label: 'Base Price ($)', placeholder: '99.99', type: 'number' },
          { name: 'discount', label: 'Discount (%)', placeholder: '0', type: 'number' },
          { name: 'quantity', label: 'Stock Quantity', placeholder: '100', type: 'number' },
        ].map(f => (
          <div key={f.name}>
            <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1.5 block">{f.label}</label>
            <input type={f.type || 'text'} name={f.name} value={(formData as any)[f.name]} onChange={handleChange} placeholder={f.placeholder} required={['name', 'basePrice', 'quantity'].includes(f.name)}
              className="w-full px-3 py-2.5 rounded-xl glass-input text-sm" />
          </div>
        ))}
        <div>
          <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1.5 block">Category</label>
          <select name="category" value={formData.category} onChange={handleChange} className="w-full px-3 py-2.5 rounded-xl glass-input text-sm">
            {['electronics', 'fashion', 'home', 'beauty', 'sports', 'books', 'other'].map(c => (
              <option key={c} value={c} className="bg-slate-900 capitalize">{c}</option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1.5 block">Description</label>
          <textarea name="description" rows={2} value={formData.description} onChange={handleChange} placeholder="Describe your product..."
            className="w-full px-3 py-2.5 rounded-xl glass-input text-sm" />
        </div>
      </div>
      <div className="flex gap-3 mt-4">
        <button type="submit" className="flex-1 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm transition">Publish Product</button>
        <button type="button" onClick={onCancel} className="px-5 py-2.5 rounded-xl border border-slate-700 text-slate-400 hover:text-slate-200 text-sm transition">Cancel</button>
      </div>
    </form>
  );
};

export default SellerDashboard;
