import { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Lock, ShieldCheck, Tag } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { formatDateShort, formatInr } from '../lib/format';
import type { Address, CartItem, Coupon, Order, UserProfile } from '../types';
import { JewelleryVisual } from './JewelleryVisual';

interface CheckoutPageProps {
  items: CartItem[];
  user: UserProfile | null;
  token: string | null;
  appliedCoupon: Coupon | null;
  discountInr: number;
  gateways: { stripeConfigured: boolean; razorpayConfigured: boolean; razorpayKeyId: string | null };
  onApplyCoupon: (coupon: Coupon | null, discountInr: number) => void;
  onOrderComplete: (order: Order) => void;
  onBackToCatalog: () => void;
}

export function CheckoutPage({
  items,
  user,
  token,
  appliedCoupon,
  discountInr,
  gateways,
  onApplyCoupon,
  onOrderComplete,
  onBackToCatalog,
}: CheckoutPageProps) {
  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [line1, setLine1] = useState('');
  const [line2, setLine2] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);

  const [couponCode, setCouponCode] = useState('');
  const [couponError, setCouponError] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<string>('Demo Insured Checkout');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (user) {
      setCustomerName((v) => v || user.name);
      setCustomerEmail((v) => v || user.email);
      setCustomerPhone((v) => v || user.phone);
    }
    if (token) {
      apiFetch<{ addresses: Address[] }>('/api/account/addresses', { token })
        .then((res) => {
          setSavedAddresses(res.addresses);
          const def = res.addresses.find((a) => a.isDefault) || res.addresses[0];
          if (def) {
            setCustomerName(def.fullName);
            setCustomerPhone(def.phone);
            setLine1(def.line1);
            setLine2(def.line2 || '');
            setCity(def.city);
            setStateName(def.state);
            setPostalCode(def.postalCode);
          }
        })
        .catch(() => undefined);
    }
  }, [user, token]);

  const subtotalInr = items.reduce((sum, it) => sum + it.product.priceInr * it.quantity, 0);
  const discountedSubtotal = Math.max(0, subtotalInr - discountInr);
  const shippingInr = discountedSubtotal === 0 || discountedSubtotal >= 50000 ? 0 : 1200;
  const gstInr = Math.round(discountedSubtotal * 0.03);
  const totalInr = discountedSubtotal + shippingInr + gstInr;

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError(null);
    try {
      const res = await apiFetch<{ coupon: Coupon; discountInr: number }>('/api/coupons/validate', {
        method: 'POST',
        body: JSON.stringify({ code: couponCode, subtotalInr }),
      });
      onApplyCoupon(res.coupon, res.discountInr);
      setCouponCode('');
    } catch (err) {
      setCouponError(err instanceof Error ? err.message : 'Unable to apply code.');
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (customerName.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (customerPhone.trim().length < 8) {
      setErrorMsg('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!line1.trim() || !city.trim() || !stateName.trim() || !/^\d{5,6}$/.test(postalCode.trim())) {
      setErrorMsg('Please enter a complete delivery address and valid postal code.');
      return;
    }

    setSubmitting(true);
    try {
      const preferredGateway = paymentMethod.toLowerCase().includes('stripe')
        ? 'stripe'
        : paymentMethod.toLowerCase().includes('razorpay')
          ? 'razorpay'
          : 'demo';

      await apiFetch('/api/checkout/create-payment-intent', {
        method: 'POST',
        token,
        body: JSON.stringify({ amountInr: totalInr, gateway: preferredGateway }),
      });

      const res = await apiFetch<{ order: Order }>('/api/orders', {
        method: 'POST',
        token,
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          shippingAddress: {
            id: 'checkout-addr',
            fullName: customerName,
            phone: customerPhone,
            line1,
            line2,
            city,
            state: stateName,
            postalCode,
            country: 'India',
            isDefault: false,
          },
          items: items.map((it) => ({
            productId: it.productId,
            quantity: it.quantity,
            selectedSize: it.selectedSize,
            selectedVariant: it.selectedVariant,
          })),
          couponCode: appliedCoupon?.code || '',
          paymentMethod,
        }),
      });

      setConfirmedOrder(res.order);
      onOrderComplete(res.order);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to complete demo order.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
        <div className="bg-white border border-[#E4DDD0] p-8 sm:p-10 space-y-8">
          <div className="flex items-start gap-4 border-b border-[#F0EAE0] pb-6">
            <CheckCircle2 className="w-9 h-9 text-[#2E5E3E] shrink-0 mt-1" />
            <div>
              <p className="text-xs tracking-[0.2em] uppercase text-[#8C6A2E]">
                {confirmedOrder.isDemo ? 'Order Confirmation (Demo Simulation)' : 'Order Confirmed'}
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#141417] mt-1">
                Thank You, {confirmedOrder.customerName}
              </h1>
              <p className="text-sm text-[#4B453C] mt-2">
                Reference <span className="font-mono font-semibold text-[#0B0B0D]">{confirmedOrder.orderNumber}</span> · Recorded on{' '}
                {formatDateShort(confirmedOrder.createdAt)}
              </p>
            </div>
          </div>

          <div className="bg-[#FAF7F2] border border-[#E4DDD0] p-4 text-xs text-[#4B453C]">
            <strong className="text-[#141417]">Demo Order Notice:</strong> No live payment was charged and no physical jewellery shipment has been dispatched. This confirmation demonstrates end-to-end database order persistence.
          </div>

          <div className="space-y-4">
            <h2 className="font-display text-2xl text-[#141417]">Order Summary</h2>
            {confirmedOrder.items.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between gap-4 py-3 border-b border-[#F0EAE0] text-sm">
                <div>
                  <p className="font-medium text-[#141417]">{item.name}</p>
                  <p className="text-xs text-[#6E6559]">
                    {item.selectedVariant} · Size {item.selectedSize} · Qty {item.quantity}
                  </p>
                </div>
                <span className="font-mono tabular-nums text-[#0B0B0D]">
                  {formatInr(item.unitPriceInr * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2 text-xs">
            <div className="space-y-1 text-[#4B453C]">
              <p className="uppercase tracking-[0.14em] text-[#8C6A2E] font-medium mb-2">Delivery Destination</p>
              <p className="font-semibold text-[#141417]">{confirmedOrder.shippingAddress.fullName}</p>
              <p>{confirmedOrder.shippingAddress.line1}</p>
              {confirmedOrder.shippingAddress.line2 && <p>{confirmedOrder.shippingAddress.line2}</p>}
              <p>
                {confirmedOrder.shippingAddress.city}, {confirmedOrder.shippingAddress.state}{' '}
                {confirmedOrder.shippingAddress.postalCode}
              </p>
              <p>{confirmedOrder.customerPhone}</p>
            </div>

            <div className="space-y-1.5 text-[#4B453C]">
              <p className="uppercase tracking-[0.14em] text-[#8C6A2E] font-medium mb-2">Invoice Breakdown</p>
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">{formatInr(confirmedOrder.subtotalInr)}</span>
              </div>
              {confirmedOrder.discountInr > 0 && (
                <div className="flex justify-between text-[#2E5E3E]">
                  <span>Discount ({confirmedOrder.couponCode})</span>
                  <span className="font-mono tabular-nums">-{formatInr(confirmedOrder.discountInr)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>GST (3%)</span>
                <span className="font-mono tabular-nums">{formatInr(confirmedOrder.gstInr)}</span>
              </div>
              <div className="flex justify-between text-sm font-semibold text-[#0B0B0D] pt-2 border-t border-[#E4DDD0]">
                <span>Total (Demo)</span>
                <span className="font-mono tabular-nums">{formatInr(confirmedOrder.totalInr)}</span>
              </div>
            </div>
          </div>

          <div className="pt-4">
            <button
              type="button"
              onClick={onBackToCatalog}
              className="px-7 py-3 bg-[#0B0B0D] text-[#FAF7F2] text-xs font-semibold tracking-[0.16em] uppercase hover:bg-[#8C6A2E] transition-colors cursor-pointer"
            >
              Return to Boutique
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <button
        type="button"
        onClick={onBackToCatalog}
        className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.14em] uppercase text-[#4B453C] hover:text-[#0B0B0D] mb-8 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Continue Shopping</span>
      </button>

      <div className="mb-8">
        <p className="text-xs tracking-[0.2em] uppercase text-[#8C6A2E] mb-1">Insured Atelier Checkout</p>
        <h1 className="font-display text-4xl font-semibold text-[#141417]">Complete Your Demo Reservation</h1>
      </div>

      {items.length === 0 ? (
        <div className="bg-white border border-[#E4DDD0] p-12 text-center space-y-4">
          <p className="font-display text-2xl text-[#141417]">Your shopping bag is empty</p>
          <button
            type="button"
            onClick={onBackToCatalog}
            className="px-6 py-3 bg-[#0B0B0D] text-[#FAF7F2] text-xs uppercase tracking-wider cursor-pointer"
          >
            Browse Fine Jewellery
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <form onSubmit={handlePlaceOrder} className="lg:col-span-7 bg-white border border-[#E4DDD0] p-6 sm:p-8 space-y-8">
            {/* Saved Address Selector */}
            {savedAddresses.length > 0 && (
              <div className="pb-4 border-b border-[#F0EAE0]">
                <p className="text-xs uppercase tracking-[0.14em] text-[#8C6A2E] mb-3">Saved Addresses</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {savedAddresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => {
                        setCustomerName(addr.fullName);
                        setCustomerPhone(addr.phone);
                        setLine1(addr.line1);
                        setLine2(addr.line2 || '');
                        setCity(addr.city);
                        setStateName(addr.state);
                        setPostalCode(addr.postalCode);
                      }}
                      className="text-left p-3 border border-[#E4DDD0] hover:border-[#0B0B0D] text-xs space-y-0.5 cursor-pointer"
                    >
                      <p className="font-semibold text-[#141417]">{addr.fullName}</p>
                      <p className="text-[#6E6559] truncate">{addr.line1}, {addr.city}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#141417]">1. Client Contact</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#4B453C] mb-1.5">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D8CFC0] text-sm focus:outline-none focus:border-[#0B0B0D]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#4B453C] mb-1.5">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D8CFC0] text-sm focus:outline-none focus:border-[#0B0B0D]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs text-[#4B453C] mb-1.5">Mobile Number (for Vault Courier OTP) *</label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+91 98200 00000"
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D8CFC0] text-sm focus:outline-none focus:border-[#0B0B0D]"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4 pt-2 border-t border-[#F0EAE0]">
              <h2 className="font-display text-2xl font-semibold text-[#141417]">2. Insured Delivery Address</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs text-[#4B453C] mb-1.5">Street Address / Residence *</label>
                  <input
                    type="text"
                    required
                    value={line1}
                    onChange={(e) => setLine1(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D8CFC0] text-sm focus:outline-none focus:border-[#0B0B0D]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs text-[#4B453C] mb-1.5">Landmark / Suite (Optional)</label>
                  <input
                    type="text"
                    value={line2}
                    onChange={(e) => setLine2(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D8CFC0] text-sm focus:outline-none focus:border-[#0B0B0D]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#4B453C] mb-1.5">City *</label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D8CFC0] text-sm focus:outline-none focus:border-[#0B0B0D]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#4B453C] mb-1.5">State *</label>
                  <input
                    type="text"
                    required
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D8CFC0] text-sm focus:outline-none focus:border-[#0B0B0D]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#4B453C] mb-1.5">PIN Code *</label>
                  <input
                    type="text"
                    required
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="400001"
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D8CFC0] text-sm font-mono focus:outline-none focus:border-[#0B0B0D]"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4 pt-2 border-t border-[#F0EAE0]">
              <h2 className="font-display text-2xl font-semibold text-[#141417]">3. Payment Method</h2>
              <div className="space-y-2.5 text-sm">
                <label className="flex items-start gap-3 p-4 border border-[#0B0B0D] bg-[#FAF7F2] cursor-pointer">
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'Demo Insured Checkout'}
                    onChange={() => setPaymentMethod('Demo Insured Checkout')}
                    className="mt-1 accent-[#0B0B0D]"
                  />
                  <div>
                    <p className="font-medium text-[#141417]">Demo Order Simulation (No Real Charge)</p>
                    <p className="text-xs text-[#6E6559] mt-0.5">
                      Creates a verified demo order in the database so you can inspect order confirmation and admin order management.
                    </p>
                  </div>
                </label>

                <label
                  className={`flex items-start gap-3 p-4 border cursor-pointer ${
                    gateways.razorpayConfigured ? 'border-[#D8CFC0] bg-white' : 'border-[#E4DDD0] bg-[#FAF7F2]/60 opacity-75'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    disabled={!gateways.razorpayConfigured}
                    checked={paymentMethod === 'Razorpay Gateway'}
                    onChange={() => setPaymentMethod('Razorpay Gateway')}
                    className="mt-1 accent-[#0B0B0D]"
                  />
                  <div>
                    <p className="font-medium text-[#141417]">
                      Razorpay UPI / Cards {!gateways.razorpayConfigured && '(Not Configured in .env)'}
                    </p>
                    <p className="text-xs text-[#6E6559] mt-0.5">
                      Activates automatically when RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET are set on the server.
                    </p>
                  </div>
                </label>

                <label
                  className={`flex items-start gap-3 p-4 border cursor-pointer ${
                    gateways.stripeConfigured ? 'border-[#D8CFC0] bg-white' : 'border-[#E4DDD0] bg-[#FAF7F2]/60 opacity-75'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    disabled={!gateways.stripeConfigured}
                    checked={paymentMethod === 'Stripe Gateway'}
                    onChange={() => setPaymentMethod('Stripe Gateway')}
                    className="mt-1 accent-[#0B0B0D]"
                  />
                  <div>
                    <p className="font-medium text-[#141417]">
                      Stripe International Cards {!gateways.stripeConfigured && '(Not Configured in .env)'}
                    </p>
                    <p className="text-xs text-[#6E6559] mt-0.5">
                      Activates automatically when STRIPE_SECRET_KEY is configured in server environment variables.
                    </p>
                  </div>
                </label>
              </div>
            </div>

            {errorMsg && (
              <div className="p-3.5 bg-[#9E2A2B]/10 border border-[#9E2A2B]/30 text-xs text-[#9E2A2B] font-medium">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 py-4 px-6 bg-[#0B0B0D] text-[#FAF7F2] text-xs font-semibold tracking-[0.18em] uppercase hover:bg-[#8C6A2E] disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Lock className="w-4 h-4 text-[#C6A467]" />
              <span>{submitting ? 'Recording Demo Order...' : `Confirm Demo Order · ${formatInr(totalInr)}`}</span>
            </button>
          </form>

          {/* Right: Summary */}
          <aside className="lg:col-span-5 bg-white border border-[#E4DDD0] p-6 sm:p-8 space-y-6">
            <h2 className="font-display text-2xl font-semibold text-[#141417]">Bag Summary</h2>
            <div className="space-y-4 max-h-80 overflow-y-auto pr-1">
              {items.map((item) => (
                <div key={item.id} className="flex gap-3.5 pb-4 border-b border-[#F0EAE0]">
                  <div className="w-16 h-14 bg-[#F2EDE4] border border-[#E4DDD0] shrink-0 overflow-hidden">
                    <JewelleryVisual
                      imageUrl={item.product.imageUrl}
                      silhouette={item.product.plateSilhouette}
                      accentTone={item.product.accentTone}
                      alt={item.product.name}
                    />
                  </div>
                  <div className="flex-1 min-w-0 text-xs">
                    <p className="font-semibold text-[#141417] truncate">{item.product.name}</p>
                    <p className="text-[#6E6559] mt-0.5">
                      {item.selectedVariant} · {item.selectedSize} · Qty {item.quantity}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-medium tabular-nums">
                    {formatInr(item.product.priceInr * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            {!appliedCoupon ? (
              <form onSubmit={handleApplyCoupon} className="space-y-1.5">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    placeholder="Coupon code (AURELIA10)"
                    className="flex-1 px-3 py-2 bg-[#FAF7F2] border border-[#D8CFC0] text-xs font-mono uppercase"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#141417] text-[#FAF7F2] text-xs uppercase tracking-wider cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
                {couponError && <p className="text-[11px] text-[#9E2A2B]">{couponError}</p>}
              </form>
            ) : (
              <div className="flex items-center justify-between bg-[#FAF7F2] border border-[#C6A467] px-3 py-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-mono">
                  <Tag className="w-3.5 h-3.5 text-[#8C6A2E]" />
                  {appliedCoupon.code}
                </span>
                <button
                  type="button"
                  onClick={() => onApplyCoupon(null, 0)}
                  className="text-[11px] uppercase text-[#6E6559] hover:text-[#9E2A2B] cursor-pointer"
                >
                  Remove
                </button>
              </div>
            )}

            <div className="space-y-2 text-xs pt-2 border-t border-[#F0EAE0]">
              <div className="flex justify-between text-[#4B453C]">
                <span>Subtotal (Demo)</span>
                <span className="font-mono tabular-nums">{formatInr(subtotalInr)}</span>
              </div>
              {discountInr > 0 && (
                <div className="flex justify-between text-[#2E5E3E]">
                  <span>Privilege Discount</span>
                  <span className="font-mono tabular-nums">-{formatInr(discountInr)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#4B453C]">
                <span>Insured Vault Courier</span>
                <span className="font-mono tabular-nums">{shippingInr === 0 ? 'Complimentary' : formatInr(shippingInr)}</span>
              </div>
              <div className="flex justify-between text-[#4B453C]">
                <span>GST (3%)</span>
                <span className="font-mono tabular-nums">{formatInr(gstInr)}</span>
              </div>
              <div className="flex justify-between text-base font-semibold text-[#0B0B0D] pt-3 border-t border-[#E4DDD0]">
                <span>Total (Demo)</span>
                <span className="font-mono tabular-nums">{formatInr(totalInr)}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-[#6E6559] pt-2">
              <ShieldCheck className="w-4 h-4 text-[#8C6A2E] shrink-0" />
              <span>Demo storefront — no live payment or card details are collected here.</span>
            </div>
          </aside>
        </div>
      )}
    </section>
  );
}
