import type { ActiveRoute } from './Navbar';

interface FooterProps {
  onNavigate: (route: ActiveRoute, category?: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="bg-[#0B0B0D] text-[#FAF7F2] border-t border-[#27241E]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-[#27241E]">
          <div className="space-y-4">
            <p className="font-display text-2xl font-semibold tracking-[0.16em] text-[#FAF7F2]">
              AURELIA LUXE
            </p>
            <p className="text-xs text-[#9E9587] leading-relaxed max-w-xs">
              Bespoke fine jewellery atelier crafting 22K gold, certified diamonds, and 925 sterling silver heirlooms.
            </p>
            <p className="text-[11px] text-[#C6A467] tracking-wide">
              Demo E-Commerce Showcase · Illustrative INR Data
            </p>
          </div>

          <div className="space-y-3">
            <p className="text-xs tracking-[0.16em] uppercase text-[#C6A467]">Collections</p>
            <ul className="space-y-2 text-xs text-[#D4CCC0]">
              {[
                'Gold Jewellery',
                'Diamond Jewellery',
                'Silver Jewellery',
                'Bridal Jewellery',
                'Rings',
                'Necklaces',
                'Earrings',
                'Bracelets',
                "Men's Jewellery",
              ].map((cat) => (
                <li key={cat}>
                  <button
                    type="button"
                    onClick={() => onNavigate('catalog', cat)}
                    className="hover:text-[#C6A467] transition-colors cursor-pointer"
                  >
                    {cat}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <p className="text-xs tracking-[0.16em] uppercase text-[#C6A467]">Maison & Client Care</p>
            <ul className="space-y-2 text-xs text-[#D4CCC0]">
              <li>
                <button type="button" onClick={() => onNavigate('about')} className="hover:text-[#C6A467] cursor-pointer">
                  About Us
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('contact')} className="hover:text-[#C6A467] cursor-pointer">
                  Contact Concierge
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('faq')} className="hover:text-[#C6A467] cursor-pointer">
                  Frequently Asked Questions
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('account')} className="hover:text-[#C6A467] cursor-pointer">
                  Client Account & Orders
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('admin')} className="hover:text-[#C6A467] cursor-pointer">
                  Atelier Admin Console
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <p className="text-xs tracking-[0.16em] uppercase text-[#C6A467]">Policies</p>
            <ul className="space-y-2 text-xs text-[#D4CCC0]">
              <li>
                <button type="button" onClick={() => onNavigate('shipping')} className="hover:text-[#C6A467] cursor-pointer">
                  Shipping Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('returns')} className="hover:text-[#C6A467] cursor-pointer">
                  Return & Refund Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('privacy')} className="hover:text-[#C6A467] cursor-pointer">
                  Privacy Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('terms')} className="hover:text-[#C6A467] cursor-pointer">
                  Terms & Conditions
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-[#9E9587]">
          <p>© {new Date().getFullYear()} AURELIA LUXE. Demo Fine Jewellery Storefront.</p>
          <p>Demo products, sample ratings, and simulated checkout — no real transactions processed.</p>
        </div>
      </div>
    </footer>
  );
}
