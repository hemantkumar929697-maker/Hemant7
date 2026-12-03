import { Heart, ShoppingBag, Star } from 'lucide-react';
import { calcDiscountPercent, formatInr } from '../lib/format';
import type { Product } from '../types';
import { JewelleryVisual } from './JewelleryVisual';

interface ProductCardProps {
  product: Product;
  isWishlisted: boolean;
  onSelect: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
}

export function ProductCard({
  product,
  isWishlisted,
  onSelect,
  onQuickAdd,
  onToggleWishlist,
}: ProductCardProps) {
  const discountPct = calcDiscountPercent(product.priceInr, product.originalPriceInr);

  return (
    <article className="group flex flex-col bg-white border border-[#E4DDD0] transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F2EDE4]">
        <button
          type="button"
          onClick={() => onSelect(product)}
          className="w-full h-full block cursor-pointer text-left"
          aria-label={`View details for ${product.name}`}
        >
          <JewelleryVisual
            imageUrl={product.imageUrl}
            silhouette={product.plateSilhouette}
            accentTone={product.accentTone}
            alt={product.name}
            sku={product.sku}
            className="transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist(product.id);
          }}
          aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className="absolute top-3 right-3 p-2 bg-white/90 backdrop-blur-sm border border-[#E4DDD0] text-[#141417] hover:text-[#8C6A2E] transition-colors cursor-pointer"
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-[#8C6A2E] text-[#8C6A2E]' : ''}`} />
        </button>

        {product.stock <= 2 && product.stock > 0 && (
          <span className="absolute bottom-3 left-3 text-[11px] font-medium tracking-wide px-2 py-0.5 bg-[#0B0B0D]/85 text-[#FAF7F2]">
            Only {product.stock} Left
          </span>
        )}
        {product.stock === 0 && (
          <span className="absolute bottom-3 left-3 text-[11px] font-medium tracking-wide px-2 py-0.5 bg-[#0B0B0D]/90 text-[#E5D3B3]">
            Waitlist Only
          </span>
        )}
      </div>

      <div className="p-5 flex flex-col flex-1 justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[11px] tracking-[0.12em] uppercase text-[#6E6559]">
            <span className="truncate">{product.category} · {product.metal}</span>
            <span className="inline-flex items-center gap-1 shrink-0 font-mono tabular-nums text-[#4B453C]">
              <Star className="w-3 h-3 fill-[#C6A467] text-[#C6A467]" />
              {product.rating.toFixed(1)}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onSelect(product)}
            className="text-left block w-full cursor-pointer"
          >
            <h3 className="font-display text-xl font-semibold text-[#141417] group-hover:text-[#8C6A2E] transition-colors line-clamp-1">
              {product.name}
            </h3>
          </button>

          <p className="text-xs text-[#6E6559] line-clamp-1">{product.subtitle}</p>
        </div>

        <div className="pt-3 border-t border-[#F0EAE0] flex items-center justify-between gap-3">
          <div>
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-[15px] font-medium text-[#0B0B0D] tabular-nums">
                {formatInr(product.priceInr)}
              </span>
              {product.originalPriceInr > product.priceInr && (
                <span className="font-mono text-xs text-[#8C8275] line-through tabular-nums">
                  {formatInr(product.originalPriceInr)}
                </span>
              )}
            </div>
            <span className="block text-[10px] text-[#8C6A2E] tracking-wide">
              Demo Price {discountPct > 0 ? `· Save ${discountPct}%` : ''}
            </span>
          </div>

          <button
            type="button"
            disabled={product.stock === 0}
            onClick={() => onQuickAdd(product)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0B0B0D] text-[#FAF7F2] text-xs font-medium tracking-wider uppercase hover:bg-[#8C6A2E] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{product.stock === 0 ? 'Sold Out' : 'Add'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
