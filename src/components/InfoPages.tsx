import { useState } from 'react';
import { ChevronDown, Mail, MapPin, Phone } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { ActiveRoute } from './Navbar';

interface InfoPageProps {
  route: Extract<ActiveRoute, 'about' | 'contact' | 'faq' | 'shipping' | 'returns' | 'privacy' | 'terms'>;
  onNavigate: (route: ActiveRoute, category?: string) => void;
}

const FAQS = [
  {
    q: 'Are the prices and orders on this site live commercial transactions?',
    a: 'No. This AURELIA LUXE storefront is a showcase demonstration featuring realistic demo jewellery data, illustrative INR pricing, and simulated order confirmations unless live Stripe or Razorpay keys are configured on the server.',
  },
  {
    q: 'What purity standards do AURELIA LUXE pieces represent?',
    a: 'Every gold design is documented with 916 (22K) or 750 (18K) BIS HUID hallmark specifications, platinum creations reflect PT950 standards, silver items specify 925 sterling silver, and diamond creations list VVS-EF IGI sample grades.',
  },
  {
    q: 'How do discount privilege codes work in the shopping bag?',
    a: 'You can enter demo privilege codes such as AURELIA10, BRIDAL25K, or FIRSTLUXE inside the Shopping Bag drawer or Checkout summary. The server validates minimum order thresholds and calculates savings automatically.',
  },
  {
    q: 'How is insured delivery handled for fine jewellery?',
    a: 'In production operations, fine jewellery travels in tamper-evident sealed vaults via armoured courier with OTP verification upon handoff. Orders above ₹50,000 qualify for complimentary insured transit.',
  },
];

