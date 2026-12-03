import { useState } from 'react';
import { Heart, Menu, Search, ShoppingBag, ShieldCheck, User, X } from 'lucide-react';
import type { Banner, UserProfile } from '../types';

export type ActiveRoute =
  | 'home'
  | 'catalog'
  | 'product'
  | 'checkout'
  | 'account'
  | 'admin'
  | 'about'
  | 'contact'
  | 'faq'
  | 'shipping'
  | 'returns'
  | 'privacy'
  | 'terms';

interface NavbarProps {
  currentRoute: ActiveRoute;
  onNavigate: (route: ActiveRoute, category?: string) => void;
  cartCount: number;
  wishlistCount: number;
  onOpenCart: () => void;
  onOpenSearch: () => void;
  user: UserProfile | null;
  promoBanner?: Banner;
}

export function Navbar({
  currentRoute,
  onNavigate,
  cartCount,
  wishlistCount,
  onOpenCart,
  onOpenSearch,
  user,
  promoBanner,
}: NavbarProps) {
  const [promoDismissed, setPromoDismissed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks: Array<{ label: string; route: ActiveRoute; category?: string }> = [
    { label: 'Collections', route: 'catalog', category: 'All' },
    { label: 'Gold & Diamond', route: 'catalog', category: 'Gold Jewellery' },
    { label: 'Bridal', route: 'catalog', category: 'Bridal Jewellery' },
    { label: 'About', route: 'about' },
    { label: 'Contact', route: 'contact' },
  ];

  const handleLinkClick = (route: ActiveRoute, category?: string) => {
    setMobileOpen(false);
    onNavigate(route, category);
  };

  return (
    <div className="sticky top-0 z-40">
      {promoBanner && promoBanner.active && !promoDismissed && (
        <div className="bg-[#0B0B0D] text-[#FAF7F2] text-xs py-2 px-4 border-b border-[#27241E] flex items-center justify-between gap-4">
          <div className="w-4 hidden sm:block" />
          <p className="text-center truncate tracking-wide">
            <span className="text-[#C6A467] font-medium">{promoBanner.kicker}</span>
            <span className="mx-2 opacity-40">·</span>
            <span>{promoBanner.headline}</span>
          </p>
          <button
            type="button"
            onClick={() => setPromoDismissed(true)}
            aria-label="Dismiss announcement"
            className="text-[#9E9587] hover:text-white transition-colors shrink-0 p-0.5 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <header className="bg-[#FAF7F2]/95 backdrop-blur-md border-b border-[#E4DDD0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="lg:hidden p-2 -ml-2 text-[#141417] hover:text-[#8C6A2E] cursor-pointer"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick('home')}
              className="font-display text-2xl sm:text-[26px] font-semibold tracking-[0.14em] text-[#0B0B0D] whitespace-nowrap shrink-0 cursor-pointer"
            >
              AURELIA LUXE
            </button>
          </div>

          {/* Zone 2: Primary Navigation Links */}
          <nav className="hidden lg:flex items-center gap-7" aria-label="Primary navigation">
            {navLinks.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleLinkClick(item.route, item.category)}
                className={`text-sm tracking-wide transition-colors whitespace-nowrap shrink-0 pb-0.5 border-b cursor-pointer ${
                  currentRoute === item.route && !item.category
                    ? 'text-[#0B0B0D] border-[#C6A467] font-medium'
                    : 'text-[#4B453C] border-transparent hover:text-[#0B0B0D] hover:border-[#C6A467]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Interactive Actions */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="Search jewellery"
              className="p-2 text-[#4B453C] hover:text-[#0B0B0D] transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick('account')}
              aria-label="Wishlist and Account"
              className="hidden sm:inline-flex items-center gap-1 p-2 text-[#4B453C] hover:text-[#0B0B0D] transition-colors cursor-pointer"
            >
              <Heart className="w-4 h-4" />
              {wishlistCount > 0 && <span className="text-[11px] font-mono tabular-nums">{wishlistCount}</span>}
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick('account')}
              aria-label="Customer Account"
              className="p-2 text-[#4B453C] hover:text-[#0B0B0D] transition-colors cursor-pointer"
              title={user ? user.name : 'Sign In / Account'}
            >
              <User className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick('admin')}
              aria-label="Admin Portal"
              title="Atelier Admin Console"
              className={`hidden md:inline-flex p-2 transition-colors cursor-pointer ${
                currentRoute === 'admin' ? 'text-[#8C6A2E]' : 'text-[#4B453C] hover:text-[#0B0B0D]'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onOpenCart}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#0B0B0D] text-[#FAF7F2] text-xs font-medium tracking-wider uppercase hover:bg-[#23201B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-[#C6A467]" />
              <span>Bag</span>
              <span className="font-mono tabular-nums text-[#C6A467]">({cartCount})</span>
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden bg-[#FAF7F2] border-t border-[#E4DDD0] px-4 py-5 space-y-3">
            {navLinks.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleLinkClick(item.route, item.category)}
                className="block w-full text-left py-2.5 text-sm font-medium text-[#141417] border-b border-[#E4DDD0]/60 cursor-pointer"
              >
                {item.label}
              </button>
            ))}
            <div className="pt-2 flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => handleLinkClick('account')}
                className="text-sm text-[#4B453C] hover:text-[#0B0B0D] py-2 cursor-pointer"
              >
                {user ? `Account (${user.name.split(' ')[0]})` : 'Sign In / Account'}
              </button>
              <button
                type="button"
                onClick={() => handleLinkClick('admin')}
                className="text-sm text-[#8C6A2E] font-medium py-2 cursor-pointer"
              >
                Admin Console
              </button>
            </div>
          </div>
        )}
      </header>
    </div>
  );
}
