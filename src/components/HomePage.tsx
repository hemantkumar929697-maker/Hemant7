import { useState } from 'react';
import { ArrowRight, Check, Copy, Sparkles } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { formatInr } from '../lib/format';
import type { Banner, CategoryName, Coupon, DemoTestimonial, Product } from '../types';
import type { ActiveRoute } from './Navbar';
import { ProductCard } from './ProductCard';

interface HomePageProps {
  heroBanner?: Banner;
  editorialBanner?: Banner;
  featured: Product[];
  bestsellers: Product[];
  newArrivals: Product[];
  coupons: Coupon[];
  testimonials: DemoTestimonial[];
  wishlistIds: string[];
  onNavigate: (route: ActiveRoute, category?: string) => void;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
}

const COLLECTION_TILES: Array<{
  category: CategoryName;
  tagline: string;
  imageUrl: string;
}> = [
  {
    category: 'Gold Jewellery',
    tagline: '22K BIS Hallmarked Sculptural Gold',
    imageUrl: '/src/assets/images/collection_gold_heritage_1796298943583.jpg',
  },
  {
    category: 'Diamond Jewellery',
    tagline: 'VVS-EF IGI Certified Brilliants',
    imageUrl: '/src/assets/images/collection_diamond_bridal_1796298944676.jpg',
  },
  {
    category: 'Bridal Jewellery',
    tagline: 'Heirloom Parures & Pear-Drop Chokers',
    imageUrl: '/src/assets/images/product_bridal_choker_1796298944624.jpg',
  },
  {
    category: 'Silver Jewellery',
    tagline: '925 Sterling & Rhodium Satin Craft',
    imageUrl: '/src/assets/images/product_silver_artisan_1796298944645.jpg',
  },
  {
    category: "Men's Jewellery",
    tagline: 'Matte Gold Signets & Heavy Box Links',
    imageUrl: '/src/assets/images/product_mens_signet_1796298944664.jpg',
  },
];

