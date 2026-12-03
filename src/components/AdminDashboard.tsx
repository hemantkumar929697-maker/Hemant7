import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Boxes,
  Edit3,
  Image as ImageIcon,
  Layers,
  LogOut,
  PackageCheck,
  Plus,
  ShieldCheck,
  Tag,
  Trash2,
  Users,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { formatDateShort, formatInr } from '../lib/format';
import type { Banner, CategoryName, Coupon, Order, PlateSilhouette, Product, UserProfile } from '../types';

interface AdminDashboardProps {
  user: UserProfile | null;
  token: string | null;
  onAdminAuthSuccess: (token: string, user: UserProfile) => void;
  onLogout: () => void;
  onStorefrontUpdated: () => void;
}

interface AnalyticsPayload {
  isDemoAnalytics: boolean;
  kpis: {
    totalRevenueInr: number;
    totalOrders: number;
    avgOrderValueInr: number;
    totalCustomers: number;
    totalProducts: number;
    lowStockCount: number;
  };
  categoryBreakdown: Array<{ category: string; revenueInr: number }>;
  monthlyDemoSeries: Array<{ month: string; revenueInr: number; orders: number }>;
  lowStockProducts: Product[];
}

interface CustomerSummary {
  id: string;
  name: string;
  email: string;
  phone: string;
  createdAt: string;
  orderCount: number;
  totalSpentInr: number;
}

const CATEGORIES: CategoryName[] = [
  'Gold Jewellery',
  'Diamond Jewellery',
  'Silver Jewellery',
  'Bridal Jewellery',
  'Rings',
  'Necklaces',
  'Earrings',
  'Bracelets',
  "Men's Jewellery",
];

const SILHOUETTES: PlateSilhouette[] = [
  'solitaire-ring',
  'eternity-band',
  'signet-ring',
  'collar-necklace',
  'pendant-necklace',
  'bridal-choker',
  'drop-earrings',
  'stud-earrings',
  'hoop-earrings',
  'bangle-cuff',
  'tennis-bracelet',
  'chain-bracelet',
  'cufflinks',
];

