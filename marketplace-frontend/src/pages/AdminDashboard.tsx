import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, Legend
} from 'recharts';
import { toast } from 'react-toastify';
import { Users, ShoppingBag, Package, DollarSign, ShieldCheck, UserX, BarChart3, Home, CheckCircle2, XCircle } from 'lucide-react';
import api from '../services/api';
import { useSelector } from 'react-redux';
import type { RootState } from '../store/store';
import LoadingSpinner from '../components/Common/LoadingSpinner';

const COLORS = ['#6366f1', '#22d3ee', '#f59e0b', '#10b981', '#f43f5e', '#a855f7'];

const AdminDashboard: React.FC = () => {
  const { user } = useSelector((state: RootState) => state.auth);
  const [stats, setStats] = useState<any>(null);
  const [analytics, setAnalytics] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'sellers' | 'users' | 'analytics'>('dashboard');
  const [loading, setLoading] = useState(true);
  const [pendingSellers, setPendingSellers] = useState<any[]>([]);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [statsRes, analyticsRes, usersRes, sellersRes] = await Promise.allSettled([
        api.get('/admin/stats'),
        api.get('/admin/analytics'),
        api.get('/admin/users?limit=20'),
        api.get('/admin/users?userType=seller&limit=50')
      ]);

      if (statsRes.status === 'fulfilled') setStats(statsRes.value.data.stats);
      if (analyticsRes.status === 'fulfilled') setAnalytics(analyticsRes.value.data);
      if (usersRes.status === 'fulfilled') setUsers(usersRes.value.data.users || []);
      if (sellersRes.status === 'fulfilled') {
        const all = sellersRes.value.data.users || [];
        setPendingSellers(all.filter((s: any) => s.sellerProfile?.verificationStatus === 'pending'));
      }
    } catch (err) { console.error('Admin fetch error:', err); }
    finally { setLoading(false); }
  };

  const verifySeller = async (sellerId: string, status: 'verified' | 'rejected', reason?: string) => {
    setVerifyingId(sellerId);
    try {
      const res = await api.post(`/admin/sellers/${sellerId}/verify`, { status, reason });
      if (res.data.success) {
        toast.success(`Seller ${status === 'verified' ? 'approved' : 'rejected'}!`);
        fetchAll();
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Verification action failed');
    } finally { setVerifyingId(null); }
  };

  const toggleUserStatus = async (userId: string) => {
    try {
      const res = await api.put(`/admin/users/${userId}/toggle-status`);
      if (res.data.success) {
        toast.success(res.data.message);
        fetchAll();
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Action failed');
    }
  };

  if (loading) return <LoadingSpinner fullScreen />;

  const monthlyRevenue = analytics?.monthlyRevenue || [];
  const topSellers = analytics?.topSellers || [];
  const categoryBreakdown = analytics?.categoryBreakdown || [];

  return (
    <div className="flex h-screen overflow-hidden bg-dark-950">
      {/* Admin Sidebar */}
      <aside className="w-56 shrink-0 bg-slate-900 border-r border-slate-800 flex flex-col py-6 px-4">
        <div className="mb-6">
          <div className="h-10 w-10 rounded-xl bg-cyan-600 flex items-center justify-center text-white font-black text-lg mb-3">A</div>
          <p className="font-bold text-slate-200 text-sm">{user?.firstName} {user?.lastName}</p>
          <p className="text-[9px] font-black uppercase tracking-widest text-cyan-400 mt-0.5 border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 rounded-full inline-block">Platform Admin</p>
        </div>

        <nav className="flex-1 space-y-1">
          {[
            { id: 'dashboard', label: 'Dashboard', icon: Home },
            { id: 'sellers', label: 'Seller Verification', icon: ShieldCheck, badge: pendingSellers.length },
            { id: 'users', label: 'User Management', icon: Users },
            { id: 'analytics', label: 'Platform Analytics', icon: BarChart3 }
          ].map(({ id, label, icon: Icon, badge }) => (
            <button key={id} onClick={() => setActiveTab(id as any)}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold transition ${activeTab === id ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'}`}>
              <Icon size={16} />
              <span className="flex-1 text-left">{label}</span>
              {badge && badge > 0 && (
                <span className="bg-red-500 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full">{badge}</span>
              )}
            </button>
          ))}
        </nav>

        <Link to="/" className="text-xs text-slate-500 hover:text-cyan-400 flex items-center gap-1.5 mt-4">← Back to Store</Link>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-y-auto p-8">
        {/* ============ DASHBOARD ============ */}
        {activeTab === 'dashboard' && (
          <div>
            <h1 className="text-2xl font-extrabold text-white mb-8">Platform Overview</h1>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              {[
                { label: 'Total Users', value: stats?.totalUsers || 0, sub: `${stats?.totalBuyers || 0} buyers · ${stats?.totalSellers || 0} sellers`, icon: Users, color: 'text-brand-400', bg: 'from-brand-600/20 to-brand-900/20' },
                { label: 'Total Orders', value: stats?.totalOrders || 0, sub: 'All time', icon: ShoppingBag, color: 'text-cyan-400', bg: 'from-cyan-600/20 to-cyan-900/20' },
                { label: 'Total Products', value: stats?.totalProducts || 0, sub: 'Listed on platform', icon: Package, color: 'text-green-400', bg: 'from-green-600/20 to-green-900/20' },
                { label: 'Platform Earnings', value: `$${(stats?.platformEarnings || 0).toFixed(2)}`, sub: `5% of $${(stats?.totalRevenue || 0).toFixed(2)} GMV`, icon: DollarSign, color: 'text-amber-400', bg: 'from-amber-600/20 to-amber-900/20' }
              ].map(card => (
                <div key={card.label} className={`rounded-2xl border border-slate-800 bg-gradient-to-br ${card.bg} p-5`}>
                  <card.icon size={20} className={`${card.color} mb-3`} />
                  <p className={`text-2xl font-extrabold ${card.color}`}>{card.value}</p>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">{card.label}</p>
                  <p className="text-[9px] text-slate-600 mt-1">{card.sub}</p>
                </div>
              ))}
            </div>

            {stats?.pendingVerifications > 0 && (
              <div className="flex items-center gap-3 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 mb-6">
                <ShieldCheck size={18} className="text-amber-400 shrink-0" />
                <div className="flex-1">
                  <p className="text-sm font-bold text-amber-300">{stats.pendingVerifications} Sellers Awaiting Verification</p>
                  <p className="text-xs text-amber-400/80">Review and approve seller applications in the Seller Verification tab.</p>
                </div>
                <button onClick={() => setActiveTab('sellers')} className="text-xs bg-amber-500 hover:bg-amber-600 text-white font-bold px-4 py-2 rounded-lg transition">
                  Review Now
                </button>
              </div>
            )}

            {/* Monthly Revenue Chart */}
            {monthlyRevenue.length > 0 && (
              <div className="glass-card rounded-2xl border border-slate-800 p-6 mb-6">
                <h2 className="font-bold text-slate-200 mb-4">Platform Revenue (Last 6 Months)</h2>
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={monthlyRevenue}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="month" tick={{ fill: '#475569', fontSize: 10 }} />
                    <YAxis tick={{ fill: '#475569', fontSize: 10 }} />
                    <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12, color: '#f1f5f9' }} />
                    <Line type="monotone" dataKey="revenue" stroke="#22d3ee" name="GMV" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="commission" stroke="#6366f1" name="Platform Earnings (5%)" strokeWidth={2} strokeDasharray="4 2" dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Category & Top Sellers */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {categoryBreakdown.length > 0 && (
                <div className="glass-card rounded-2xl border border-slate-800 p-6">
                  <h2 className="font-bold text-slate-200 mb-4">Revenue by Category</h2>
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie data={categoryBreakdown} dataKey="revenue" nameKey="category" outerRadius={80} label={(entry: any) => entry.category}>
                        {categoryBreakdown.map((_: any, idx: number) => <Cell key={idx} fill={COLORS[idx % COLORS.length]} />)}
                      </Pie>
                      <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12, color: '#f1f5f9' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}

              {topSellers.length > 0 && (
                <div className="glass-card rounded-2xl border border-slate-800 p-6">
                  <h2 className="font-bold text-slate-200 mb-4">Top Sellers</h2>
                  <div className="space-y-3">
                    {topSellers.map((s: any, idx: number) => (
                      <div key={idx} className="flex items-center gap-3 py-2 border-b border-slate-800/60 last:border-0">
                        <div className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black" style={{ background: COLORS[idx % COLORS.length] + '33', color: COLORS[idx % COLORS.length] }}>
                          {idx + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-slate-200 truncate">{s.shopName}</p>
                          <p className="text-[9px] text-slate-500">{s.orders} orders</p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs font-bold text-brand-400">${s.totalRevenue?.toFixed(2)}</p>
                          <p className="text-[9px] text-slate-600">Fee: ${s.platformCommission?.toFixed(2)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ============ SELLER VERIFICATION ============ */}
        {activeTab === 'sellers' && (
          <div>
            <h1 className="text-xl font-extrabold text-white mb-6">Seller Verification Queue</h1>
            {pendingSellers.length === 0 ? (
              <div className="text-center py-16 border border-dashed border-slate-800 rounded-2xl">
                <ShieldCheck size={36} className="text-green-500 mx-auto mb-3" />
                <p className="text-slate-400 text-sm">All seller applications have been processed. Great work!</p>
              </div>
            ) : (
              <div className="space-y-4">
                {pendingSellers.map(seller => (
                  <div key={seller._id} className="glass-card rounded-2xl p-5 border border-amber-500/20 bg-amber-500/5">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <p className="font-bold text-slate-200">{seller.sellerProfile?.shopName}</p>
                        <p className="text-xs text-slate-400">{seller.email}</p>
                        <p className="text-xs text-slate-500 mt-0.5">Applied: {new Date(seller.createdAt).toLocaleDateString()}</p>
                      </div>
                      <span className="text-[9px] font-black uppercase tracking-widest border border-amber-500/30 bg-amber-500/10 text-amber-400 px-2 py-1 rounded-full">PENDING REVIEW</span>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-4 text-xs">
                      {[
                        { label: 'Category', value: seller.sellerProfile?.category || 'N/A' },
                        { label: 'PAN', value: seller.sellerProfile?.panNumber || 'N/A' },
                        { label: 'GST', value: seller.sellerProfile?.gstNumber || 'N/A' },
                        { label: 'Bank Account', value: seller.sellerProfile?.bankAccount || 'N/A' },
                      ].map(item => (
                        <div key={item.label} className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800">
                          <p className="text-[9px] text-slate-500 uppercase tracking-widest font-bold mb-1">{item.label}</p>
                          <p className="font-semibold text-slate-300 truncate">{item.value}</p>
                        </div>
                      ))}
                    </div>

                    {seller.sellerProfile?.shopDescription && (
                      <p className="text-xs text-slate-400 italic mb-4 px-3 py-2 rounded-lg bg-slate-900/40 border border-slate-800">
                        "{seller.sellerProfile.shopDescription}"
                      </p>
                    )}

                    <div className="flex gap-3">
                      <button onClick={() => verifySeller(seller._id, 'verified')} disabled={verifyingId === seller._id}
                        className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white font-bold text-sm px-4 py-2.5 rounded-xl transition disabled:opacity-50">
                        <CheckCircle2 size={15} /> Approve
                      </button>
                      <button onClick={() => verifySeller(seller._id, 'rejected', 'Documents did not pass review')} disabled={verifyingId === seller._id}
                        className="flex items-center gap-2 bg-red-600/20 hover:bg-red-600/40 text-red-400 border border-red-500/30 font-bold text-sm px-4 py-2.5 rounded-xl transition disabled:opacity-50">
                        <XCircle size={15} /> Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ============ USER MANAGEMENT ============ */}
        {activeTab === 'users' && (
          <div>
            <h1 className="text-xl font-extrabold text-white mb-6">User Management</h1>
            <div className="space-y-3">
              {users.map(u => (
                <div key={u._id} className="flex items-center gap-4 p-4 rounded-2xl border border-slate-800 bg-slate-900/40 hover:border-slate-700 transition">
                  <div className="h-10 w-10 rounded-full bg-slate-700 flex items-center justify-center text-white font-bold text-sm shrink-0">
                    {u.firstName?.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-sm text-slate-200">{u.firstName} {u.lastName}</p>
                    <p className="text-xs text-slate-500">{u.email}</p>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-slate-600 mt-0.5">{u.userType}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded-full border ${u.isActive ? 'text-green-400 border-green-500/30 bg-green-500/10' : 'text-red-400 border-red-500/30 bg-red-500/10'}`}>
                      {u.isActive ? 'Active' : 'Suspended'}
                    </span>
                    {u._id !== useSelector((state: RootState) => state.auth.user?.id) && (
                      <button onClick={() => toggleUserStatus(u._id)}
                        className={`p-1.5 rounded-lg text-xs font-bold border transition ${u.isActive ? 'text-red-400 border-red-500/20 hover:bg-red-500/10' : 'text-green-400 border-green-500/20 hover:bg-green-500/10'}`}>
                        {u.isActive ? <UserX size={15} /> : <CheckCircle2 size={15} />}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ============ ANALYTICS ============ */}
        {activeTab === 'analytics' && (
          <div>
            <h1 className="text-xl font-extrabold text-white mb-6">Platform Analytics</h1>
            {monthlyRevenue.length > 0 ? (
              <div className="glass-card rounded-2xl border border-slate-800 p-6 mb-6">
                <h2 className="font-bold text-slate-200 mb-4">Monthly Revenue Breakdown</h2>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={monthlyRevenue} barCategoryGap="25%">
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="month" tick={{ fill: '#475569', fontSize: 11 }} />
                    <YAxis tick={{ fill: '#475569', fontSize: 10 }} />
                    <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12, color: '#f1f5f9' }} />
                    <Legend wrapperStyle={{ color: '#94a3b8', fontSize: 12 }} />
                    <Bar dataKey="revenue" name="GMV" fill="#6366f1" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="commission" name="Platform Revenue (5%)" fill="#22d3ee" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="text-center py-16 border border-dashed border-slate-800 rounded-2xl mb-6">
                <BarChart3 size={36} className="text-slate-700 mx-auto mb-3" />
                <p className="text-slate-400 text-sm">No sales data available yet. Data will appear after orders are delivered.</p>
              </div>
            )}

            {categoryBreakdown.length > 0 && (
              <div className="glass-card rounded-2xl border border-slate-800 p-6">
                <h2 className="font-bold text-slate-200 mb-4">Category Breakdown</h2>
                <div className="space-y-3">
                  {categoryBreakdown.map((cat: any, idx: number) => (
                    <div key={idx} className="flex items-center gap-3">
                      <div className="w-2 h-2 rounded-full" style={{ background: COLORS[idx % COLORS.length] }}></div>
                      <span className="text-xs text-slate-300 capitalize flex-1">{cat.category}</span>
                      <span className="text-xs text-slate-500">{cat.products} products</span>
                      <span className="text-xs font-bold text-brand-400">${cat.revenue?.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminDashboard;
