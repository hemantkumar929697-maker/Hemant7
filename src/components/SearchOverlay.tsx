import { useState } from 'react';
import { Search, X } from 'lucide-react';
import { formatInr } from '../lib/format';
import type { Product } from '../types';
import { JewelleryVisual } from './JewelleryVisual';

interface SearchOverlayProps {
  open: boolean;
  products: Product[];
  onClose: () => void;
  onSelectProduct: (product: Product) => void;
  onSearchSubmit: (query: string) => void;
}

export function SearchOverlay({
  open,
  products,
  onClose,
  onSelectProduct,
  onSearchSubmit,
}: SearchOverlayProps) {
  const [q, setQ] = useState('');

  if (!open) return null;

  const trimmed = q.trim().toLowerCase();
  const matches = trimmed
    ? products
        .filter(
          (p) =>
            p.name.toLowerCase().includes(trimmed) ||
            p.category.toLowerCase().includes(trimmed) ||
            p.metal.toLowerCase().includes(trimmed) ||
            p.sku.toLowerCase().includes(trimmed),
        )
        .slice(0, 6)
    : products.filter((p) => p.isBestseller).slice(0, 4);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchSubmit(q);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0B0B0D]/60 backdrop-blur-xs flex items-start justify-center pt-16 px-4">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full max-w-2xl bg-[#FAF7F2] border border-[#E4DDD0] shadow-2xl p-6 space-y-5">
        <form onSubmit={handleSubmit} className="flex items-center gap-3 border-b border-[#D8CFC0] pb-3">
          <Search className="w-5 h-5 text-[#8C6A2E]" />
          <input
            type="text"
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search diamond rings, 22K cuffs, bridal chokers, or SKU..."
            className="flex-1 bg-transparent text-base text-[#141417] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="p-1 text-[#6E6559] hover:text-[#0B0B0D] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </form>

        <div className="space-y-3">
          <p className="text-[11px] uppercase tracking-[0.16em] text-[#8C6A2E]">
            {trimmed ? `Instant Archive Matches (${matches.length})` : 'Popular Searches'}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {matches.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  onSelectProduct(p);
                  onClose();
                }}
                className="flex items-center gap-3 p-2.5 bg-white border border-[#E4DDD0] hover:border-[#0B0B0D] text-left cursor-pointer"
              >
                <div className="w-14 h-12 bg-[#F2EDE4] shrink-0 overflow-hidden">
                  <JewelleryVisual
                    imageUrl={p.imageUrl}
                    silhouette={p.plateSilhouette}
                    accentTone={p.accentTone}
                    alt={p.name}
                  />
                </div>
                <div className="min-w-0">
                  <p className="font-display text-base font-semibold text-[#141417] truncate">{p.name}</p>
                  <p className="font-mono text-xs text-[#6E6559] tabular-nums">{formatInr(p.priceInr)}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