export function AdminDashboard({
  user,
  token,
  onAdminAuthSuccess,
  onLogout,
  onStorefrontUpdated,
}: AdminDashboardProps) {
  const [bootstrap, setBootstrap] = useState<{
    hasPasscodeEnv: boolean;
    hasAdminUser: boolean;
    requiresClaim: boolean;
  } | null>(null);

  const [authName, setAuthName] = useState('Atelier Director');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authPasscode, setAuthPasscode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [activeSection, setActiveSection] = useState<
    'analytics' | 'products' | 'inventory' | 'orders' | 'customers' | 'coupons' | 'banners'
  >('analytics');

  const [analytics, setAnalytics] = useState<AnalyticsPayload | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  // Product Form State
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);
  const [isNewProduct, setIsNewProduct] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);

  // Coupon Form State
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponDesc, setNewCouponDesc] = useState('');
  const [newCouponType, setNewCouponType] = useState<'percent' | 'flat'>('percent');
  const [newCouponValue, setNewCouponValue] = useState('10');
  const [newCouponMin, setNewCouponMin] = useState('25000');

  const isAdmin = Boolean(user && user.role === 'admin' && token);

  useEffect(() => {
    apiFetch<{ hasPasscodeEnv: boolean; hasAdminUser: boolean; requiresClaim: boolean }>('/api/admin/bootstrap-status')
      .then(setBootstrap)
      .catch(() => undefined);
  }, []);

  const loadAllAdminData = useCallback(async () => {
    if (!token || user?.role !== 'admin') return;
    setLoadingData(true);
    try {
      const [an, pr, or, cu, cp, bn] = await Promise.all([
        apiFetch<AnalyticsPayload>('/api/admin/analytics', { token }),
        apiFetch<{ products: Product[] }>('/api/admin/products', { token }),
        apiFetch<{ orders: Order[] }>('/api/admin/orders', { token }),
        apiFetch<{ customers: CustomerSummary[] }>('/api/admin/customers', { token }),
        apiFetch<{ coupons: Coupon[] }>('/api/admin/coupons', { token }),
        apiFetch<{ banners: Banner[] }>('/api/admin/banners', { token }),
      ]);
      setAnalytics(an);
      setProducts(pr.products);
      setOrders(or.orders);
      setCustomers(cu.customers);
      setCoupons(cp.coupons);
      setBanners(bn.banners);
    } catch {
      // handled gracefully
    } finally {
      setLoadingData(false);
    }
  }, [token, user?.role]);

  useEffect(() => {
    if (isAdmin) {
      loadAllAdminData();
    }
  }, [isAdmin, loadAllAdminData]);

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: UserProfile }>('/api/admin/claim', {
        method: 'POST',
        body: JSON.stringify({ name: authName, email: authEmail, password: authPassword }),
      });
      onAdminAuthSuccess(res.token, res.user);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to claim admin access.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: UserProfile }>('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify(
          bootstrap?.hasPasscodeEnv
            ? { passcode: authPasscode }
            : { email: authEmail, password: authPassword },
        ),
      });
      onAdminAuthSuccess(res.token, res.user);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Admin authentication failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !editingProduct) return;
    setSavingProduct(true);
    try {
      if (isNewProduct) {
        await apiFetch('/api/admin/products', {
          method: 'POST',
          token,
          body: JSON.stringify(editingProduct),
        });
      } else if (editingProduct.id) {
        await apiFetch(`/api/admin/products/${editingProduct.id}`, {
          method: 'PUT',
          token,
          body: JSON.stringify(editingProduct),
        });
      }
      setEditingProduct(null);
      await loadAllAdminData();
      onStorefrontUpdated();
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!token) return;
    await apiFetch(`/api/admin/products/${id}`, { method: 'DELETE', token });
    await loadAllAdminData();
    onStorefrontUpdated();
  };

  const handleAdjustStock = async (product: Product, delta: number) => {
    if (!token) return;
    const nextStock = Math.max(0, product.stock + delta);
    await apiFetch(`/api/admin/products/${product.id}`, {
      method: 'PUT',
      token,
      body: JSON.stringify({ stock: nextStock }),
    });
    await loadAllAdminData();
    onStorefrontUpdated();
  };

  const handleUpdateOrderStatus = async (orderId: string, status: Order['status']) => {
    if (!token) return;
    await apiFetch(`/api/admin/orders/${orderId}/status`, {
      method: 'PATCH',
      token,
      body: JSON.stringify({ status }),
    });
    await loadAllAdminData();
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    await apiFetch('/api/admin/coupons', {
      method: 'POST',
      token,
      body: JSON.stringify({
        code: newCouponCode,
        description: newCouponDesc,
        discountType: newCouponType,
        discountValue: Number(newCouponValue),
        minOrderInr: Number(newCouponMin),
      }),
    });
    setNewCouponCode('');
    setNewCouponDesc('');
    await loadAllAdminData();
    onStorefrontUpdated();
  };

  const handleToggleCoupon = async (cpn: Coupon) => {
    if (!token) return;
    await apiFetch(`/api/admin/coupons/${cpn.id}`, {
      method: 'PATCH',
      token,
      body: JSON.stringify({ active: !cpn.active }),
    });
    await loadAllAdminData();
    onStorefrontUpdated();
  };

  const handleDeleteCoupon = async (id: string) => {
    if (!token) return;
    await apiFetch(`/api/admin/coupons/${id}`, { method: 'DELETE', token });
    await loadAllAdminData();
    onStorefrontUpdated();
  };

  const handleSaveBanner = async (banner: Banner) => {
    if (!token) return;
    await apiFetch(`/api/admin/banners/${banner.id}`, {
      method: 'PUT',
      token,
      body: JSON.stringify(banner),
    });
    await loadAllAdminData();
    onStorefrontUpdated();
  };

  if (!isAdmin) {
    return (
      <section className="max-w-md mx-auto px-4 py-16 sm:py-24">
        <div className="bg-white border border-[#E4DDD0] p-8 space-y-6">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-6 h-6 text-[#8C6A2E]" />
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#8C6A2E]">Atelier Executive Console</p>
              <h1 className="font-display text-3xl font-semibold text-[#141417]">
                {bootstrap?.requiresClaim ? 'Initialize Admin Access' : 'Admin Sign In'}
              </h1>
            </div>
          </div>

          {bootstrap?.requiresClaim ? (
            <form onSubmit={handleClaimAdmin} className="space-y-4">
              <p className="text-xs text-[#4B453C] leading-relaxed">
                First-run setup: Create the primary administrator credentials for the AURELIA LUXE dashboard. Once claimed, this setup locks automatically.
              </p>
              {authError && <div className="p-3 bg-[#9E2A2B]/10 text-xs text-[#9E2A2B]">{authError}</div>}
              <div>
                <label className="block text-xs text-[#4B453C] mb-1">Director Name</label>
                <input
                  type="text"
                  required
                  value={authName}
                  onChange={(e) => setAuthName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D8CFC0] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-[#4B453C] mb-1">Admin Email</label>
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="director@aurelialuxe.example"
                  className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D8CFC0] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-[#4B453C] mb-1">Admin Password (min 8 chars)</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D8CFC0] text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3 bg-[#0B0B0D] text-[#FAF7F2] text-xs font-semibold tracking-[0.16em] uppercase hover:bg-[#8C6A2E] transition-colors cursor-pointer"
              >
                {authLoading ? 'Initializing...' : 'Claim Admin Access'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleAdminLogin} className="space-y-4">
              {authError && <div className="p-3 bg-[#9E2A2B]/10 text-xs text-[#9E2A2B]">{authError}</div>}
              {bootstrap?.hasPasscodeEnv ? (
                <div>
                  <label className="block text-xs text-[#4B453C] mb-1">Server Admin Passcode</label>
                  <input
                    type="password"
                    required
                    value={authPasscode}
                    onChange={(e) => setAuthPasscode(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D8CFC0] text-sm"
                  />
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-xs text-[#4B453C] mb-1">Admin Email</label>
                    <input
                      type="email"
                      required
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D8CFC0] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#4B453C] mb-1">Admin Password</label>
                    <input
                      type="password"
                      required
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D8CFC0] text-sm"
                    />
                  </div>
                </>
              )}
              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3 bg-[#0B0B0D] text-[#FAF7F2] text-xs font-semibold tracking-[0.16em] uppercase hover:bg-[#8C6A2E] transition-colors cursor-pointer"
              >
                {authLoading ? 'Verifying...' : 'Enter Admin Console'}
              </button>
            </form>
          )}
        </div>
      </section>
    );
  }

  const maxMonthlyRev = Math.max(1, ...(analytics?.monthlyDemoSeries.map((m) => m.revenueInr) || [1]));

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Top Breadcrumb Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E4DDD0] pb-5 mb-8">
        <div>
          <p className="text-xs tracking-[0.16em] uppercase text-[#8C6A2E]">
            AURELIA LUXE / Admin Console / {activeSection}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#141417] mt-1">
            Atelier Operations & Demo Analytics
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-[#6E6559]">{user?.email}</span>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#D8CFC0] bg-white text-xs uppercase tracking-wider text-[#141417] hover:border-[#0B0B0D] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar Navigation */}
        <aside className="lg:col-span-3 bg-white border border-[#E4DDD0] p-2.5 space-y-1">
          {[
            { id: 'analytics', label: 'Sales Analytics (Demo)', icon: BarChart3 },
            { id: 'products', label: `Products (${products.length})`, icon: Layers },
            { id: 'inventory', label: 'Inventory Control', icon: Boxes },
            { id: 'orders', label: `Orders (${orders.length})`, icon: PackageCheck },
            { id: 'customers', label: `Customers (${customers.length})`, icon: Users },
            { id: 'coupons', label: `Coupons (${coupons.length})`, icon: Tag },
            { id: 'banners', label: 'Homepage Banners', icon: ImageIcon },
          ].map((nav) => {
            const Icon = nav.icon;
            return (
              <button
                key={nav.id}
                type="button"
                onClick={() => setActiveSection(nav.id as typeof activeSection)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-xs font-medium tracking-wider uppercase text-left transition-colors cursor-pointer ${
                  activeSection === nav.id ? 'bg-[#0B0B0D] text-[#FAF7F2]' : 'text-[#4B453C] hover:bg-[#FAF7F2]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{nav.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Main Workspace */}
        <div className="lg:col-span-9 space-y-6">
          {loadingData && !analytics && (
            <div className="bg-white border border-[#E4DDD0] p-8 text-sm text-[#6E6559]">
              Loading atelier operations data...
            </div>
          )}

          {/* 1. Sales Analytics (Demo) */}
          {activeSection === 'analytics' && analytics && (
            <div className="space-y-6">
              <div className="bg-[#FAF7F2] border border-[#E4DDD0] px-4 py-3 text-xs text-[#4B453C]">
                <strong className="text-[#141417]">Demo Analytics Notice:</strong> Figures below combine seeded sample transactions and live demo orders created in this preview database.
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-[#E4DDD0] p-5">
                  <p className="text-[11px] uppercase tracking-[0.14em] text-[#6E6559]">Recorded Demo Revenue</p>
                  <p className="font-mono text-2xl font-semibold text-[#0B0B0D] tabular-nums mt-2">
                    {formatInr(analytics.kpis.totalRevenueInr)}
                  </p>
                </div>
                <div className="bg-white border border-[#E4DDD0] p-5">
                  <p className="text-[11px] uppercase tracking-[0.14em] text-[#6E6559]">Orders Logged</p>
                  <p className="font-mono text-2xl font-semibold text-[#0B0B0D] tabular-nums mt-2">
                    {analytics.kpis.totalOrders}
                  </p>
                </div>
                <div className="bg-white border border-[#E4DDD0] p-5">
                  <p className="text-[11px] uppercase tracking-[0.14em] text-[#6E6559]">Avg Order Value</p>
                  <p className="font-mono text-2xl font-semibold text-[#0B0B0D] tabular-nums mt-2">
                    {formatInr(analytics.kpis.avgOrderValueInr)}
                  </p>
                </div>
                <div className="bg-white border border-[#E4DDD0] p-5">
                  <p className="text-[11px] uppercase tracking-[0.14em] text-[#6E6559]">Low Stock SKUs (≤3)</p>
                  <p className="font-mono text-2xl font-semibold text-[#8C6A2E] tabular-nums mt-2">
                    {analytics.kpis.lowStockCount}
                  </p>
                </div>
              </div>

              {/* Monthly Demo Revenue Bar Chart */}
              <div className="bg-white border border-[#E4DDD0] p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="font-display text-2xl font-semibold text-[#141417]">
                    Monthly Revenue Trend (Demo Sample Data)
                  </h2>
                  <span className="text-xs text-[#6E6559] font-mono">INR · 6-Month Window</span>
                </div>
                <div className="grid grid-cols-6 gap-4 items-end h-48 pt-4 border-b border-[#E4DDD0]">
                  {analytics.monthlyDemoSeries.map((pt) => {
                    const heightPct = Math.max(12, Math.round((pt.revenueInr / maxMonthlyRev) * 100));
                    return (
                      <div key={pt.month} className="flex flex-col items-center justify-end h-full gap-2">
                        <span className="text-[10px] font-mono text-[#6E6559] tabular-nums">
                          ₹{(pt.revenueInr / 100000).toFixed(1)}L
                        </span>
                        <div
                          className="w-full max-w-[48px] bg-[#0B0B0D] hover:bg-[#8C6A2E] transition-colors"
                          style={{ height: `${heightPct}%` }}
                          title={`${pt.month}: ${formatInr(pt.revenueInr)}`}
                        />
                        <span className="text-xs font-medium text-[#4B453C] pb-2">{pt.month}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 2. Product Management (Add / Edit / Delete) */}
          {activeSection === 'products' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-white border border-[#E4DDD0] p-5">
                <h2 className="font-display text-2xl font-semibold text-[#141417]">Catalogue Management</h2>
                <button
                  type="button"
                  onClick={() => {
                    setIsNewProduct(true);
                    setEditingProduct({
                      name: '',
                      sku: `AUR-NEW-${Date.now().toString().slice(-3)}`,
                      subtitle: '18K Champagne Gold · Atelier Edition',
                      description: 'Handcrafted fine jewellery piece from the AURELIA LUXE workshop.',
                      category: 'Gold Jewellery',
                      metal: '18K Champagne Gold',
                      purity: '750 BIS Hallmarked',
                      weightGrams: 12.5,
                      diamondCarats: '',
                      priceInr: 125000,
                      originalPriceInr: 140000,
                      stock: 5,
                      sizes: ['Standard'],
                      variants: ['18K Champagne Gold'],
                      plateSilhouette: 'solitaire-ring',
                      accentTone: 'champagne',
                      isBestseller: false,
                      isNewArrival: true,
                      isFeatured: false,
                    });
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#0B0B0D] text-[#FAF7F2] text-xs uppercase tracking-wider cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Piece</span>
                </button>
              </div>

              {editingProduct && (
                <form onSubmit={handleSaveProduct} className="bg-white border border-[#0B0B0D] p-6 space-y-4">
                  <div className="flex items-center justify-between border-b border-[#F0EAE0] pb-3">
                    <h3 className="font-display text-xl font-semibold">
                      {isNewProduct ? 'Add New Jewellery Piece' : `Edit ${editingProduct.name}`}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setEditingProduct(null)}
                      className="text-xs uppercase tracking-wider text-[#6E6559] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                    <div>
                      <label className="block text-[#4B453C] mb-1">Piece Name *</label>
                      <input
                        required
                        value={editingProduct.name || ''}
                        onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                        className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#D8CFC0]"
                      />
                    </div>
                    <div>
                      <label className="block text-[#4B453C] mb-1">SKU</label>
                      <input
                        required
                        value={editingProduct.sku || ''}
                        onChange={(e) => setEditingProduct({ ...editingProduct, sku: e.target.value })}
                        className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#D8CFC0] font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[#4B453C] mb-1">Category</label>
                      <select
                        value={editingProduct.category || 'Gold Jewellery'}
                        onChange={(e) => setEditingProduct({ ...editingProduct, category: e.target.value as CategoryName })}
                        className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#D8CFC0]"
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[#4B453C] mb-1">Metal</label>
                      <input
                        value={editingProduct.metal || ''}
                        onChange={(e) => setEditingProduct({ ...editingProduct, metal: e.target.value })}
                        className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#D8CFC0]"
                      />
                    </div>
                    <div>
                      <label className="block text-[#4B453C] mb-1">Selling Price (INR)</label>
                      <input
                        type="number"
                        required
                        value={editingProduct.priceInr ?? 0}
                        onChange={(e) => setEditingProduct({ ...editingProduct, priceInr: Number(e.target.value) })}
                        className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#D8CFC0] font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[#4B453C] mb-1">Original Price (INR)</label>
                      <input
                        type="number"
                        required
                        value={editingProduct.originalPriceInr ?? 0}
                        onChange={(e) => setEditingProduct({ ...editingProduct, originalPriceInr: Number(e.target.value) })}
                        className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#D8CFC0] font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[#4B453C] mb-1">Stock Units</label>
                      <input
                        type="number"
                        required
                        value={editingProduct.stock ?? 0}
                        onChange={(e) => setEditingProduct({ ...editingProduct, stock: Number(e.target.value) })}
                        className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#D8CFC0] font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[#4B453C] mb-1">Studio Silhouette Plate</label>
                      <select
                        value={editingProduct.plateSilhouette || 'solitaire-ring'}
                        onChange={(e) => setEditingProduct({ ...editingProduct, plateSilhouette: e.target.value as PlateSilhouette })}
                        className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#D8CFC0]"
                      >
                        {SILHOUETTES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[#4B453C] mb-1">Weight (grams)</label>
                      <input
                        type="number"
                        step="0.1"
                        value={editingProduct.weightGrams ?? 10}
                        onChange={(e) => setEditingProduct({ ...editingProduct, weightGrams: Number(e.target.value) })}
                        className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#D8CFC0] font-mono"
                      />
                    </div>
                    <div className="sm:col-span-2 lg:col-span-3">
                      <label className="block text-[#4B453C] mb-1">Subtitle</label>
                      <input
                        value={editingProduct.subtitle || ''}
                        onChange={(e) => setEditingProduct({ ...editingProduct, subtitle: e.target.value })}
                        className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#D8CFC0]"
                      />
                    </div>
                    <div className="sm:col-span-2 lg:col-span-3">
                      <label className="block text-[#4B453C] mb-1">Description</label>
                      <textarea
                        rows={2}
                        value={editingProduct.description || ''}
                        onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                        className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#D8CFC0]"
                      />
                    </div>
                    <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap gap-6 pt-1">
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(editingProduct.isBestseller)}
                          onChange={(e) => setEditingProduct({ ...editingProduct, isBestseller: e.target.checked })}
                        />
                        <span>Bestseller</span>
                      </label>
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(editingProduct.isNewArrival)}
                          onChange={(e) => setEditingProduct({ ...editingProduct, isNewArrival: e.target.checked })}
                        />
                        <span>New Arrival</span>
                      </label>
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(editingProduct.isFeatured)}
                          onChange={(e) => setEditingProduct({ ...editingProduct, isFeatured: e.target.checked })}
                        />
                        <span>Featured</span>
                      </label>
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={savingProduct}
                    className="px-6 py-2.5 bg-[#0B0B0D] text-[#FAF7F2] text-xs font-semibold uppercase tracking-wider cursor-pointer"
                  >
                    {savingProduct ? 'Saving...' : 'Save Piece'}
                  </button>
                </form>
              )}

              <div className="bg-white border border-[#E4DDD0] overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF7F2] border-b border-[#E4DDD0] text-[#6E6559] uppercase tracking-wider">
                    <tr>
                      <th className="py-3 px-4">SKU</th>
                      <th className="py-3 px-4">Piece</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4 text-right">Price (INR)</th>
                      <th className="py-3 px-4 text-right">Stock</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0EAE0]">
                    {products.map((p) => (
                      <tr key={p.id} className="hover:bg-[#FAF7F2]/60">
                        <td className="py-3 px-4 font-mono text-[#6E6559]">{p.sku}</td>
                        <td className="py-3 px-4 font-medium text-[#141417]">{p.name}</td>
                        <td className="py-3 px-4 text-[#4B453C]">{p.category}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">{formatInr(p.priceInr)}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">{p.stock}</td>
                        <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                          <button
                            type="button"
                            onClick={() => {
                              setIsNewProduct(false);
                              setEditingProduct(p);
                            }}
                            aria-label={`Edit ${p.name}`}
                            className="p-1.5 text-[#4B453C] hover:text-[#0B0B0D] cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(p.id)}
                            aria-label={`Delete ${p.name}`}
                            className="p-1.5 text-[#8C8275] hover:text-[#9E2A2B] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 3. Inventory Management */}
          {activeSection === 'inventory' && (
            <div className="bg-white border border-[#E4DDD0] overflow-x-auto">
              <div className="p-5 border-b border-[#E4DDD0]">
                <h2 className="font-display text-2xl font-semibold text-[#141417]">Vault Inventory Control</h2>
              </div>
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF7F2] border-b border-[#E4DDD0] text-[#6E6559] uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">SKU</th>
                    <th className="py-3 px-4">Piece</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Available</th>
                    <th className="py-3 px-4 text-right">Adjust</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EAE0]">
                  {products.map((p) => (
                    <tr key={p.id}>
                      <td className="py-3 px-4 font-mono">{p.sku}</td>
                      <td className="py-3 px-4 font-medium">{p.name}</td>
                      <td className="py-3 px-4">
                        {p.stock === 0 ? (
                          <span className="text-[#9E2A2B] font-medium">Out of Stock</span>
                        ) : p.stock <= 3 ? (
                          <span className="text-[#B45309] font-medium">Low Vault Stock</span>
                        ) : (
                          <span className="text-[#2E5E3E]">Healthy</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">{p.stock}</td>
                      <td className="py-3 px-4 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => handleAdjustStock(p, -1)}
                          className="px-2.5 py-1 border border-[#D8CFC0] hover:border-[#0B0B0D] font-mono cursor-pointer"
                        >
                          -1
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAdjustStock(p, 1)}
                          className="px-2.5 py-1 border border-[#D8CFC0] hover:border-[#0B0B0D] font-mono cursor-pointer"
                        >
                          +1
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 4. Order Management */}
          {activeSection === 'orders' && (
            <div className="bg-white border border-[#E4DDD0] overflow-x-auto">
              <div className="p-5 border-b border-[#E4DDD0]">
                <h2 className="font-display text-2xl font-semibold text-[#141417]">Order Ledger</h2>
              </div>
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF7F2] border-b border-[#E4DDD0] text-[#6E6559] uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Order #</th>
                    <th className="py-3 px-4">Client</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4 text-right">Total (INR)</th>
                    <th className="py-3 px-4">Fulfillment Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EAE0]">
                  {orders.map((o) => (
                    <tr key={o.id}>
                      <td className="py-3 px-4 font-mono font-medium">{o.orderNumber}</td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-[#141417]">{o.customerName}</p>
                        <p className="text-[11px] text-[#6E6559]">{o.customerEmail}</p>
                      </td>
                      <td className="py-3 px-4 text-[#4B453C]">{formatDateShort(o.createdAt)}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">{formatInr(o.totalInr)}</td>
                      <td className="py-3 px-4">
                        <select
                          value={o.status}
                          onChange={(e) => handleUpdateOrderStatus(o.id, e.target.value as Order['status'])}
                          className="px-2.5 py-1.5 bg-[#FAF7F2] border border-[#D8CFC0] text-xs cursor-pointer"
                        >
                          <option value="Confirmed (Demo)">Confirmed (Demo)</option>
                          <option value="Crafting">Crafting</option>
                          <option value="Insured Transit">Insured Transit</option>
                          <option value="Delivered">Delivered</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 5. Customer Management */}
          {activeSection === 'customers' && (
            <div className="bg-white border border-[#E4DDD0] overflow-x-auto">
              <div className="p-5 border-b border-[#E4DDD0]">
                <h2 className="font-display text-2xl font-semibold text-[#141417]">Registered Client Directory</h2>
              </div>
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF7F2] border-b border-[#E4DDD0] text-[#6E6559] uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Client</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Phone</th>
                    <th className="py-3 px-4 text-right">Orders</th>
                    <th className="py-3 px-4 text-right">Total Spend (Demo)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EAE0]">
                  {customers.map((c) => (
                    <tr key={c.id}>
                      <td className="py-3 px-4 font-medium text-[#141417]">{c.name}</td>
                      <td className="py-3 px-4 text-[#4B453C]">{c.email}</td>
                      <td className="py-3 px-4 text-[#4B453C]">{c.phone || '—'}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">{c.orderCount}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">{formatInr(c.totalSpentInr)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 6. Coupon Management */}
          {activeSection === 'coupons' && (
            <div className="space-y-6">
              <form onSubmit={handleCreateCoupon} className="bg-white border border-[#E4DDD0] p-6 space-y-4">
                <h2 className="font-display text-2xl font-semibold text-[#141417]">Create Privilege Code</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
                  <input
                    required
                    placeholder="CODE (e.g. DIWALI15)"
                    value={newCouponCode}
                    onChange={(e) => setNewCouponCode(e.target.value.toUpperCase())}
                    className="px-3 py-2 bg-[#FAF7F2] border border-[#D8CFC0] font-mono uppercase"
                  />
                  <select
                    value={newCouponType}
                    onChange={(e) => setNewCouponType(e.target.value as 'percent' | 'flat')}
                    className="px-3 py-2 bg-[#FAF7F2] border border-[#D8CFC0]"
                  >
                    <option value="percent">Percentage (%)</option>
                    <option value="flat">Flat (INR)</option>
                  </select>
                  <input
                    type="number"
                    required
                    placeholder="Value"
                    value={newCouponValue}
                    onChange={(e) => setNewCouponValue(e.target.value)}
                    className="px-3 py-2 bg-[#FAF7F2] border border-[#D8CFC0] font-mono"
                  />
                  <input
                    type="number"
                    required
                    placeholder="Min Order INR"
                    value={newCouponMin}
                    onChange={(e) => setNewCouponMin(e.target.value)}
                    className="px-3 py-2 bg-[#FAF7F2] border border-[#D8CFC0] font-mono"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#0B0B0D] text-[#FAF7F2] uppercase tracking-wider font-semibold cursor-pointer"
                  >
                    Create
                  </button>
                  <input
                    placeholder="Privilege description"
                    value={newCouponDesc}
                    onChange={(e) => setNewCouponDesc(e.target.value)}
                    className="sm:col-span-2 lg:col-span-5 px-3 py-2 bg-[#FAF7F2] border border-[#D8CFC0]"
                  />
                </div>
              </form>

              <div className="bg-white border border-[#E4DDD0] overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF7F2] border-b border-[#E4DDD0] text-[#6E6559] uppercase tracking-wider">
                    <tr>
                      <th className="py-3 px-4">Code</th>
                      <th className="py-3 px-4">Description</th>
                      <th className="py-3 px-4 text-right">Uses</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0EAE0]">
                    {coupons.map((cpn) => (
                      <tr key={cpn.id}>
                        <td className="py-3 px-4 font-mono font-semibold text-[#8C6A2E]">{cpn.code}</td>
                        <td className="py-3 px-4 text-[#4B453C]">{cpn.description}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">{cpn.usageCount}</td>
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => handleToggleCoupon(cpn)}
                            className={`px-2.5 py-1 border text-[11px] uppercase cursor-pointer ${
                              cpn.active ? 'border-[#2E5E3E] text-[#2E5E3E]' : 'border-[#8C8275] text-[#6E6559]'
                            }`}
                          >
                            {cpn.active ? 'Active' : 'Paused'}
                          </button>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteCoupon(cpn.id)}
                            aria-label={`Delete coupon ${cpn.code}`}
                            className="p-1.5 text-[#8C8275] hover:text-[#9E2A2B] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 7. Homepage Banner Management */}
          {activeSection === 'banners' && (
            <div className="space-y-4">
              {banners.map((b, idx) => (
                <div key={b.id} className="bg-white border border-[#E4DDD0] p-6 space-y-4">
                  <div className="flex items-center justify-between border-b border-[#F0EAE0] pb-3">
                    <h3 className="font-display text-xl font-semibold capitalize">
                      {b.placement} Banner
                    </h3>
                    <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={b.active}
                        onChange={(e) => {
                          const next = [...banners];
                          next[idx] = { ...b, active: e.target.checked };
                          setBanners(next);
                        }}
                      />
                      <span>Visible on Storefront</span>
                    </label>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <label className="block text-[#4B453C] mb-1">Kicker</label>
                      <input
                        value={b.kicker}
                        onChange={(e) => {
                          const next = [...banners];
                          next[idx] = { ...b, kicker: e.target.value };
                          setBanners(next);
                        }}
                        className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#D8CFC0]"
                      />
                    </div>
                    <div>
                      <label className="block text-[#4B453C] mb-1">Primary Button Label</label>
                      <input
                        value={b.ctaPrimaryLabel}
                        onChange={(e) => {
                          const next = [...banners];
                          next[idx] = { ...b, ctaPrimaryLabel: e.target.value };
                          setBanners(next);
                        }}
                        className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#D8CFC0]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[#4B453C] mb-1">Headline</label>
                      <input
                        value={b.headline}
                        onChange={(e) => {
                          const next = [...banners];
                          next[idx] = { ...b, headline: e.target.value };
                          setBanners(next);
                        }}
                        className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#D8CFC0]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[#4B453C] mb-1">Subheadline</label>
                      <textarea
                        rows={2}
                        value={b.subheadline}
                        onChange={(e) => {
                          const next = [...banners];
                          next[idx] = { ...b, subheadline: e.target.value };
                          setBanners(next);
                        }}
                        className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#D8CFC0]"
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSaveBanner(banners[idx])}
                    className="px-5 py-2 bg-[#0B0B0D] text-[#FAF7F2] text-xs font-semibold uppercase tracking-wider hover:bg-[#8C6A2E] cursor-pointer"
                  >
                    Publish Banner Update
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
