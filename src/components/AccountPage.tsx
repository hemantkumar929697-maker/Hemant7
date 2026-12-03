import { useEffect, useState } from 'react';
import { Heart, LogOut, MapPin, Package, Plus, Trash2, User } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { formatDateShort, formatInr } from '../lib/format';
import type { Address, Order, Product, UserProfile } from '../types';
import { ProductCard } from './ProductCard';

interface AccountPageProps {
  user: UserProfile | null;
  token: string | null;
  wishlistProducts: Product[];
  onAuthSuccess: (token: string, user: UserProfile) => void;
  onLogout: () => void;
  onUserUpdated: (user: UserProfile) => void;
  onToggleWishlist: (productId: string) => void;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

export function AccountPage({
  user,
  token,
  wishlistProducts,
  onAuthSuccess,
  onLogout,
  onUserUpdated,
  onToggleWishlist,
  onSelectProduct,
  onQuickAdd,
}: AccountPageProps) {
  const [authTab, setAuthTab] = useState<'login' | 'signup' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [demoResetPreview, setDemoResetPreview] = useState<string | null>(null);
  const [authMsg, setAuthMsg] = useState<string | null>(null);
  const [authErr, setAuthErr] = useState<string | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(false);

  const [activeTab, setActiveTab] = useState<'profile' | 'orders' | 'addresses' | 'wishlist'>('profile');
  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);

  // Profile edit state
  const [editName, setEditName] = useState(user?.name || '');
  const [editPhone, setEditPhone] = useState(user?.phone || '');
  const [profileSavedMsg, setProfileSavedMsg] = useState<string | null>(null);