export function InfoPage({ route, onNavigate }: InfoPageProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('Private Bridal Consultation');
  const [message, setMessage] = useState('');
  const [submittedMsg, setSubmittedMsg] = useState<string | null>(null);
  const [submitErr, setSubmitErr] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittedMsg(null);
    setSubmitErr(null);
    try {
      const res = await apiFetch<{ ok: boolean; message: string }>('/api/contact', {
        method: 'POST',
        body: JSON.stringify({ name, email, phone, subject, message }),
      });
      setSubmittedMsg(res.message);
      setName('');
      setEmail('');
      setPhone('');
      setMessage('');
    } catch (err) {
      setSubmitErr(err instanceof Error ? err.message : 'Unable to send inquiry.');
    }
  };

  if (route === 'about') {
    return (
      <article className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-14">
        <header className="space-y-4 border-b border-[#E4DDD0] pb-10">
          <p className="text-xs tracking-[0.22em] uppercase text-[#8C6A2E]">The House of Aurelia</p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#141417] text-balance">
            Architectural Heritage Crafted for Generations
          </h1>
          <p className="text-base text-[#4B453C] max-w-2xl leading-relaxed">
            AURELIA LUXE unites traditional Indian goldsmithing mastery with minimalist Parisian proportions—sculpting 22K gold, certified diamonds, and 925 sterling silver into timeless objects of permanence.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
          <div className="aspect-[4/3] overflow-hidden border border-[#E4DDD0]">
            <img
              src="/src/assets/images/collection_gold_heritage_1796298943583.jpg"
              alt="AURELIA LUXE Atelier Gold Craftsmanship"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="space-y-4 text-sm text-[#2D2924] leading-relaxed">
            <h2 className="font-display text-3xl font-semibold text-[#141417]">Three Pillars of Provenance</h2>
            <p>
              Every creation begins as a hand-drawn proportion study before master karigars forge solid precious metal blanks and set calibrated stones under 40x loupe inspection.
            </p>
            <p>
              Our atelier upholds strict transparency across metal purity, gross gram weight, and ethical diamond sourcing—pairing heirloom artistry with effortless daily wearability.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('catalog', 'All')}
              className="px-6 py-3 bg-[#0B0B0D] text-[#FAF7F2] text-xs font-semibold tracking-[0.16em] uppercase hover:bg-[#8C6A2E] transition-colors cursor-pointer"
            >
              Explore the Archive
            </button>
          </div>
        </div>
      </article>
    );
  }

  if (route === 'contact') {
    return (
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <div className="mb-12">
          <p className="text-xs tracking-[0.2em] uppercase text-[#8C6A2E] mb-2">Private Client Concierge</p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#141417]">Contact Our Atelier</h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 bg-[#0B0B0D] text-[#FAF7F2] p-8 space-y-6">
            <h2 className="font-display text-2xl font-normal">Flagship Salon (Demo Details)</h2>
            <div className="space-y-4 text-sm text-[#D4CCC0]">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#C6A467] mt-1 shrink-0" />
                <span>Kala Ghoda Heritage District, Fort, Mumbai 400001</span>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-[#C6A467] mt-1 shrink-0" />
                <span>+91 22 4000 8800 (Mon–Sat, 11 AM – 7 PM IST)</span>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-[#C6A467] mt-1 shrink-0" />
                <span>concierge@aurelialuxe.example</span>
              </div>
            </div>
          </div>

          <form onSubmit={handleContactSubmit} className="lg:col-span-7 bg-white border border-[#E4DDD0] p-8 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-[#4B453C] mb-1.5">Full Name *</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D8CFC0] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-[#4B453C] mb-1.5">Email *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D8CFC0] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-[#4B453C] mb-1.5">Phone</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D8CFC0] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-[#4B453C] mb-1.5">Inquiry Topic *</label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D8CFC0] text-sm"
                >
                  <option>Private Bridal Consultation</option>
                  <option>Bespoke Ring Sizing</option>
                  <option>Order & Vault Transit Support</option>
                  <option>Press & Atelier Partnerships</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-[#4B453C] mb-1.5">Message *</label>
                <textarea
                  rows={4}
                  required
                  minLength={10}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D8CFC0] text-sm"
                />
              </div>
            </div>
            {submitErr && <p className="text-xs text-[#9E2A2B]">{submitErr}</p>}
            {submittedMsg && <p className="text-xs text-[#2E5E3E] font-medium">{submittedMsg}</p>}
            <button
              type="submit"
              className="px-7 py-3 bg-[#0B0B0D] text-[#FAF7F2] text-xs font-semibold tracking-[0.16em] uppercase hover:bg-[#8C6A2E] transition-colors cursor-pointer"
            >
              Send Inquiry
            </button>
          </form>
        </div>
      </section>
    );
  }

  if (route === 'faq') {
    return (
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-8">
        <div>
          <p className="text-xs tracking-[0.2em] uppercase text-[#8C6A2E] mb-2">Client Advisory</p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#141417]">Frequently Asked Questions</h1>
        </div>
        <div className="divide-y divide-[#E4DDD0] border-y border-[#E4DDD0] bg-white">
          {FAQS.map((item, idx) => (
            <div key={idx} className="p-6">
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="w-full flex items-center justify-between gap-4 text-left cursor-pointer"
              >
                <span className="font-display text-xl font-semibold text-[#141417]">{item.q}</span>
                <ChevronDown
                  className={`w-4 h-4 text-[#8C6A2E] transition-transform shrink-0 ${
                    openFaq === idx ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {openFaq === idx && <p className="mt-3 text-sm text-[#4B453C] leading-relaxed">{item.a}</p>}
            </div>
          ))}
        </div>
      </section>
    );
  }

  const POLICY_MAP: Record<'shipping' | 'returns' | 'privacy' | 'terms', { title: string; subtitle: string; sections: Array<{ heading: string; body: string }> }> = {
    shipping: {
      title: 'Insured Vault Shipping Policy',
      subtitle: 'Demo Logistics & Armoured Transit Standards',
      sections: [
        {
          heading: 'Complimentary Insured Dispatch',
          body: 'Orders above ₹50,000 qualify for complimentary insured vault courier across major Indian metropolitan centers. Orders below ₹50,000 carry a flat ₹1,200 insured transit fee.',
        },
        {
          heading: 'Tamper-Evident Packaging & OTP Verification',
          body: 'Every jewellery box travels inside a numbered security seal pouch. Recipients must present government-issued identification and a one-time handoff code upon courier arrival.',
        },
        {
          heading: 'Dispatch Timelines (Illustrative)',
          body: 'In-stock signature creations dispatch within 48 business hours. Bespoke bridal suites and custom ring sizes require 14–21 atelier crafting days.',
        },
      ],
    },
    returns: {
      title: 'Return, Exchange & Buyback Policy',
      subtitle: '15-Day Inspection Window',
      sections: [
        {
          heading: '15-Day Unworn Return Privilege',
          body: 'Unworn, un-engraved pieces returned with original BIS HUID tags, IGI certificates, and intact atelier packaging are eligible for a full refund or exchange within 15 days of delivery.',
        },
        {
          heading: 'Complimentary First Resize',
          body: 'Rings and bangles may be resized once at no charge within 30 days of receipt, subject to structural prong tolerances.',
        },
        {
          heading: 'Demo Order Disclaimer',
          body: 'Orders created in this preview environment are demonstration records; no real funds are collected or refunded.',
        },
      ],
    },
    privacy: {
      title: 'Privacy & Data Stewardship Policy',
      subtitle: 'Client Confidentiality Commitments',
      sections: [
        {
          heading: 'Information We Store',
          body: 'When you create a client account, save addresses, or place a demo order, your name, email, phone, and salted scrypt password hash are stored securely on the application server.',
        },
        {
          heading: 'Credential & Session Security',
          body: 'Passwords are never stored in plaintext. Authentication sessions use server-signed Bearer tokens kept in application memory rather than unencrypted browser storage.',
        },
        {
          heading: 'No Unauthorized Sharing',
          body: 'Client contact details and inquiry logs are never sold or shared with third-party marketing brokers.',
        },
      ],
    },
    terms: {
      title: 'Terms & Conditions',
      subtitle: 'Storefront Demonstration Guidelines',
      sections: [
        {
          heading: 'Demo Storefront Nature',
          body: 'AURELIA LUXE is presented as a luxury jewellery e-commerce demonstration. All product listings, INR prices, ratings, and testimonials are realistic sample data.',
        },
        {
          heading: 'Payment Gateway Behavior',
          body: 'Unless live Razorpay or Stripe credentials are configured in the server environment, checkout operates strictly in Demo Order Confirmation mode without processing live payments.',
        },
        {
          heading: 'Intellectual Property',
          body: 'All AURELIA LUXE editorial photography, CAD proportion drawings, and copy remain protected demonstration assets.',
        },
      ],
    },
  };

  const doc = POLICY_MAP[route];

  return (
    <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-10">
      <header className="border-b border-[#E4DDD0] pb-6">
        <p className="text-xs tracking-[0.2em] uppercase text-[#8C6A2E] mb-2">{doc.subtitle}</p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#141417]">{doc.title}</h1>
      </header>
      <div className="space-y-8 bg-white border border-[#E4DDD0] p-8">
        {doc.sections.map((sec) => (
          <section key={sec.heading} className="space-y-2">
            <h2 className="font-display text-2xl font-semibold text-[#141417]">{sec.heading}</h2>
            <p className="text-sm text-[#4B453C] leading-relaxed">{sec.body}</p>
          </section>
        ))}
      </div>
    </article>
  );
}
