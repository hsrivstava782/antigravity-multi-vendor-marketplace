import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { toast } from 'react-toastify';
import {
  User, Mail, Phone, Lock, MapPin, Plus, Trash2, Edit3, Check, X,
  ShoppingBag, Heart, ChevronRight, Save, Shield, Home, Briefcase
} from 'lucide-react';
import api from '../services/api';
import type { RootState } from '../store/store';
import { updateProfileSuccess } from '../store/slices/authSlice';
import LoadingSpinner from '../components/Common/LoadingSpinner';

interface Address {
  _id: string;
  recipientName: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  label: 'home' | 'work' | 'other';
  isDefault: boolean;
}

const LABEL_ICONS = {
  home: Home,
  work: Briefcase,
  other: MapPin
};

const UserProfile: React.FC = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state: RootState) => state.auth);

  const [activeTab, setActiveTab] = useState<'profile' | 'addresses' | 'security'>('profile');
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loadingAddresses, setLoadingAddresses] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [showAddressForm, setShowAddressForm] = useState(false);

  // Profile form state
  const [profileForm, setProfileForm] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    phone: user?.phone || ''
  });
  const [savingProfile, setSavingProfile] = useState(false);

  // Password form state
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [savingPassword, setSavingPassword] = useState(false);
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);

  // Address form
  const emptyAddress: Omit<Address, '_id'> = {
    recipientName: '',
    phone: '',
    street: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
    label: 'home',
    isDefault: false
  };
  const [addressForm, setAddressForm] = useState<Omit<Address, '_id'>>(emptyAddress);
  const [savingAddress, setSavingAddress] = useState(false);

  const [orderCount, setOrderCount] = useState<number | '—'>('—');
  const [wishlistCount, setWishlistCount] = useState<number | '—'>('—');
  const [productsCount, setProductsCount] = useState<number | '—'>('—');
  const [sellerOrdersCount, setSellerOrdersCount] = useState<number | '—'>('—');

  const fetchAddresses = async () => {
    setLoadingAddresses(true);
    try {
      const res = await api.get('/users/addresses');
      if (res.data.success) setAddresses(res.data.addresses);
    } catch {
      toast.error('Failed to load addresses');
    } finally {
      setLoadingAddresses(false);
    }
  };

  const fetchStats = async () => {
    try {
      if (user?.userType === 'buyer') {
        const ordersRes = await api.get('/orders');
        if (ordersRes.data.success) {
          setOrderCount(ordersRes.data.orders.length);
        }
        const wishlistRes = await api.get('/users/wishlist');
        if (wishlistRes.data.success) {
          setWishlistCount(wishlistRes.data.wishlist.length);
        }
      } else if (user?.userType === 'seller') {
        const productsRes = await api.get('/seller/products');
        if (productsRes.data.success) {
          setProductsCount(productsRes.data.products.length);
        }
        const ordersRes = await api.get('/seller/orders');
        if (ordersRes.data.success) {
          setSellerOrdersCount(ordersRes.data.orders.length);
        }
      }
    } catch (err) {
      console.error('Failed to load quick stats', err);
    }
  };

  useEffect(() => {
    fetchAddresses();
    fetchStats();
  }, [user?.userType]);

  const getStatsConfig = () => {
    if (user?.userType === 'seller') {
      return [
        { label: 'Products Listed', value: productsCount, icon: ShoppingBag, color: 'text-indigo-400' },
        { label: 'Orders Fulfilling', value: sellerOrdersCount, icon: Briefcase, color: 'text-pink-400' },
        { label: 'Saved Addresses', value: addresses.length, icon: MapPin, color: 'text-cyan-400' }
      ];
    }
    return [
      { label: 'Orders Placed', value: orderCount, icon: ShoppingBag, color: 'text-indigo-400' },
      { label: 'Wishlist Items', value: wishlistCount, icon: Heart, color: 'text-pink-400' },
      { label: 'Saved Addresses', value: addresses.length, icon: MapPin, color: 'text-cyan-400' }
    ];
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await api.put('/users/profile', profileForm);
      if (res.data.success) {
        dispatch(updateProfileSuccess(res.data.user));
        toast.success('Profile updated successfully!');
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    if (passwordForm.newPassword.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }
    setSavingPassword(true);
    try {
      const res = await api.put('/users/change-password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword
      });
      if (res.data.success) {
        toast.success('Password changed successfully!');
        setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to change password');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAddress(true);
    try {
      if (editingAddressId) {
        const res = await api.put(`/users/addresses/${editingAddressId}`, addressForm);
        if (res.data.success) {
          setAddresses(res.data.addresses);
          toast.success('Address updated');
          setEditingAddressId(null);
          setShowAddressForm(false);
        }
      } else {
        const res = await api.post('/users/addresses', addressForm);
        if (res.data.success) {
          setAddresses(res.data.addresses);
          toast.success('Address added');
          setShowAddressForm(false);
        }
      }
      setAddressForm(emptyAddress);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to save address');
    } finally {
      setSavingAddress(false);
    }
  };

  const handleDeleteAddress = async (addressId: string) => {
    try {
      const res = await api.delete(`/users/addresses/${addressId}`);
      if (res.data.success) {
        setAddresses(res.data.addresses);
        toast.success('Address removed');
      }
    } catch {
      toast.error('Failed to delete address');
    }
  };

  const startEditAddress = (address: Address) => {
    setAddressForm({
      recipientName: address.recipientName,
      phone: address.phone,
      street: address.street,
      city: address.city,
      state: address.state,
      postalCode: address.postalCode,
      country: address.country,
      label: address.label,
      isDefault: address.isDefault
    });
    setEditingAddressId(address._id);
    setShowAddressForm(true);
  };

  const cancelAddressForm = () => {
    setShowAddressForm(false);
    setEditingAddressId(null);
    setAddressForm(emptyAddress);
  };

  const tabs = [
    { key: 'profile', label: 'Profile', icon: User },
    { key: 'addresses', label: 'Addresses', icon: MapPin },
    { key: 'security', label: 'Security', icon: Shield }
  ] as const;

  return (
    <div className="flex-grow min-h-screen bg-slate-950 py-10 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8 flex items-center gap-5">
          <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center text-white text-2xl font-extrabold shadow-lg shadow-indigo-500/30">
            {user?.firstName?.charAt(0)?.toUpperCase()}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">{user?.firstName} {user?.lastName}</h1>
            <p className="text-slate-400 text-sm flex items-center gap-1.5 mt-0.5">
              <Mail size={13} />
              {user?.email}
            </p>
            <div className="mt-1 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-brand-500/10 border border-brand-500/25 text-brand-400 text-xs font-semibold uppercase tracking-wider">
              {user?.userType}
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-3 mb-8">
          {getStatsConfig().map((stat) => (
            <div key={stat.label} className="glass-panel rounded-xl p-4 flex items-center gap-3">
              <stat.icon size={20} className={stat.color} />
              <div>
                <p className="text-lg font-bold text-white">{stat.value}</p>
                <p className="text-xs text-slate-400">{stat.label}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="glass-panel rounded-2xl overflow-hidden">
          {/* Tab Navigation */}
          <div className="flex border-b border-slate-800">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-2 px-6 py-4 text-sm font-medium transition-colors ${
                  activeTab === tab.key
                    ? 'text-brand-400 border-b-2 border-brand-500 bg-brand-500/5'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <tab.icon size={16} />
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-6">
            {/* ─── Profile Tab ─── */}
            {activeTab === 'profile' && (
              <form onSubmit={handleSaveProfile} className="space-y-5">
                <h2 className="text-lg font-semibold text-white mb-1">Personal Information</h2>
                <p className="text-sm text-slate-400 mb-5">Update your name and contact details.</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">First Name</label>
                    <input
                      type="text"
                      value={profileForm.firstName}
                      onChange={(e) => setProfileForm({ ...profileForm, firstName: e.target.value })}
                      className="glass-input w-full px-4 py-2.5 rounded-lg text-sm text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Last Name</label>
                    <input
                      type="text"
                      value={profileForm.lastName}
                      onChange={(e) => setProfileForm({ ...profileForm, lastName: e.target.value })}
                      className="glass-input w-full px-4 py-2.5 rounded-lg text-sm text-white"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Email Address</label>
                  <div className="relative">
                    <Mail size={15} className="absolute left-3.5 top-3 text-slate-500" />
                    <input
                      type="email"
                      value={user?.email || ''}
                      disabled
                      className="glass-input w-full pl-9 pr-4 py-2.5 rounded-lg text-sm text-slate-400 opacity-60 cursor-not-allowed"
                    />
                  </div>
                  <p className="text-xs text-slate-500 mt-1.5">Email cannot be changed after registration.</p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Phone Number</label>
                  <div className="relative">
                    <Phone size={15} className="absolute left-3.5 top-3 text-slate-500" />
                    <input
                      type="tel"
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                      className="glass-input w-full pl-9 pr-4 py-2.5 rounded-lg text-sm text-white"
                      placeholder="+91 XXXXX XXXXX"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="flex items-center gap-2 bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white font-semibold px-6 py-2.5 rounded-lg text-sm transition"
                  >
                    <Save size={15} />
                    {savingProfile ? 'Saving...' : 'Save Profile'}
                  </button>
                </div>
              </form>
            )}

            {/* ─── Addresses Tab ─── */}
            {activeTab === 'addresses' && (
              <div>
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <h2 className="text-lg font-semibold text-white">Saved Addresses</h2>
                    <p className="text-sm text-slate-400 mt-0.5">Manage your delivery addresses.</p>
                  </div>
                  {!showAddressForm && (
                    <button
                      onClick={() => setShowAddressForm(true)}
                      className="flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white font-semibold px-4 py-2 rounded-lg text-sm transition"
                    >
                      <Plus size={15} /> Add Address
                    </button>
                  )}
                </div>

                {/* Address Form */}
                {showAddressForm && (
                  <form onSubmit={handleSaveAddress} className="mb-6 p-5 rounded-xl border border-brand-500/30 bg-brand-500/5">
                    <h3 className="text-sm font-semibold text-brand-300 mb-4">
                      {editingAddressId ? 'Edit Address' : 'New Address'}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                      {[
                        { key: 'recipientName', label: 'Recipient Name', placeholder: 'Full Name' },
                        { key: 'phone', label: 'Phone', placeholder: '+91 XXXXX XXXXX' },
                        { key: 'street', label: 'Street Address', placeholder: 'Flat No., Building, Street' },
                        { key: 'city', label: 'City', placeholder: 'City' },
                        { key: 'state', label: 'State', placeholder: 'State' },
                        { key: 'postalCode', label: 'Postal Code', placeholder: '400001' }
                      ].map(({ key, label, placeholder }) => (
                        <div key={key}>
                          <label className="block text-xs text-slate-400 mb-1">{label}</label>
                          <input
                            type="text"
                            value={addressForm[key as keyof typeof addressForm] as string}
                            onChange={(e) => setAddressForm({ ...addressForm, [key]: e.target.value })}
                            className="glass-input w-full px-3 py-2 rounded-lg text-sm text-white"
                            placeholder={placeholder}
                            required
                          />
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div>
                        <label className="block text-xs text-slate-400 mb-1">Label</label>
                        <select
                          value={addressForm.label}
                          onChange={(e) => setAddressForm({ ...addressForm, label: e.target.value as typeof addressForm.label })}
                          className="glass-input w-full px-3 py-2 rounded-lg text-sm text-white"
                        >
                          <option value="home">Home</option>
                          <option value="work">Work</option>
                          <option value="other">Other</option>
                        </select>
                      </div>
                      <div className="flex items-end pb-1">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={addressForm.isDefault}
                            onChange={(e) => setAddressForm({ ...addressForm, isDefault: e.target.checked })}
                            className="rounded border-slate-600 bg-slate-800 text-brand-500"
                          />
                          <span className="text-sm text-slate-300">Set as default</span>
                        </label>
                      </div>
                    </div>

                    <div className="flex gap-3">
                      <button
                        type="submit"
                        disabled={savingAddress}
                        className="flex items-center gap-2 bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white font-semibold px-5 py-2 rounded-lg text-sm transition"
                      >
                        <Check size={14} />
                        {savingAddress ? 'Saving...' : 'Save Address'}
                      </button>
                      <button
                        type="button"
                        onClick={cancelAddressForm}
                        className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold px-5 py-2 rounded-lg text-sm transition"
                      >
                        <X size={14} /> Cancel
                      </button>
                    </div>
                  </form>
                )}

                {/* Addresses List */}
                {loadingAddresses ? (
                  <div className="flex justify-center py-10"><LoadingSpinner /></div>
                ) : addresses.length === 0 ? (
                  <div className="text-center py-12">
                    <MapPin size={40} className="mx-auto text-slate-700 mb-3" />
                    <p className="text-slate-400 text-sm">No saved addresses yet.</p>
                    <p className="text-slate-500 text-xs mt-1">Add a delivery address to speed up checkout.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {addresses.map((addr) => {
                      const LabelIcon = LABEL_ICONS[addr.label] || MapPin;
                      return (
                        <div
                          key={addr._id}
                          className={`relative p-4 rounded-xl border transition-all ${
                            addr.isDefault
                              ? 'border-brand-500/50 bg-brand-500/5'
                              : 'border-slate-800 bg-slate-900/50 hover:border-slate-700'
                          }`}
                        >
                          {addr.isDefault && (
                            <span className="absolute top-3 right-3 text-[10px] font-bold px-2 py-0.5 rounded-full bg-brand-500/20 text-brand-400 border border-brand-500/30 uppercase tracking-wider">
                              Default
                            </span>
                          )}
                          <div className="flex items-start gap-3">
                            <div className="h-9 w-9 rounded-lg bg-slate-800 flex items-center justify-center shrink-0">
                              <LabelIcon size={16} className="text-slate-400" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-0.5">
                                <p className="font-semibold text-white text-sm">{addr.recipientName}</p>
                                <span className="text-[10px] text-slate-500 capitalize">{addr.label}</span>
                              </div>
                              <p className="text-sm text-slate-400 leading-relaxed">
                                {addr.street}, {addr.city}, {addr.state} - {addr.postalCode}
                              </p>
                              <p className="text-xs text-slate-500 mt-0.5">{addr.phone} · {addr.country}</p>
                            </div>
                          </div>
                          <div className="flex gap-2 mt-3 ml-12">
                            <button
                              onClick={() => startEditAddress(addr)}
                              className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-brand-400 transition"
                            >
                              <Edit3 size={12} /> Edit
                            </button>
                            <span className="text-slate-700">·</span>
                            <button
                              onClick={() => handleDeleteAddress(addr._id)}
                              className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-red-400 transition"
                            >
                              <Trash2 size={12} /> Delete
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ─── Security Tab ─── */}
            {activeTab === 'security' && (
              <form onSubmit={handleSavePassword} className="space-y-5">
                <h2 className="text-lg font-semibold text-white mb-1">Change Password</h2>
                <p className="text-sm text-slate-400 mb-5">Keep your account secure with a strong, unique password.</p>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Current Password</label>
                  <div className="relative">
                    <Lock size={15} className="absolute left-3.5 top-3 text-slate-500" />
                    <input
                      type={showCurrentPass ? 'text' : 'password'}
                      value={passwordForm.currentPassword}
                      onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                      className="glass-input w-full pl-9 pr-10 py-2.5 rounded-lg text-sm text-white"
                      required
                      placeholder="Enter current password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPass(!showCurrentPass)}
                      className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-300 text-xs"
                    >
                      {showCurrentPass ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">New Password</label>
                  <div className="relative">
                    <Lock size={15} className="absolute left-3.5 top-3 text-slate-500" />
                    <input
                      type={showNewPass ? 'text' : 'password'}
                      value={passwordForm.newPassword}
                      onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                      className="glass-input w-full pl-9 pr-10 py-2.5 rounded-lg text-sm text-white"
                      required
                      minLength={8}
                      placeholder="At least 8 characters"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPass(!showNewPass)}
                      className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-300 text-xs"
                    >
                      {showNewPass ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Confirm New Password</label>
                  <div className="relative">
                    <Lock size={15} className="absolute left-3.5 top-3 text-slate-500" />
                    <input
                      type="password"
                      value={passwordForm.confirmPassword}
                      onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                      className={`glass-input w-full pl-9 pr-4 py-2.5 rounded-lg text-sm text-white ${
                        passwordForm.confirmPassword && passwordForm.confirmPassword !== passwordForm.newPassword
                          ? 'border-red-500/50 focus:border-red-500'
                          : ''
                      }`}
                      required
                      placeholder="Re-enter new password"
                    />
                  </div>
                  {passwordForm.confirmPassword && passwordForm.confirmPassword !== passwordForm.newPassword && (
                    <p className="text-xs text-red-400 mt-1.5">Passwords do not match</p>
                  )}
                </div>

                {/* Password Strength Tips */}
                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
                  <p className="text-xs font-semibold text-slate-300 mb-2">Password requirements:</p>
                  {[
                    { label: 'At least 8 characters', met: passwordForm.newPassword.length >= 8 },
                    { label: 'Contains a number', met: /\d/.test(passwordForm.newPassword) },
                    { label: 'Contains a symbol (!@#$...)', met: /[!@#$%^&*]/.test(passwordForm.newPassword) }
                  ].map((req) => (
                    <div key={req.label} className="flex items-center gap-2 mt-1">
                      {req.met ? (
                        <Check size={12} className="text-green-400" />
                      ) : (
                        <X size={12} className="text-slate-600" />
                      )}
                      <span className={`text-xs ${req.met ? 'text-green-400' : 'text-slate-500'}`}>{req.label}</span>
                    </div>
                  ))}
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={savingPassword || !passwordForm.currentPassword || !passwordForm.newPassword || passwordForm.newPassword !== passwordForm.confirmPassword}
                    className="flex items-center gap-2 bg-brand-600 hover:bg-brand-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold px-6 py-2.5 rounded-lg text-sm transition"
                  >
                    <Shield size={15} />
                    {savingPassword ? 'Updating...' : 'Update Password'}
                  </button>
                </div>

                {/* Account Security Info */}
                <div className="mt-6 pt-6 border-t border-slate-800">
                  <h3 className="text-sm font-semibold text-white mb-3">Account Activity</h3>
                  <div className="space-y-2">
                    {[
                      { label: 'Account Created', value: 'Saved in your account settings' },
                      { label: 'Two-Factor Auth', value: 'Not enabled (coming soon)' },
                      { label: 'Active Sessions', value: 'Current session only' }
                    ].map((item) => (
                      <div key={item.label} className="flex items-center justify-between py-2.5 border-b border-slate-800/50 last:border-0">
                        <span className="text-sm text-slate-400">{item.label}</span>
                        <span className="text-sm text-slate-300 font-medium flex items-center gap-1">
                          {item.value}
                          <ChevronRight size={13} className="text-slate-600" />
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserProfile;
