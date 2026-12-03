import { useState } from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { formatInr } from '../lib/format';
import type { CartItem, Coupon } from '../types';
import { JewelleryVisual } from './JewelleryVisual';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  appliedCoupon: Coupon | null;
  discountInr: number;
  onClose: () => void;
  onUpdateQty: (itemId: string, quantity: number) => void;
  onRemoveItem: (itemId: string) => void;
  onApplyCoupon: (coupon: Coupon | null, discountInr: number) => void;
  onCheckout: () => void;
}

export function CartDrawer({
  open,
  items,
  appliedCoupon,
  discountInr,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onApplyCoupon,
  onCheckout,
}: CartDrawerProps) {
  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);

  if (!open) return null;

  const subtotalInr = items.reduce((sum, it) => sum + it.product.priceInr * it.quantity, 0);
  const afterDiscount = Math.max(0, subtotalInr - discountInr);
  const shippingInr = afterDiscount === 0 || afterDiscount >= 50000 ? 0 : 1200;
  const gstInr = Math.round(afterDiscount * 0.03);
  const totalInr = afterDiscount + shippingInr + gstInr;

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError(null);
    setApplying(true);
    try {
      const res = await apiFetch<{ coupon: Coupon; discountInr: number }>('/api/coupons/validate', {
        method: 'POST',
        body: JSON.stringify({ code: couponInput, subtotalInr }),
      });
      onApplyCoupon(res.coupon, res.discountInr);
      setCouponInput('');
    } catch (err) {
      setCouponError(err instanceof Error ? err.message : 'Invalid code');
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#0B0B0D]/60 backdrop-blur-xs">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <aside
        className="relative z-10 w-full max-w-md bg-[#FAF7F2] h-full flex flex-col border-l border-[#E4DDD0] shadow-2xl"
        aria-label="Shopping Bag"
      >
        <div className="px-6 py-5 border-b border-[#E4DDD0] flex items-center justify-between bg-white">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-4 h-4 text-[#8C6A2E]" />
            <h2 className="font-display text-2xl font-semibold text-[#141417]">
              Your Shopping Bag ({items.reduce((s, i) => s + i.quantity, 0)})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shopping bag"
            className="p-2 text-[#4B453C] hover:text-[#0B0B0D] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {items.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <p className="font-display text-2xl text-[#141417]">Your Atelier Bag is Empty</p>
              <p className="text-xs text-[#6E6559] max-w-xs mx-auto leading-relaxed">
                Explore our 22K gold cuffs, certified diamond solitaires, and bridal suites to begin curating your selection.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2.5 bg-[#0B0B0D] text-[#FAF7F2] text-xs font-medium tracking-wider uppercase cursor-pointer"
              >
                Continue Exploring
              </button>
            </div>
          ) : (
            items.map((item) => (
              <div key={item.id} className="flex gap-4 pb-5 border-b border-[#E4DDD0]">
                <div className="w-24 h-20 bg-[#F2EDE4] border border-[#E4DDD0] shrink-0 overflow-hidden">
                  <JewelleryVisual
                    imageUrl={item.product.imageUrl}
                    silhouette={item.product.plateSilhouette}
                    accentTone={item.product.accentTone}
                    alt={item.product.name}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-lg font-semibold text-[#141417] truncate">
                      {item.product.name}
                    </h3>
                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.id)}
                      aria-label={`Remove ${item.product.name}`}
                      className="text-[#8C8275] hover:text-[#9E2A2B] p-1 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-[11px] text-[#6E6559] mt-0.5">
                    {item.selectedVariant} · Size {item.selectedSize}
                  </p>
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <div className="inline-flex items-center border border-[#D8CFC0] bg-white">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.id, item.quantity - 1)}
                        aria-label="Decrease quantity"
                        className="p-1.5 text-[#141417] hover:bg-[#F2EDE4] cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-2.5 text-xs font-mono tabular-nums">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.id, item.quantity + 1)}
                        aria-label="Increase quantity"
                        className="p-1.5 text-[#141417] hover:bg-[#F2EDE4] cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <span className="font-mono text-sm font-medium text-[#0B0B0D] tabular-nums">
                      {formatInr(item.product.priceInr * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="bg-white border-t border-[#E4DDD0] p-6 space-y-4">
            {/* Coupon Box */}
            {appliedCoupon ? (
              <div className="flex items-center justify-between bg-[#FAF7F2] border border-[#C6A467] px-3.5 py-2.5 text-xs">
                <div className="flex items-center gap-2">
                  <Tag className="w-3.5 h-3.5 text-[#8C6A2E]" />
                  <span className="font-mono font-medium text-[#141417]">{appliedCoupon.code}</span>
                  <span className="text-[#2E5E3E]">(-{formatInr(discountInr)})</span>
                </div>
                <button
                  type="button"
                  onClick={() => onApplyCoupon(null, 0)}
                  className="text-[11px] uppercase tracking-wider text-[#6E6559] hover:text-[#9E2A2B] cursor-pointer"
                >
                  Remove
                </button>
              </div>
            ) : (
              <form onSubmit={handleApplyCoupon} className="space-y-1.5">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Privilege code (e.g. AURELIA10)"
                    className="flex-1 px-3 py-2 bg-[#FAF7F2] border border-[#D8CFC0] text-xs font-mono uppercase focus:outline-none focus:border-[#0B0B0D]"
                  />
                  <button
                    type="submit"
                    disabled={applying || !couponInput.trim()}
                    className="px-4 py-2 bg-[#141417] text-[#FAF7F2] text-xs uppercase tracking-wider disabled:opacity-40 cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
                {couponError && <p className="text-[11px] text-[#9E2A2B]">{couponError}</p>}
              </form>
            )}

            {/* Totals Breakdown */}
            <div className="space-y-1.5 text-xs border-t border-[#F0EAE0] pt-3">
              <div className="flex justify-between text-[#4B453C]">
                <span>Subtotal (Demo Prices)</span>
                <span className="font-mono tabular-nums">{formatInr(subtotalInr)}</span>
              </div>
              {discountInr > 0 && (
                <div className="flex justify-between text-[#2E5E3E]">
                  <span>Privilege Savings</span>
                  <span className="font-mono tabular-nums">-{formatInr(discountInr)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#4B453C]">
                <span>Insured Vault Delivery</span>
                <span className="font-mono tabular-nums">{shippingInr === 0 ? 'Complimentary' : formatInr(shippingInr)}</span>
              </div>
              <div className="flex justify-between text-[#4B453C]">
                <span>Estimated GST (3%)</span>
                <span className="font-mono tabular-nums">{formatInr(gstInr)}</span>
              </div>
              <div className="flex justify-between text-sm font-semibold text-[#0B0B0D] pt-2 border-t border-[#F0EAE0]">
                <span>Estimated Total</span>
                <span className="font-mono tabular-nums">{formatInr(totalInr)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onCheckout}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 bg-[#0B0B0D] text-[#FAF7F2] text-xs font-semibold tracking-[0.16em] uppercase hover:bg-[#8C6A2E] transition-colors cursor-pointer"
            >
              <span>Proceed to Demo Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
