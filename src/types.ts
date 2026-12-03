export type CategoryName =
  | 'Gold Jewellery'
  | 'Diamond Jewellery'
  | 'Silver Jewellery'
  | 'Bridal Jewellery'
  | 'Rings'
  | 'Necklaces'
  | 'Earrings'
  | 'Bracelets'
  | "Men's Jewellery";

export type PlateSilhouette =
  | 'solitaire-ring'
  | 'eternity-band'
  | 'signet-ring'
  | 'collar-necklace'
  | 'pendant-necklace'
  | 'bridal-choker'
  | 'drop-earrings'
  | 'stud-earrings'
  | 'hoop-earrings'
  | 'bangle-cuff'
  | 'tennis-bracelet'
  | 'chain-bracelet'
  | 'cufflinks';

export interface Product {
  id: string;
  sku: string;
  name: string;
  subtitle: string;
  description: string;
  category: CategoryName;
  tags: string[];
  metal: string;
  purity: string;
  weightGrams: number;
  diamondCarats?: string;
  priceInr: number;
  originalPriceInr: number;
  rating: number;
  reviewCount: number;
  sizes: string[];
  variants: string[];
  stock: number;
  isBestseller: boolean;
  isNewArrival: boolean;
  isFeatured: boolean;
  imageUrl: string;
  plateSilhouette: PlateSilhouette;
  accentTone: 'champagne' | 'platinum' | 'rose' | 'obsidian';
  hallmarkCode: string;
  craftHours: number;
}

export interface Banner {
  id: string;
  placement: 'hero' | 'editorial' | 'promo';
  kicker: string;
  headline: string;
  subheadline: string;
  ctaPrimaryLabel: string;
  ctaPrimaryTarget: string;
  ctaSecondaryLabel?: string;
  ctaSecondaryTarget?: string;
  imageUrl: string;
  active: boolean;
}

export interface Coupon {
  id: string;
  code: string;
  description: string;
  discountType: 'percent' | 'flat';
  discountValue: number;
  minOrderInr: number;
  maxDiscountInr: number;
  active: boolean;
  usageCount: number;
}

export interface CartItem {
  id: string;
  productId: string;
  quantity: number;
  selectedSize: string;
  selectedVariant: string;
  product: Product;
}

export interface Address {
  id: string;
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'customer' | 'admin';
  createdAt: string;
}

export interface OrderItem {
  productId: string;
  sku: string;
  name: string;
  imageUrl: string;
  plateSilhouette: PlateSilhouette;
  selectedSize: string;
  selectedVariant: string;
  quantity: number;
  unitPriceInr: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId?: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: Address;
  items: OrderItem[];
  subtotalInr: number;
  discountInr: number;
  shippingInr: number;
  gstInr: number;
  totalInr: number;
  couponCode?: string | null;
  paymentMethod: string;
  paymentMode: 'demo' | 'stripe' | 'razorpay';
  status: 'Confirmed (Demo)' | 'Crafting' | 'Insured Transit' | 'Delivered' | 'Cancelled';
  isDemo: boolean;
  createdAt: string;
}

export interface DemoTestimonial {
  id: string;
  name: string;
  city: string;
  piecePurchased: string;
  quote: string;
  isDemo: true;
}