  // New Address state
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [addrName, setAddrName] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrLine1, setAddrLine1] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrState, setAddrState] = useState('');
  const [addrPin, setAddrPin] = useState('');

  useEffect(() => {
    if (user && token) {
      setEditName(user.name);
      setEditPhone(user.phone);
      apiFetch<{ orders: Order[] }>('/api/account/orders', { token })
        .then((r) => setOrders(r.orders))
        .catch(() => undefined);
      apiFetch<{ addresses: Address[] }>('/api/account/addresses', { token })
        .then((r) => setAddresses(r.addresses))
        .catch(() => undefined);
    }
  }, [user, token]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthErr(null);
    setAuthMsg(null);
    setLoadingAuth(true);
    try {
      const res = await apiFetch<{ token: string; user: UserProfile }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      onAuthSuccess(res.token, res.user);
    } catch (err) {
      setAuthErr(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setLoadingAuth(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthErr(null);
    setAuthMsg(null);
    setLoadingAuth(true);
    try {
      const res = await apiFetch<{ token: string; user: UserProfile }>('/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify({ name, email, phone, password }),
      });
      onAuthSuccess(res.token, res.user);
    } catch (err) {
      setAuthErr(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setLoadingAuth(false);
    }
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthErr(null);
    setAuthMsg(null);
    setDemoResetPreview(null);
    setLoadingAuth(true);
    try {
      const res = await apiFetch<{ message: string; demoResetCode: string | null }>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setAuthMsg(res.message);
      if (res.demoResetCode) {
        setDemoResetPreview(res.demoResetCode);
      }
    } catch (err) {
      setAuthErr(err instanceof Error ? err.message : 'Unable to generate reset code.');
    } finally {
      setLoadingAuth(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthErr(null);
    setAuthMsg(null);
    setLoadingAuth(true);
    try {
      const res = await apiFetch<{ ok: boolean; message: string }>('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ email, resetCode, newPassword }),
      });
      setAuthMsg(res.message);
      setDemoResetPreview(null);
      setAuthTab('login');
    } catch (err) {
      setAuthErr(err instanceof Error ? err.message : 'Reset failed.');
    } finally {
      setLoadingAuth(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setProfileSavedMsg(null);
    try {
      const res = await apiFetch<{ user: UserProfile }>('/api/account/profile', {
        method: 'PUT',
        token,
        body: JSON.stringify({ name: editName, phone: editPhone }),
      });
      onUserUpdated(res.user);
      setProfileSavedMsg('Profile updated.');
    } catch {
      setProfileSavedMsg('Unable to update profile.');
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const res = await apiFetch<{ addresses: Address[] }>('/api/account/addresses', {
      method: 'POST',
      token,
      body: JSON.stringify({
        fullName: addrName,
        phone: addrPhone,
        line1: addrLine1,
        city: addrCity,
        state: addrState,
        postalCode: addrPin,
        isDefault: addresses.length === 0,
      }),
    });
    setAddresses(res.addresses);
    setShowAddAddress(false);
    setAddrName('');
    setAddrPhone('');
    setAddrLine1('');
    setAddrCity('');
    setAddrState('');
    setAddrPin('');
  };

  const handleDeleteAddress = async (id: string) => {
    if (!token) return;
    await apiFetch(`/api/account/addresses/${id}`, { method: 'DELETE', token });
    setAddresses((prev) => prev.filter((a) => a.id !== id));
  };

  if (!user) {
    return (
      <section className="max-w-lg mx-auto px-4 sm:px-6 py-14 sm:py-20">
        <div className="bg-white border border-[#E4DDD0] p-8 space-y-6">
          <div className="text-center space-y-2">
            <p className="text-xs tracking-[0.2em] uppercase text-[#8C6A2E]">Private Client Portal</p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#141417]">
              {authTab === 'login' ? 'Sign In' : authTab === 'signup' ? 'Create Account' : 'Reset Password'}
            </h1>
          </div>

          <div className="grid grid-cols-3 border border-[#E4DDD0] bg-[#FAF7F2] p-1 text-xs">
            <button
              type="button"
              onClick={() => {
                setAuthTab('login');
                setAuthErr(null);
              }}
              className={`py-2 font-medium uppercase tracking-wider cursor-pointer ${
                authTab === 'login' ? 'bg-[#0B0B0D] text-[#FAF7F2]' : 'text-[#4B453C]'
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab('signup');
                setAuthErr(null);
              }}
              className={`py-2 font-medium uppercase tracking-wider cursor-pointer ${
                authTab === 'signup' ? 'bg-[#0B0B0D] text-[#FAF7F2]' : 'text-[#4B453C]'
              }`}
            >
              Sign Up
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab('forgot');
                setAuthErr(null);
              }}
              className={`py-2 font-medium uppercase tracking-wider cursor-pointer ${
                authTab === 'forgot' ? 'bg-[#0B0B0D] text-[#FAF7F2]' : 'text-[#4B453C]'
              }`}
            >
              Forgot
            </button>
          </div>

          {authErr && (
            <div className="p-3 bg-[#9E2A2B]/10 border border-[#9E2A2B]/30 text-xs text-[#9E2A2B]">
              {authErr}
            </div>
          )}
          {authMsg && (
            <div className="p-3 bg-[#2E5E3E]/10 border border-[#2E5E3E]/30 text-xs text-[#2E5E3E]">
              {authMsg}
            </div>
          )}

          {authTab === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs text-[#4B453C] mb-1.5">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D8CFC0] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-[#4B453C] mb-1.5">Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D8CFC0] text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={loadingAuth}
                className="w-full py-3 bg-[#0B0B0D] text-[#FAF7F2] text-xs font-semibold tracking-[0.16em] uppercase hover:bg-[#8C6A2E] transition-colors cursor-pointer"
              >
                {loadingAuth ? 'Signing In...' : 'Sign In'}
              </button>

              <div className="pt-3 border-t border-[#F0EAE0] text-center">
                <button
                  type="button"
                  onClick={() => {
                    setEmail('aarav.demo@aurelialuxe.example');
                    setPassword('DemoClient#2026');
                  }}
                  className="text-xs text-[#8C6A2E] hover:underline cursor-pointer"
                >
                  Fill Sample Demo Customer Credentials
                </button>
              </div>
            </form>
          )}

          {authTab === 'signup' && (
            <form onSubmit={handleSignup} className="space-y-4">
              <div>
                <label className="block text-xs text-[#4B453C] mb-1.5">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D8CFC0] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-[#4B453C] mb-1.5">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D8CFC0] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-[#4B453C] mb-1.5">Phone Number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98200 00000"
                  className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D8CFC0] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-[#4B453C] mb-1.5">Password (min 8 characters)</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D8CFC0] text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={loadingAuth}
                className="w-full py-3 bg-[#0B0B0D] text-[#FAF7F2] text-xs font-semibold tracking-[0.16em] uppercase hover:bg-[#8C6A2E] transition-colors cursor-pointer"
              >
                {loadingAuth ? 'Creating Account...' : 'Create Client Account'}
              </button>
            </form>
          )}

          {authTab === 'forgot' && (
            <div className="space-y-6">
              <form onSubmit={handleRequestReset} className="space-y-3">
                <div>
                  <label className="block text-xs text-[#4B453C] mb-1.5">Registered Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D8CFC0] text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loadingAuth}
                  className="w-full py-2.5 border border-[#0B0B0D] text-[#0B0B0D] text-xs font-semibold tracking-[0.14em] uppercase hover:bg-[#0B0B0D] hover:text-[#FAF7F2] transition-colors cursor-pointer"
                >
                  Generate Demo Reset Code
                </button>
              </form>

              {demoResetPreview && (
                <div className="p-3 bg-[#FAF7F2] border border-[#C6A467] text-xs">
                  Demo Reset Code: <span className="font-mono font-bold text-[#0B0B0D]">{demoResetPreview}</span>
                </div>
              )}

              <form onSubmit={handleConfirmReset} className="space-y-3 pt-4 border-t border-[#F0EAE0]">
                <div>
                  <label className="block text-xs text-[#4B453C] mb-1.5">Reset Code</label>
                  <input
                    type="text"
                    required
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value)}
                    placeholder="8-character code"
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D8CFC0] text-sm font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#4B453C] mb-1.5">New Password (min 8 chars)</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D8CFC0] text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loadingAuth}
                  className="w-full py-3 bg-[#0B0B0D] text-[#FAF7F2] text-xs font-semibold tracking-[0.16em] uppercase cursor-pointer"
                >
                  Update Password
                </button>
              </form>
            </div>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E4DDD0] pb-6 mb-8">
        <div>
          <p className="text-xs tracking-[0.2em] uppercase text-[#8C6A2E] mb-1">Private Client Suite</p>
          <h1 className="font-display text-4xl font-semibold text-[#141417]">Welcome, {user.name}</h1>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-2 px-4 py-2 border border-[#D8CFC0] text-xs uppercase tracking-wider text-[#4B453C] hover:text-[#0B0B0D] hover:border-[#0B0B0D] cursor-pointer self-start"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Account Navigation */}
        <aside className="lg:col-span-3 bg-white border border-[#E4DDD0] p-3 space-y-1">
          {[
            { id: 'profile', label: 'Client Profile', icon: User },
            { id: 'orders', label: `Order History (${orders.length})`, icon: Package },
            { id: 'addresses', label: `Saved Addresses (${addresses.length})`, icon: MapPin },
            { id: 'wishlist', label: `Wishlist (${wishlistProducts.length})`, icon: Heart },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`w-full flex items-center gap-3 px-4 py-3 text-xs font-medium tracking-wider uppercase text-left transition-colors cursor-pointer ${
                  activeTab === tab.id ? 'bg-[#0B0B0D] text-[#FAF7F2]' : 'text-[#4B453C] hover:bg-[#FAF7F2]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Tab Viewport */}
        <div className="lg:col-span-9">
          {activeTab === 'profile' && (
            <div className="bg-white border border-[#E4DDD0] p-6 sm:p-8 space-y-6">
              <h2 className="font-display text-2xl font-semibold text-[#141417]">Client Profile</h2>
              <form onSubmit={handleSaveProfile} className="space-y-4 max-w-md">
                <div>
                  <label className="block text-xs text-[#4B453C] mb-1.5">Full Name</label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D8CFC0] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#4B453C] mb-1.5">Email Address</label>
                  <input
                    type="email"
                    disabled
                    value={user.email}
                    className="w-full px-3.5 py-2.5 bg-[#F2EDE4] border border-[#E4DDD0] text-sm text-[#6E6559]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#4B453C] mb-1.5">Phone Number</label>
                  <input
                    type="tel"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D8CFC0] text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#0B0B0D] text-[#FAF7F2] text-xs font-semibold uppercase tracking-wider cursor-pointer"
                >
                  Save Profile
                </button>
                {profileSavedMsg && <p className="text-xs text-[#2E5E3E]">{profileSavedMsg}</p>}
              </form>
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="space-y-4">
              {orders.length === 0 ? (
                <div className="bg-white border border-[#E4DDD0] p-10 text-center text-sm text-[#6E6559]">
                  No orders recorded on this account yet.
                </div>
              ) : (
                orders.map((ord) => (
                  <div key={ord.id} className="bg-white border border-[#E4DDD0] p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F0EAE0] pb-4">
                      <div>
                        <p className="font-mono text-sm font-semibold text-[#0B0B0D]">{ord.orderNumber}</p>
                        <p className="text-xs text-[#6E6559]">
                          {formatDateShort(ord.createdAt)} · {ord.paymentMethod}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono text-base font-semibold text-[#0B0B0D] tabular-nums">
                          {formatInr(ord.totalInr)}
                        </p>
                        <p className="text-xs font-medium text-[#8C6A2E]">{ord.status}</p>
                      </div>
                    </div>
                    <div className="space-y-2 text-xs">
                      {ord.items.map((it, i) => (
                        <div key={i} className="flex justify-between text-[#4B453C]">
                          <span>
                            {it.name} ({it.selectedVariant}, {it.selectedSize}) × {it.quantity}
                          </span>
                          <span className="font-mono tabular-nums">{formatInr(it.unitPriceInr * it.quantity)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'addresses' && (
            <div className="bg-white border border-[#E4DDD0] p-6 sm:p-8 space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-semibold text-[#141417]">Saved Delivery Vaults</h2>
                <button
                  type="button"
                  onClick={() => setShowAddAddress((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B0B0D] text-[#FAF7F2] text-xs uppercase tracking-wider cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Address</span>
                </button>
              </div>

              {showAddAddress && (
                <form onSubmit={handleAddAddress} className="bg-[#FAF7F2] border border-[#E4DDD0] p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    required
                    placeholder="Recipient Name"
                    value={addrName}
                    onChange={(e) => setAddrName(e.target.value)}
                    className="px-3 py-2 bg-white border border-[#D8CFC0] text-sm"
                  />
                  <input
                    required
                    placeholder="Mobile Number"
                    value={addrPhone}
                    onChange={(e) => setAddrPhone(e.target.value)}
                    className="px-3 py-2 bg-white border border-[#D8CFC0] text-sm"
                  />
                  <input
                    required
                    placeholder="Street Address"
                    value={addrLine1}
                    onChange={(e) => setAddrLine1(e.target.value)}
                    className="sm:col-span-2 px-3 py-2 bg-white border border-[#D8CFC0] text-sm"
                  />
                  <input
                    required
                    placeholder="City"
                    value={addrCity}
                    onChange={(e) => setAddrCity(e.target.value)}
                    className="px-3 py-2 bg-white border border-[#D8CFC0] text-sm"
                  />
                  <input
                    required
                    placeholder="State"
                    value={addrState}
                    onChange={(e) => setAddrState(e.target.value)}
                    className="px-3 py-2 bg-white border border-[#D8CFC0] text-sm"
                  />
                  <input
                    required
                    placeholder="PIN Code"
                    value={addrPin}
                    onChange={(e) => setAddrPin(e.target.value)}
                    className="px-3 py-2 bg-white border border-[#D8CFC0] text-sm font-mono"
                  />
                  <button
                    type="submit"
                    className="px-5 py-2 bg-[#0B0B0D] text-[#FAF7F2] text-xs uppercase tracking-wider cursor-pointer"
                  >
                    Save Address
                  </button>
                </form>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {addresses.map((addr) => (
                  <div key={addr.id} className="border border-[#E4DDD0] p-4 flex justify-between gap-3 text-xs">
                    <div className="space-y-1">
                      <p className="font-semibold text-[#141417]">
                        {addr.fullName} {addr.isDefault && <span className="text-[#8C6A2E]">· Default</span>}
                      </p>
                      <p className="text-[#4B453C]">{addr.line1}</p>
                      <p className="text-[#4B453C]">
                        {addr.city}, {addr.state} {addr.postalCode}
                      </p>
                      <p className="text-[#6E6559]">{addr.phone}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(addr.id)}
                      aria-label="Delete address"
                      className="text-[#8C8275] hover:text-[#9E2A2B] self-start cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'wishlist' && (
            <div>
              {wishlistProducts.length === 0 ? (
                <div className="bg-white border border-[#E4DDD0] p-10 text-center text-sm text-[#6E6559]">
                  No pieces saved to your wishlist yet. Tap the heart icon on any piece to curate your personal edit.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {wishlistProducts.map((p) => (
                    <ProductCard
                      key={p.id}
                      product={p}
                      isWishlisted={true}
                      onSelect={onSelectProduct}
                      onQuickAdd={onQuickAdd}
                      onToggleWishlist={onToggleWishlist}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
