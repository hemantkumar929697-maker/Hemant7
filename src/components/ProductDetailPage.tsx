import { useEffect, useState } from 'react';
import { ArrowLeft, Check, Heart, Minus, Plus, Shield, ShoppingBag, Star, Truck } from 'lucide-react';
import { calcDiscountPercent, formatInr } from '../lib/format';
import type { Product } from '../types';
import { JewelleryVisual } from './JewelleryVisual';
import { ProductCard } from './ProductCard';

interface ProductDetailPageProps {
  product: Product;
  relatedProducts: Product[];
  isWishlisted: boolean;
  onBack: () => void;
  onAddToCart: (product: Product, quantity: number, size: string, variant: string) => void;
  onToggleWishlist: (productId: string) => void;
  onSelectProduct: (product: Product) => void;
}

export function ProductDetailPage({
  product,
  relatedProducts,
  isWishlisted,
  onBack,
  onAddToCart,
  onToggleWishlist,
  onSelectProduct,
}: ProductDetailPageProps) {
  const [selectedSize, setSelectedSize] = useState(product.sizes[0] || 'Standard');
  const [selectedVariant, setSelectedVariant] = useState(product.variants[0] || product.metal);
  const [quantity, setQuantity] = useState(1);
  const [galleryView, setGalleryView] = useState<'primary' | 'blueprint' | 'hallmark'>('primary');
  const [addedFeedback, setAddedFeedback] = useState(false);

  useEffect(() => {
    setSelectedSize(product.sizes[0] || 'Standard');
    setSelectedVariant(product.variants[0] || product.metal);
    setQuantity(1);
    setGalleryView('primary');
  }, [product]);

  const discountPct = calcDiscountPercent(product.priceInr, product.originalPriceInr);

  const handleAdd = () => {
    onAddToCart(product, quantity, selectedSize, selectedVariant);
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 1800);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.14em] uppercase text-[#4B453C] hover:text-[#0B0B0D] mb-8 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Collection</span>
      </button>

      {/* Contiguous PDP Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Left: Sticky Gallery */}
        <div className="lg:col-span-7 space-y-4 lg:sticky lg:top-24">
          <div className="aspect-[4/3] w-full bg-[#F2EDE4] border border-[#E4DDD0] overflow-hidden">
            <JewelleryVisual
              imageUrl={product.imageUrl}
              silhouette={product.plateSilhouette}
              accentTone={product.accentTone}
              alt={product.name}
              sku={product.sku}
              viewMode={galleryView}
              metalLabel={selectedVariant}
              purityLabel={product.purity}
              weightGrams={product.weightGrams}
              hallmarkCode={product.hallmarkCode}
              diamondCarats={product.diamondCarats}
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <button
              type="button"
              onClick={() => setGalleryView('primary')}
              className={`aspect-[4/3] border overflow-hidden transition-all cursor-pointer ${
                galleryView === 'primary' ? 'border-[#0B0B0D] ring-1 ring-[#0B0B0D]' : 'border-[#E4DDD0] opacity-75 hover:opacity-100'
              }`}
            >
              <JewelleryVisual
                imageUrl={product.imageUrl}
                silhouette={product.plateSilhouette}
                accentTone={product.accentTone}
                alt={`${product.name} studio view`}
                viewMode="primary"
              />
            </button>
            <button
              type="button"
              onClick={() => setGalleryView('blueprint')}
              className={`aspect-[4/3] border overflow-hidden transition-all cursor-pointer ${
                galleryView === 'blueprint' ? 'border-[#0B0B0D] ring-1 ring-[#0B0B0D]' : 'border-[#E4DDD0] opacity-75 hover:opacity-100'
              }`}
            >
              <JewelleryVisual
                imageUrl={product.imageUrl}
                silhouette={product.plateSilhouette}
                accentTone="obsidian"
                alt={`${product.name} proportion study`}
                sku={product.sku}
                viewMode="blueprint"
                metalLabel={selectedVariant}
              />
            </button>
            <button
              type="button"
              onClick={() => setGalleryView('hallmark')}
              className={`aspect-[4/3] border overflow-hidden transition-all cursor-pointer ${
                galleryView === 'hallmark' ? 'border-[#0B0B0D] ring-1 ring-[#0B0B0D]' : 'border-[#E4DDD0] opacity-75 hover:opacity-100'
              }`}
            >
              <div className="w-full h-full bg-[#0B0B0D] text-[#FAF7F2] flex flex-col items-center justify-center p-3 text-center">
                <span className="text-[10px] tracking-[0.18em] uppercase text-[#C6A467]">Hallmark</span>
                <span className="font-mono text-xs mt-1">{product.hallmarkCode}</span>
                <span className="text-[10px] text-[#9E9587] mt-1">{product.purity}</span>
              </div>
            </button>
          </div>
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="lg:col-span-5 space-y-6 bg-white border border-[#E4DDD0] p-6 sm:p-8">
          <div className="space-y-2 border-b border-[#F0EAE0] pb-5">
            <div className="flex items-center justify-between text-xs tracking-[0.14em] uppercase text-[#6E6559]">
              <span>{product.category}</span>
              <span className="font-mono">{product.sku}</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#141417]">
              {product.name}
            </h1>
            <p className="text-sm text-[#4B453C]">{product.subtitle}</p>
            <div className="flex items-center gap-2 pt-1 text-xs text-[#6E6559]">
              <span className="inline-flex items-center gap-1 font-medium text-[#141417]">
                <Star className="w-3.5 h-3.5 fill-[#C6A467] text-[#C6A467]" />
                {product.rating.toFixed(1)}
              </span>
              <span>·</span>
              <span>{product.reviewCount} Sample Ratings</span>
              <span>·</span>
              <span className={product.stock > 0 ? 'text-[#2E5E3E] font-medium' : 'text-[#9E2A2B] font-medium'}>
                {product.stock > 0 ? `In Stock (${product.stock} pieces)` : 'Out of Stock'}
              </span>
            </div>
          </div>

          {/* Pricing */}
          <div className="space-y-1">
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-2xl font-medium text-[#0B0B0D] tabular-nums">
                {formatInr(product.priceInr)}
              </span>
              {product.originalPriceInr > product.priceInr && (
                <span className="font-mono text-sm text-[#8C8275] line-through tabular-nums">
                  {formatInr(product.originalPriceInr)}
                </span>
              )}
              {discountPct > 0 && (
                <span className="text-xs font-medium text-[#8C6A2E]">Save {discountPct}%</span>
              )}
            </div>
            <p className="text-[11px] text-[#6E6559]">
              Illustrative Demo Price · Inclusive of crafting · 3% GST calculated at demo checkout
            </p>
          </div>

          <p className="text-sm text-[#2D2924] leading-relaxed">{product.description}</p>

          {/* Metal Variant Selector */}
          <div>
            <label className="block text-xs uppercase tracking-[0.14em] text-[#6E6559] mb-2.5">
              Precious Metal Finish: <span className="text-[#141417] font-medium">{selectedVariant}</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {product.variants.map((variant) => (
                <button
                  key={variant}
                  type="button"
                  onClick={() => setSelectedVariant(variant)}
                  className={`px-3.5 py-2 text-xs border transition-colors cursor-pointer ${
                    selectedVariant === variant
                      ? 'border-[#0B0B0D] bg-[#0B0B0D] text-[#FAF7F2]'
                      : 'border-[#D8CFC0] bg-[#FAF7F2] text-[#141417] hover:border-[#0B0B0D]'
                  }`}
                >
                  {variant}
                </button>
              ))}
            </div>
          </div>

          {/* Size Selector */}
          <div>
            <label className="block text-xs uppercase tracking-[0.14em] text-[#6E6559] mb-2.5">
              Select Size: <span className="text-[#141417] font-medium">{selectedSize}</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {product.sizes.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setSelectedSize(size)}
                  className={`px-3.5 py-2 text-xs font-mono border transition-colors cursor-pointer ${
                    selectedSize === size
                      ? 'border-[#0B0B0D] bg-[#0B0B0D] text-[#FAF7F2]'
                      : 'border-[#D8CFC0] bg-white text-[#141417] hover:border-[#0B0B0D]'
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          {/* Quantity & Actions */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center border border-[#D8CFC0]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="p-3 text-[#141417] hover:bg-[#F2EDE4] cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="px-4 font-mono text-sm tabular-nums">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                  aria-label="Increase quantity"
                  className="p-3 text-[#141417] hover:bg-[#F2EDE4] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                disabled={product.stock === 0}
                onClick={handleAdd}
                className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-6 bg-[#0B0B0D] text-[#FAF7F2] text-xs font-semibold tracking-[0.16em] uppercase hover:bg-[#8C6A2E] disabled:opacity-40 transition-colors cursor-pointer"
              >
                {addedFeedback ? (
                  <>
                    <Check className="w-4 h-4 text-[#C6A467]" />
                    <span>Added to Bag</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4 text-[#C6A467]" />
                    <span>{product.stock === 0 ? 'Currently Unavailable' : 'Add to Shopping Bag'}</span>
                  </>
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={() => onToggleWishlist(product.id)}
              className="w-full inline-flex items-center justify-center gap-2 py-3 border border-[#D8CFC0] text-xs font-medium tracking-[0.14em] uppercase text-[#141417] hover:border-[#0B0B0D] transition-colors cursor-pointer"
            >
              <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-[#8C6A2E] text-[#8C6A2E]' : ''}`} />
              <span>{isWishlisted ? 'Saved in Wishlist' : 'Save to Wishlist'}</span>
            </button>
          </div>

          {/* Specifications Table */}
          <div className="pt-4 border-t border-[#F0EAE0] space-y-2.5 text-xs">
            <div className="flex justify-between py-1 border-b border-[#FAF7F2]">
              <span className="text-[#6E6559]">Hallmark & Purity</span>
              <span className="font-medium text-[#141417]">{product.purity} ({product.hallmarkCode})</span>
            </div>
            <div className="flex justify-between py-1 border-b border-[#FAF7F2]">
              <span className="text-[#6E6559]">Gross Weight</span>
              <span className="font-mono tabular-nums text-[#141417]">{product.weightGrams.toFixed(1)} grams</span>
            </div>
            {product.diamondCarats && (
              <div className="flex justify-between py-1 border-b border-[#FAF7F2]">
                <span className="text-[#6E6559]">Diamond Specification</span>
                <span className="font-mono text-[#141417]">{product.diamondCarats}</span>
              </div>
            )}
            <div className="flex justify-between py-1">
              <span className="text-[#6E6559]">Atelier Craft Time</span>
              <span className="font-mono tabular-nums text-[#141417]">{product.craftHours} Artisan Hours</span>
            </div>
          </div>

          <div className="bg-[#FAF7F2] p-4 space-y-2 text-xs text-[#4B453C]">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#8C6A2E] shrink-0" />
              <span>Complimentary insured vault transit on orders above ₹50,000 (Demo).</span>
            </div>
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#8C6A2E] shrink-0" />
              <span>15-day complimentary resize & demo return inspection window.</span>
            </div>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <div className="mt-20 border-t border-[#E4DDD0] pt-14">
          <p className="text-xs tracking-[0.2em] uppercase text-[#8C6A2E] mb-2">Complementary Pieces</p>
          <h2 className="font-display text-3xl font-semibold text-[#141417] mb-8">
            You May Also Adore
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedProducts.map((rp) => (
              <ProductCard
                key={rp.id}
                product={rp}
                isWishlisted={false}
                onSelect={onSelectProduct}
                onQuickAdd={(p) => onAddToCart(p, 1, p.sizes[0] || 'Standard', p.variants[0] || p.metal)}
                onToggleWishlist={onToggleWishlist}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