const QUICK_CATEGORIES: CategoryName[] = [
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

export function HomePage({
  heroBanner,
  editorialBanner,
  featured,
  bestsellers,
  newArrivals,
  coupons,
  testimonials,
  wishlistIds,
  onNavigate,
  onSelectProduct,
  onQuickAdd,
  onToggleWishlist,
}: HomePageProps) {
  const [showcaseTab, setShowcaseTab] = useState<'bestsellers' | 'new' | 'featured'>('bestsellers');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterMsg, setNewsletterMsg] = useState<string | null>(null);
  const [newsletterErr, setNewsletterErr] = useState<string | null>(null);
  const [submittingNews, setSubmittingNews] = useState(false);

  const displayedShowcase =
    showcaseTab === 'bestsellers'
      ? bestsellers.slice(0, 6)
      : showcaseTab === 'new'
        ? newArrivals.slice(0, 6)
        : featured.slice(0, 6);

  const handleCopyCoupon = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => undefined);
    setCopiedCode(code);
    window.setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewsletterMsg(null);
    setNewsletterErr(null);
    setSubmittingNews(true);
    try {
      const res = await apiFetch<{ ok: boolean; message: string }>('/api/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email: newsletterEmail }),
      });
      setNewsletterMsg(res.message);
      setNewsletterEmail('');
    } catch (err) {
      setNewsletterErr(err instanceof Error ? err.message : 'Unable to subscribe.');
    } finally {
      setSubmittingNews(false);
    }
  };

  const heroImg = heroBanner?.imageUrl || '/src/assets/images/hero_aurelia_diamond_1796298944006.jpg';

  return (
    <div>
      {/* 1. Luxury Hero Banner */}
      <section className="relative bg-[#0B0B0D] text-[#FAF7F2] overflow-hidden">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[540px] lg:min-h-[620px]">
          <div className="lg:col-span-5 flex flex-col justify-center px-6 sm:px-10 lg:px-12 py-14 lg:py-20 z-10">
            <p className="text-xs tracking-[0.22em] uppercase text-[#C6A467] mb-4">
              {heroBanner?.kicker || 'Haute Joaillerie · Mumbai & Paris Atelier'}
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[58px] font-normal leading-[1.08] tracking-tight text-balance mb-5">
              {heroBanner?.headline || 'Elegance That Lasts Forever.'}
            </h1>
            <p className="text-sm sm:text-base text-[#D4CCC0] leading-relaxed max-w-md mb-8">
              {heroBanner?.subheadline ||
                'Handcrafted 22K gold, IGI-certified diamonds, and sculptural 925 sterling silver designed as modern heirlooms.'}
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('catalog', 'All')}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 bg-[#C6A467] text-[#0B0B0D] text-xs font-semibold tracking-[0.16em] uppercase hover:bg-[#D9BC84] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{heroBanner?.ctaPrimaryLabel || 'Shop Now'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById('collections-section');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                  else onNavigate('catalog', 'All');
                }}
                className="inline-flex items-center gap-2 px-6 py-3.5 border border-[#C6A467]/60 text-[#FAF7F2] text-xs font-medium tracking-[0.16em] uppercase hover:border-[#C6A467] hover:text-[#C6A467] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{heroBanner?.ctaSecondaryLabel || 'Explore Collections'}</span>
              </button>
            </div>
            <p className="mt-8 text-[11px] text-[#9E9587] tracking-wide">
              Demo Storefront · Illustrative INR Pricing · BIS HUID & IGI Sample Specs
            </p>
          </div>

          <div className="lg:col-span-7 relative min-h-[320px] lg:min-h-full">
            <img
              src={heroImg}
              alt="AURELIA LUXE Champagne Gold and Diamond Collar Necklace"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover lg:absolute lg:inset-0"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0B0B0D] via-[#0B0B0D]/30 to-transparent lg:block hidden" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0D]/80 via-transparent to-transparent lg:hidden" />
          </div>
        </div>
      </section>

      {/* 2. Featured Collections & Dedicated 9 Categories */}
      <section id="collections-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs tracking-[0.2em] uppercase text-[#8C6A2E] mb-2">Curated Departments</p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#141417]">
              Featured Collections
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('catalog', 'All')}
            className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.14em] uppercase text-[#141417] hover:text-[#8C6A2E] transition-colors cursor-pointer"
          >
            <span>View Full Archive (24 Pieces)</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* 5 Editorial Photo Collection Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-5 mb-10">
          {COLLECTION_TILES.map((tile) => (
            <button
              key={tile.category}
              type="button"
              onClick={() => onNavigate('catalog', tile.category)}
              className="group relative aspect-[4/3] lg:aspect-[3/4] overflow-hidden bg-[#141417] text-left cursor-pointer"
            >
              <img
                src={tile.imageUrl}
                alt={tile.category}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0D]/90 via-[#0B0B0D]/25 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-5 text-[#FAF7F2]">
                <p className="font-display text-xl font-semibold leading-tight">{tile.category}</p>
                <p className="text-[11px] text-[#D4CCC0] mt-1">{tile.tagline}</p>
              </div>
            </button>
          ))}
        </div>

        {/* All 9 Dedicated Shopping Category Links */}
        <div className="border-y border-[#E4DDD0] py-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
          {QUICK_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => onNavigate('catalog', cat)}
              className="text-xs tracking-[0.12em] uppercase text-[#4B453C] hover:text-[#8C6A2E] transition-colors py-1.5 whitespace-nowrap cursor-pointer"
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* 3. Best-Selling Jewellery, New Arrivals & Featured Creations */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs tracking-[0.2em] uppercase text-[#8C6A2E] mb-2">Signature Creations</p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#141417]">
              {showcaseTab === 'bestsellers'
                ? 'Best-Selling Jewellery'
                : showcaseTab === 'new'
                  ? 'New Atelier Arrivals'
                  : 'Curator’s Featured Selection'}
            </h2>
          </div>

          <div className="inline-flex items-center border border-[#E4DDD0] bg-[#F2EDE4] p-1 self-start">
            <button
              type="button"
              onClick={() => setShowcaseTab('bestsellers')}
              className={`px-4 py-2 text-xs font-medium tracking-wider uppercase transition-colors whitespace-nowrap cursor-pointer ${
                showcaseTab === 'bestsellers'
                  ? 'bg-[#0B0B0D] text-[#FAF7F2]'
                  : 'text-[#4B453C] hover:text-[#0B0B0D]'
              }`}
            >
              Best Sellers
            </button>
            <button
              type="button"
              onClick={() => setShowcaseTab('new')}
              className={`px-4 py-2 text-xs font-medium tracking-wider uppercase transition-colors whitespace-nowrap cursor-pointer ${
                showcaseTab === 'new'
                  ? 'bg-[#0B0B0D] text-[#FAF7F2]'
                  : 'text-[#4B453C] hover:text-[#0B0B0D]'
              }`}
            >
              New Arrivals
            </button>
            <button
              type="button"
              onClick={() => setShowcaseTab('featured')}
              className={`px-4 py-2 text-xs font-medium tracking-wider uppercase transition-colors whitespace-nowrap cursor-pointer ${
                showcaseTab === 'featured'
                  ? 'bg-[#0B0B0D] text-[#FAF7F2]'
                  : 'text-[#4B453C] hover:text-[#0B0B0D]'
              }`}
            >
              Featured
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {displayedShowcase.map((product) => (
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
      </section>

      {/* 4. Exclusive Offers & Bridal Editorial Spotlight */}
      <section className="bg-[#0B0B0D] text-[#FAF7F2] py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 relative aspect-[4/3] lg:aspect-auto overflow-hidden">
              <img
                src={editorialBanner?.imageUrl || '/src/assets/images/product_bridal_choker_1796298944624.jpg'}
                alt="Bridal Choker Spotlight"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
                loading="lazy"
              />
            </div>
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <p className="text-xs tracking-[0.22em] uppercase text-[#C6A467]">
                {editorialBanner?.kicker || 'Private Bridal Appointments'}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-normal text-balance">
                {editorialBanner?.headline || 'Bespoke Bridal Suites Crafted to Order'}
              </h2>
              <p className="text-sm text-[#D4CCC0] leading-relaxed max-w-xl">
                {editorialBanner?.subheadline ||
                  'Reserve a private consultation for custom polki chokers, matched diamond parures, and heirloom sizing.'}
              </p>
              <div className="flex flex-wrap gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('catalog', 'Bridal Jewellery')}
                  className="px-6 py-3 bg-[#C6A467] text-[#0B0B0D] text-xs font-semibold tracking-[0.16em] uppercase hover:bg-[#D9BC84] transition-colors cursor-pointer"
                >
                  {editorialBanner?.ctaPrimaryLabel || 'Explore Bridal Suite'}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="px-6 py-3 border border-[#3B352C] text-[#FAF7F2] text-xs font-medium tracking-[0.16em] uppercase hover:border-[#C6A467] transition-colors cursor-pointer"
                >
                  {editorialBanner?.ctaSecondaryLabel || 'Book Private Viewing'}
                </button>
              </div>
            </div>
          </div>

          {/* Exclusive Demo Offers / Privilege Codes */}
          <div className="border-t border-[#27241E] pt-12">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs tracking-[0.2em] uppercase text-[#C6A467] mb-1">
                  Exclusive Demo Offers
                </p>
                <h3 className="font-display text-2xl sm:text-3xl font-normal">
                  Atelier Privilege Codes
                </h3>
              </div>
              <span className="text-xs text-[#9E9587]">Apply in your shopping bag during demo checkout</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {coupons.map((cpn) => (
                <div
                  key={cpn.id}
                  className="border border-[#27241E] bg-[#141417] p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="font-mono text-sm font-medium tracking-wider text-[#C6A467]">
                        {cpn.code}
                      </span>
                      <span className="text-[11px] text-[#9E9587] font-mono tabular-nums">
                        Min {formatInr(cpn.minOrderInr)}
                      </span>
                    </div>
                    <p className="text-xs text-[#D4CCC0] leading-relaxed">{cpn.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyCoupon(cpn.code)}
                    className="inline-flex items-center justify-center gap-2 py-2 px-3 border border-[#3B352C] text-xs tracking-wider uppercase text-[#FAF7F2] hover:border-[#C6A467] hover:text-[#C6A467] transition-colors cursor-pointer"
                  >
                    {copiedCode === cpn.code ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#C6A467]" />
                        <span>Copied Code</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Code</span>
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 5. Clearly Labelled Demo Customer Testimonials */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs tracking-[0.2em] uppercase text-[#8C6A2E] mb-2">
              Illustrative Client Profiles (Demo Only)
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#141417]">
              Client Reflections — Sample Data
            </h2>
          </div>
          <span className="text-xs text-[#6E6559] inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#8C6A2E]" />
            Clearly marked demo testimonials for showcase purposes
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {testimonials.map((t) => (
            <blockquote
              key={t.id}
              className="bg-white border border-[#E4DDD0] p-6 flex flex-col justify-between gap-6"
            >
              <div className="space-y-3">
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#8C6A2E] font-medium">
                  Demo Review · {t.piecePurchased}
                </p>
                <p className="text-sm text-[#2D2924] leading-relaxed italic">“{t.quote}”</p>
              </div>
              <footer className="pt-4 border-t border-[#F0EAE0] text-xs text-[#6E6559] flex items-center justify-between">
                <span className="font-semibold text-[#141417]">{t.name}</span>
                <span>{t.city}</span>
              </footer>
            </blockquote>
          ))}
        </div>
      </section>

      {/* 6. Newsletter Subscription */}
      <section className="bg-[#F2EDE4] border-y border-[#E4DDD0] py-14 sm:py-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center space-y-4">
          <p className="text-xs tracking-[0.2em] uppercase text-[#8C6A2E]">The Private Dispatch</p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#141417]">
            Receive Private Preview Invitations
          </h2>
          <p className="text-sm text-[#4B453C] max-w-lg mx-auto">
            Early access to numbered high-jewellery editions, seasonal gold releases, and trunk show appointments.
          </p>

          <form
            onSubmit={handleNewsletterSubmit}
            className="mt-6 flex flex-col sm:flex-row gap-3 max-w-md mx-auto"
          >
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="Enter your email address"
              aria-label="Email address for newsletter"
              className="flex-1 px-4 py-3 bg-white border border-[#D8CFC0] text-sm text-[#141417] focus:outline-none focus:border-[#0B0B0D]"
            />
            <button
              type="submit"
              disabled={submittingNews}
              className="px-6 py-3 bg-[#0B0B0D] text-[#FAF7F2] text-xs font-semibold tracking-[0.16em] uppercase hover:bg-[#8C6A2E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {submittingNews ? 'Subscribing...' : 'Subscribe'}
            </button>
          </form>

          {newsletterMsg && <p className="text-xs text-[#2E5E3E] font-medium pt-2">{newsletterMsg}</p>}
          {newsletterErr && <p className="text-xs text-[#9E2A2B] font-medium pt-2">{newsletterErr}</p>}
        </div>
      </section>
    </div>
  );
}
