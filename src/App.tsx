/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { apiFetch, getOrCreateGuestCartSession } from './lib/api';
import type { Banner, CartItem, Coupon, DemoTestimonial, Product, UserProfile } from './types';
import { Navbar, type ActiveRoute } from './components/Navbar';
import { HomePage } from './components/HomePage';
import { CatalogPage } from './components/CatalogPage';
import { ProductDetailPage } from './components/ProductDetailPage';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutPage } from './components/CheckoutPage';
import { AccountPage } from './components/AccountPage';
import { AdminDashboard } from './components/AdminDashboard';
import { InfoPage } from './components/InfoPages';
import { SearchOverlay } from './components/SearchOverlay';
import { Footer } from './components/Footer';

interface StorefrontResponse {
  banners: Banner[];
  featured: Product[];
  bestsellers: Product[];
  newArrivals: Product[];
  products: Product[];
  activeCoupons: Coupon[];
  testimonials: DemoTestimonial[];
  gateways: { stripeConfigured: boolean; razorpayConfigured: boolean; razorpayKeyId: string | null };
}

export default function App() {
  const [route, setRoute] = useState<ActiveRoute>('home');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);

  const [storefront, setStorefront] = useState<StorefrontResponse | null>(null);
  const [loadingStorefront, setLoadingStorefront] = useState(true);

  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [discountInr, setDiscountInr] = useState(0);

  // In-memory Bearer session token (never stored in localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [guestWishlistIds, setGuestWishlistIds] = useState<string[]>([]);
  const [accountWishlistIds, setAccountWishlistIds] = useState<string[]>([]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  const loadStorefront = useCallback(async () => {
    try {
      const data = await apiFetch<StorefrontResponse>('/api/storefront');
      setStorefront(data);
    } finally {
      setLoadingStorefront(false);
    }
  }, []);

  const loadCart = useCallback(async (authToken: string | null) => {
    try {
      const data = await apiFetch<{ items: CartItem[] }>('/api/cart', { token: authToken });
      setCartItems(data.items);
    } catch {
      // ignore initial cart load error
    }
  }, []);

  const loadWishlist = useCallback(async (authToken: string | null) => {
    if (!authToken) return;
    try {
      const data = await apiFetch<{ productIds: string[] }>('/api/account/wishlist', { token: authToken });
      setAccountWishlistIds(data.productIds);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadStorefront();
    loadCart(null);
  }, [loadStorefront, loadCart]);

  const wishlistIds = token ? accountWishlistIds : guestWishlistIds;

  const wishlistProducts = useMemo(() => {
    if (!storefront) return [];
    return storefront.products.filter((p) => wishlistIds.includes(p.id));
  }, [storefront, wishlistIds]);

  const handleNavigate = useCallback((nextRoute: ActiveRoute, category?: string) => {
    if (category !== undefined) {
      setSelectedCategory(category);
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSelectProduct = useCallback(async (product: Product) => {
    setSelectedProduct(product);
    setRoute('product');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    try {
      const res = await apiFetch<{ product: Product; related: Product[] }>(`/api/products/${product.id}`);
      setSelectedProduct(res.product);
      setRelatedProducts(res.related);
    } catch {
      setRelatedProducts([]);
    }
  }, []);

  const handleAddToCart = useCallback(
    async (product: Product, quantity = 1, selectedSize?: string, selectedVariant?: string) => {
      try {
        const res = await apiFetch<{ items: CartItem[] }>('/api/cart', {
          method: 'POST',
          token,
          body: JSON.stringify({
            productId: product.id,
            quantity,
            selectedSize: selectedSize || product.sizes[0] || 'Standard',
            selectedVariant: selectedVariant || product.variants[0] || product.metal,
          }),
        });
        setCartItems(res.items);
        setCartOpen(true);
        showToast(`${product.name} added to your shopping bag`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to add item');
      }
    },
    [token, showToast],
  );

  const handleUpdateQty = useCallback(
    async (itemId: string, quantity: number) => {
      const res = await apiFetch<{ items: CartItem[] }>(`/api/cart/${itemId}`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ quantity }),
      });
      setCartItems(res.items);
    },
    [token],
  );

  const handleRemoveCartItem = useCallback(
    async (itemId: string) => {
      const res = await apiFetch<{ items: CartItem[] }>(`/api/cart/${itemId}`, {
        method: 'DELETE',
        token,
      });
      setCartItems(res.items);
    },
    [token],
  );

  const handleToggleWishlist = useCallback(
    async (productId: string) => {
      if (token) {
        const res = await apiFetch<{ productIds: string[] }>('/api/account/wishlist/toggle', {
          method: 'POST',
          token,
          body: JSON.stringify({ productId }),
        });
        setAccountWishlistIds(res.productIds);
        showToast(res.productIds.includes(productId) ? 'Saved to your wishlist' : 'Removed from wishlist');
      } else {
        setGuestWishlistIds((prev) => {
          const exists = prev.includes(productId);
          showToast(exists ? 'Removed from wishlist' : 'Saved to wishlist');
          return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
        });
      }
    },
    [token, showToast],
  );

  const handleAuthSuccess = useCallback(
    async (newToken: string, loggedUser: UserProfile) => {
      setToken(newToken);
      setUser(loggedUser);
      try {
        await apiFetch('/api/cart/merge', {
          method: 'POST',
          token: newToken,
          body: JSON.stringify({ guestSession: getOrCreateGuestCartSession() }),
        });
      } catch {
        // ignore merge error
      }
      await Promise.all([loadCart(newToken), loadWishlist(newToken)]);
      showToast(`Signed in as ${loggedUser.name}`);
    },
    [loadCart, loadWishlist, showToast],
  );

  const handleLogout = useCallback(() => {
    setToken(null);
    setUser(null);
    setAccountWishlistIds([]);
    loadCart(null);
    showToast('Signed out securely');
  }, [loadCart, showToast]);

  const heroBanner = storefront?.banners.find((b) => b.placement === 'hero');
  const editorialBanner = storefront?.banners.find((b) => b.placement === 'editorial');
  const promoBanner = storefront?.banners.find((b) => b.placement === 'promo');
  const totalCartCount = cartItems.reduce((sum, it) => sum + it.quantity, 0);

  // Re-evaluate coupon discount when cart changes
  useEffect(() => {
    if (!appliedCoupon) {
      setDiscountInr(0);
      return;
    }
    const subtotal = cartItems.reduce((s, it) => s + it.product.priceInr * it.quantity, 0);
    if (subtotal < appliedCoupon.minOrderInr) {
      setAppliedCoupon(null);
      setDiscountInr(0);
      return;
    }
    const raw =
      appliedCoupon.discountType === 'percent'
        ? Math.round((subtotal * appliedCoupon.discountValue) / 100)
        : appliedCoupon.discountValue;
    setDiscountInr(Math.min(raw, appliedCoupon.maxDiscountInr || raw, subtotal));
  }, [cartItems, appliedCoupon]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#141417]">
      <Navbar
        currentRoute={route}
        onNavigate={handleNavigate}
        cartCount={totalCartCount}
        wishlistCount={wishlistIds.length}
        onOpenCart={() => setCartOpen(true)}
        onOpenSearch={() => setSearchOpen(true)}
        user={user}
        promoBanner={promoBanner}
      />

      <main className="flex-1">
        {loadingStorefront || !storefront ? (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 space-y-6">
            <div className="h-96 bg-[#EAE3D6] animate-pulse" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="h-72 bg-[#EAE3D6] animate-pulse" />
              <div className="h-72 bg-[#EAE3D6] animate-pulse" />
              <div className="h-72 bg-[#EAE3D6] animate-pulse" />
            </div>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={`${route}-${selectedProduct?.id || ''}-${selectedCategory}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            >
              {route === 'home' && (
                <HomePage
                  heroBanner={heroBanner}
                  editorialBanner={editorialBanner}
                  featured={storefront.featured}
                  bestsellers={storefront.bestsellers}
                  newArrivals={storefront.newArrivals}
                  coupons={storefront.activeCoupons}
                  testimonials={storefront.testimonials}
                  wishlistIds={wishlistIds}
                  onNavigate={handleNavigate}
                  onSelectProduct={handleSelectProduct}
                  onQuickAdd={(p) => handleAddToCart(p, 1)}
                  onToggleWishlist={handleToggleWishlist}
                />
              )}

              {route === 'catalog' && (
                <CatalogPage
                  products={storefront.products}
                  selectedCategory={selectedCategory}
                  searchQuery={searchQuery}
                  wishlistIds={wishlistIds}
                  onCategoryChange={setSelectedCategory}
                  onSearchChange={setSearchQuery}
                  onSelectProduct={handleSelectProduct}
                  onQuickAdd={(p) => handleAddToCart(p, 1)}
                  onToggleWishlist={handleToggleWishlist}
                />
              )}

              {route === 'product' && selectedProduct && (
                <ProductDetailPage
                  product={selectedProduct}
                  relatedProducts={relatedProducts}
                  isWishlisted={wishlistIds.includes(selectedProduct.id)}
                  onBack={() => handleNavigate('catalog')}
                  onAddToCart={handleAddToCart}
                  onToggleWishlist={handleToggleWishlist}
                  onSelectProduct={handleSelectProduct}
                />
              )}

              {route === 'checkout' && (
                <CheckoutPage
                  items={cartItems}
                  user={user}
                  token={token}
                  appliedCoupon={appliedCoupon}
                  discountInr={discountInr}
                  gateways={storefront.gateways}
                  onApplyCoupon={(c, d) => {
                    setAppliedCoupon(c);
                    setDiscountInr(d);
                  }}
                  onOrderComplete={() => {
                    setCartItems([]);
                    setAppliedCoupon(null);
                    setDiscountInr(0);
                    loadStorefront();
                  }}
                  onBackToCatalog={() => handleNavigate('catalog', 'All')}
                />
              )}

              {route === 'account' && (
                <AccountPage
                  user={user}
                  token={token}
                  wishlistProducts={wishlistProducts}
                  onAuthSuccess={handleAuthSuccess}
                  onLogout={handleLogout}
                  onUserUpdated={setUser}
                  onToggleWishlist={handleToggleWishlist}
                  onSelectProduct={handleSelectProduct}
                  onQuickAdd={(p) => handleAddToCart(p, 1)}
                />
              )}

              {route === 'admin' && (
                <AdminDashboard
                  user={user}
                  token={token}
                  onAdminAuthSuccess={handleAuthSuccess}
                  onLogout={handleLogout}
                  onStorefrontUpdated={loadStorefront}
                />
              )}

              {(route === 'about' ||
                route === 'contact' ||
                route === 'faq' ||
                route === 'shipping' ||
                route === 'returns' ||
                route === 'privacy' ||
                route === 'terms') && <InfoPage route={route} onNavigate={handleNavigate} />}
            </motion.div>
          </AnimatePresence>
        )}
      </main>

      <Footer onNavigate={handleNavigate} />

      <CartDrawer
        open={cartOpen}
        items={cartItems}
        appliedCoupon={appliedCoupon}
        discountInr={discountInr}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveCartItem}
        onApplyCoupon={(c, d) => {
          setAppliedCoupon(c);
          setDiscountInr(d);
        }}
        onCheckout={() => {
          setCartOpen(false);
          handleNavigate('checkout');
        }}
      />

      <SearchOverlay
        open={searchOpen}
        products={storefront?.products || []}
        onClose={() => setSearchOpen(false)}
        onSelectProduct={handleSelectProduct}
        onSearchSubmit={(q) => {
          setSearchQuery(q);
          handleNavigate('catalog', 'All');
        }}
      />

      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 bg-[#0B0B0D] text-[#FAF7F2] border border-[#C6A467] px-5 py-3 text-xs tracking-wide shadow-xl"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
