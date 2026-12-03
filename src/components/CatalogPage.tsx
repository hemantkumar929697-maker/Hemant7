import { useMemo, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import type { CategoryName, Product } from '../types';
import { ProductCard } from './ProductCard';

interface CatalogPageProps {
  products: Product[];
  selectedCategory: string;
  searchQuery: string;
  wishlistIds: string[];
  onCategoryChange: (category: string) => void;
  onSearchChange: (q: string) => void;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
}

const ALL_CATEGORIES: Array<'All' | CategoryName> = [
  'All',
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

const METALS = [
  'All',
  '22K Yellow Gold',
  '18K Champagne Gold',
  '18K White Gold',
  '18K Rose Gold',
  'Platinum 950',
  '925 Sterling Silver',
];

export function CatalogPage({
  products,
  selectedCategory,
  searchQuery,
  wishlistIds,
  onCategoryChange,
  onSearchChange,
  onSelectProduct,
  onQuickAdd,
  onToggleWishlist,
}: CatalogPageProps) {
  const [selectedMetal, setSelectedMetal] = useState<string>('All');
  const [priceBracket, setPriceBracket] = useState<'all' | 'under50k' | '50k-2l' | 'above2l'>('all');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'rating' | 'newest'>('featured');
  const [showFilters, setShowFilters] = useState(false);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = products.filter((p) => {
      if (selectedCategory !== 'All' && p.category !== selectedCategory && !p.tags.includes(selectedCategory)) {
        return false;
      }
      if (selectedMetal !== 'All' && p.metal !== selectedMetal) {
        return false;
      }
      if (priceBracket === 'under50k' && p.priceInr >= 50000) return false;
      if (priceBracket === '50k-2l' && (p.priceInr < 50000 || p.priceInr > 200000)) return false;
      if (priceBracket === 'above2l' && p.priceInr <= 200000) return false;
      if (inStockOnly && p.stock <= 0) return false;
      if (q) {
        const hit =
          p.name.toLowerCase().includes(q) ||
          p.subtitle.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.metal.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });

    list = [...list];
    switch (sortBy) {
      case 'price-asc':
        list.sort((a, b) => a.priceInr - b.priceInr);
        break;
      case 'price-desc':
        list.sort((a, b) => b.priceInr - a.priceInr);
        break;
      case 'rating':
        list.sort((a, b) => b.rating - a.rating);
        break;
      case 'newest':
        list.sort((a, b) => Number(b.isNewArrival) - Number(a.isNewArrival));
        break;
      default:
        list.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || Number(b.isBestseller) - Number(a.isBestseller));
    }
    return list;
  }, [products, selectedCategory, selectedMetal, priceBracket, inStockOnly, searchQuery, sortBy]);

  const resetFilters = () => {
    onCategoryChange('All');
    onSearchChange('');
    setSelectedMetal('All');
    setPriceBracket('all');
    setInStockOnly(false);
    setSortBy('featured');
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="border-b border-[#E4DDD0] pb-8 mb-8">
        <p className="text-xs tracking-[0.2em] uppercase text-[#8C6A2E] mb-2">
          AURELIA LUXE Archive · Demo Catalogue
        </p>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#141417]">
            {selectedCategory === 'All' ? 'All Fine Jewellery' : selectedCategory}
          </h1>
          <p className="text-xs text-[#6E6559] font-mono tabular-nums">
            Showing {filtered.length} of {products.length} pieces
          </p>
        </div>

        {/* Category Segmented Bar */}
        <div className="mt-8 flex items-center gap-2 overflow-x-auto pb-2">
          {ALL_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => onCategoryChange(cat)}
              className={`px-4 py-2 text-xs font-medium tracking-wider uppercase border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[#0B0B0D] text-[#FAF7F2] border-[#0B0B0D]'
                  : 'bg-white text-[#4B453C] border-[#E4DDD0] hover:border-[#0B0B0D]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Search, Filter Toggle & Sort Toolbar */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 mb-8">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#8C8275] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by piece, metal, diamond, or SKU..."
            aria-label="Search catalogue"
            className="w-full pl-10 pr-9 py-2.5 bg-white border border-[#D8CFC0] text-sm text-[#141417] focus:outline-none focus:border-[#0B0B0D]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8C8275] hover:text-[#141417] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium tracking-wider uppercase border transition-colors cursor-pointer ${
              showFilters ? 'bg-[#0B0B0D] text-[#FAF7F2] border-[#0B0B0D]' : 'bg-white text-[#141417] border-[#D8CFC0]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters</span>
          </button>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            aria-label="Sort products"
            className="px-4 py-2.5 bg-white border border-[#D8CFC0] text-xs font-medium tracking-wider uppercase text-[#141417] focus:outline-none focus:border-[#0B0B0D] cursor-pointer"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
            <option value="newest">Newest Arrivals</option>
          </select>
        </div>
      </div>

      {/* Expandable Advanced Filter Bar */}
      {showFilters && (
        <div className="bg-white border border-[#E4DDD0] p-6 mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <label className="block text-[11px] uppercase tracking-[0.14em] text-[#6E6559] mb-2">
              Precious Metal
            </label>
            <select
              value={selectedMetal}
              onChange={(e) => setSelectedMetal(e.target.value)}
              className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#D8CFC0] text-xs text-[#141417]"
            >
              {METALS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-[0.14em] text-[#6E6559] mb-2">
              Price Range (INR Demo)
            </label>
            <select
              value={priceBracket}
              onChange={(e) => setPriceBracket(e.target.value as typeof priceBracket)}
              className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#D8CFC0] text-xs text-[#141417]"
            >
              <option value="all">All Prices</option>
              <option value="under50k">Under ₹50,000</option>
              <option value="50k-2l">₹50,000 – ₹2,00,000</option>
              <option value="above2l">Above ₹2,00,000</option>
            </select>
          </div>

          <div className="flex items-end">
            <label className="inline-flex items-center gap-2.5 text-xs font-medium text-[#141417] cursor-pointer py-2">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="w-4 h-4 accent-[#0B0B0D]"
              />
              <span>In Stock Only</span>
            </label>
          </div>

          <div className="flex items-end justify-end">
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-medium uppercase tracking-wider text-[#8C6A2E] hover:text-[#0B0B0D] underline underline-offset-4 cursor-pointer"
            >
              Reset All Filters
            </button>
          </div>
        </div>
      )}

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E4DDD0] p-12 text-center space-y-4">
          <h3 className="font-display text-2xl text-[#141417]">No matching pieces found</h3>
          <p className="text-sm text-[#6E6559] max-w-md mx-auto">
            Refine your search or clear active metal and price filters to browse the complete AURELIA LUXE archive.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-6 py-2.5 bg-[#0B0B0D] text-[#FAF7F2] text-xs font-medium tracking-wider uppercase cursor-pointer"
          >
            View All Creations
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {filtered.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              isWishlisted={wishlistIds.includes(product.id)}
              onSelect={onSelectProduct}
              onQuickAdd={onQuickAdd}
              onToggleWishlist={onToggleWishlist}
            />
          ))}
        </div>
      )}
    </section>
  );
}
