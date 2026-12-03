import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { db, initSchema } from './server/db.ts';
import {
  extractBearerUser,
  hashPassword,
  requireAdmin,
  requireAuth,
  signSessionToken,
  timingSafeEqualSecret,
  verifyPassword,
} from './server/auth.ts';
import type { AuthenticatedRequest } from './server/auth.ts';
import { DEMO_TESTIMONIALS, seedDatabase } from './server/seed.ts';
import type { Banner, Coupon, Order, OrderItem, Product } from './src/types.ts';

initSchema();
seedDatabase();

function sanitizeUrl(url: string | undefined | null, fallback = ''): string {
  if (!url || typeof url !== 'string') return fallback;
  const trimmed = url.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/') || trimmed.startsWith('plate://')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
  } catch {
    return fallback;
  }
  return fallback;
}

function mapProductRow(row: Record<string, unknown>): Product {
  return {
    id: String(row.id),
    sku: String(row.sku),
    name: String(row.name),
    subtitle: String(row.subtitle),
    description: String(row.description),
    category: String(row.category) as Product['category'],
    tags: JSON.parse(String(row.tags_json || '[]')) as string[],
    metal: String(row.metal),
    purity: String(row.purity),
    weightGrams: Number(row.weight_grams),
    diamondCarats: String(row.diamond_carats || ''),
    priceInr: Number(row.price_inr),
    originalPriceInr: Number(row.original_price_inr),
    rating: Number(row.rating),
    reviewCount: Number(row.review_count),
    sizes: JSON.parse(String(row.sizes_json || '[]')) as string[],
    variants: JSON.parse(String(row.variants_json || '[]')) as string[],
    stock: Number(row.stock),
    isBestseller: Boolean(row.is_bestseller),
    isNewArrival: Boolean(row.is_new_arrival),
    isFeatured: Boolean(row.is_featured),
    imageUrl: String(row.image_url),
    plateSilhouette: String(row.plate_silhouette) as Product['plateSilhouette'],
    accentTone: String(row.accent_tone) as Product['accentTone'],
    hallmarkCode: String(row.hallmark_code),
    craftHours: Number(row.craft_hours),
  };
}

function mapBannerRow(row: Record<string, unknown>): Banner {
  return {
    id: String(row.id),
    placement: String(row.placement) as Banner['placement'],
    kicker: String(row.kicker),
    headline: String(row.headline),
    subheadline: String(row.subheadline),
    ctaPrimaryLabel: String(row.cta_primary_label),
    ctaPrimaryTarget: String(row.cta_primary_target),
    ctaSecondaryLabel: String(row.cta_secondary_label || ''),
    ctaSecondaryTarget: String(row.cta_secondary_target || ''),
    imageUrl: String(row.image_url),
    active: Boolean(row.active),
  };
}

function mapCouponRow(row: Record<string, unknown>): Coupon {
  return {
    id: String(row.id),
    code: String(row.code),
    description: String(row.description),
    discountType: String(row.discount_type) as Coupon['discountType'],
    discountValue: Number(row.discount_value),
    minOrderInr: Number(row.min_order_inr),
    maxDiscountInr: Number(row.max_discount_inr),
    active: Boolean(row.active),
    usageCount: Number(row.usage_count),
  };
}

function mapOrderRow(row: Record<string, unknown>): Order {
  return {
    id: String(row.id),
    orderNumber: String(row.order_number),
    userId: row.user_id ? String(row.user_id) : null,
    customerName: String(row.customer_name),
    customerEmail: String(row.customer_email),
    customerPhone: String(row.customer_phone),
    shippingAddress: JSON.parse(String(row.shipping_address_json)),
    items: JSON.parse(String(row.items_json)),
    subtotalInr: Number(row.subtotal_inr),
    discountInr: Number(row.discount_inr),
    shippingInr: Number(row.shipping_inr),
    gstInr: Number(row.gst_inr),
    totalInr: Number(row.total_inr),
    couponCode: row.coupon_code ? String(row.coupon_code) : null,
    paymentMethod: String(row.payment_method),
    paymentMode: String(row.payment_mode) as Order['paymentMode'],
    status: String(row.status) as Order['status'],
    isDemo: Boolean(row.is_demo),
    createdAt: String(row.created_at),
  };
}

function getCartOwnerKey(req: AuthenticatedRequest): string {
  if (req.user) {
    return `user:${req.user.userId}`;
  }
  const sessionHeader = req.headers['x-cart-session'];
  if (typeof sessionHeader === 'string' && /^[a-zA-Z0-9_-]{8,64}$/.test(sessionHeader)) {
    return `guest:${sessionHeader}`;
  }
  return 'guest:default';
}

function getPaymentGatewayStatus() {
  const stripeConfigured = Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_SECRET_KEY.trim().length > 8);
  const razorpayConfigured = Boolean(
    process.env.RAZORPAY_KEY_ID &&
      process.env.RAZORPAY_KEY_ID.trim().length > 4 &&
      process.env.RAZORPAY_KEY_SECRET &&
      process.env.RAZORPAY_KEY_SECRET.trim().length > 4,
  );
  return {
    stripeConfigured,
    razorpayConfigured,
    razorpayKeyId: razorpayConfigured ? process.env.RAZORPAY_KEY_ID!.trim() : null,
  };
}

function computeDiscount(subtotalInr: number, coupon: Coupon): number {
  if (!coupon.active || subtotalInr < coupon.minOrderInr) return 0;
  let discount =
    coupon.discountType === 'percent'
      ? Math.round((subtotalInr * coupon.discountValue) / 100)
      : coupon.discountValue;
  if (coupon.maxDiscountInr > 0) {
    discount = Math.min(discount, coupon.maxDiscountInr);
  }
  return Math.min(discount, subtotalInr);
}

export function createApiApp() {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '1mb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(extractBearerUser);

  // Health & Gateway Config Status
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, gateways: getPaymentGatewayStatus() });
  });

  // Storefront Bootstrap Data
  app.get('/api/storefront', (_req, res) => {
    const productRows = db.prepare('SELECT * FROM products ORDER BY is_featured DESC, is_bestseller DESC, name ASC').all() as Record<string, unknown>[];
    const bannerRows = db.prepare('SELECT * FROM banners WHERE active = 1').all() as Record<string, unknown>[];
    const couponRows = db.prepare('SELECT * FROM coupons WHERE active = 1').all() as Record<string, unknown>[];
    const products = productRows.map(mapProductRow);

    res.json({
      banners: bannerRows.map(mapBannerRow),
      featured: products.filter((p) => p.isFeatured),
      bestsellers: products.filter((p) => p.isBestseller),
      newArrivals: products.filter((p) => p.isNewArrival),
      products,
      activeCoupons: couponRows.map(mapCouponRow),
      testimonials: DEMO_TESTIMONIALS,
      gateways: getPaymentGatewayStatus(),
    });
  });

  // Product Catalog Search & Filtering
  app.get('/api/products', (req, res) => {
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const metal = typeof req.query.metal === 'string' ? req.query.metal.trim() : '';
    const minPrice = Number(req.query.minPrice || 0);
    const maxPrice = Number(req.query.maxPrice || 0);
    const inStockOnly = req.query.inStock === 'true';
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'featured';

    const rows = db.prepare('SELECT * FROM products').all() as Record<string, unknown>[];
    let items = rows.map(mapProductRow);

    if (category && category !== 'All') {
      items = items.filter((p) => p.category === category || p.tags.includes(category));
    }
    if (metal && metal !== 'All') {
      items = items.filter((p) => p.metal === metal);
    }
    if (minPrice > 0) {
      items = items.filter((p) => p.priceInr >= minPrice);
    }
    if (maxPrice > 0) {
      items = items.filter((p) => p.priceInr <= maxPrice);
    }
    if (inStockOnly) {
      items = items.filter((p) => p.stock > 0);
    }
    if (search) {
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(search) ||
          p.subtitle.toLowerCase().includes(search) ||
          p.category.toLowerCase().includes(search) ||
          p.metal.toLowerCase().includes(search) ||
          p.sku.toLowerCase().includes(search),
      );
    }

    switch (sort) {
      case 'price-asc':
        items.sort((a, b) => a.priceInr - b.priceInr);
        break;
      case 'price-desc':
        items.sort((a, b) => b.priceInr - a.priceInr);
        break;
      case 'rating':
        items.sort((a, b) => b.rating - a.rating);
        break;
      case 'newest':
        items.sort((a, b) => Number(b.isNewArrival) - Number(a.isNewArrival));
        break;
      default:
        items.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || Number(b.isBestseller) - Number(a.isBestseller));
    }

    res.json({ products: items });
  });

  app.get('/api/products/:id', (req, res) => {
    const row = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id) as Record<string, unknown> | undefined;
    if (!row) {
      res.status(404).json({ error: 'Piece not found in our atelier archive.' });
      return;
    }
    const product = mapProductRow(row);
    const allRows = db.prepare('SELECT * FROM products WHERE id != ?').all(product.id) as Record<string, unknown>[];
    const related = allRows
      .map(mapProductRow)
      .filter((p) => p.category === product.category || p.tags.some((t) => product.tags.includes(t)))
      .slice(0, 4);
    res.json({ product, related });
  });

  // Coupon Validation
  app.post('/api/coupons/validate', (req, res) => {
    const code = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : '';
    const subtotalInr = Number(req.body?.subtotalInr || 0);
    if (!code) {
      res.status(400).json({ error: 'Please enter a privilege code.' });
      return;
    }
    const row = db.prepare('SELECT * FROM coupons WHERE UPPER(code) = ?').get(code) as Record<string, unknown> | undefined;
    if (!row) {
      res.status(404).json({ error: 'Privilege code not recognized.' });
      return;
    }
    const coupon = mapCouponRow(row);
    if (!coupon.active) {
      res.status(400).json({ error: 'This privilege code is currently inactive.' });
      return;
    }
    if (subtotalInr < coupon.minOrderInr) {
      res.status(400).json({
        error: `Requires a minimum order of ₹${coupon.minOrderInr.toLocaleString('en-IN')}.`,
      });
      return;
    }
    const discountInr = computeDiscount(subtotalInr, coupon);
    res.json({ coupon, discountInr });
  });

  // Persistent Shopping Cart (SQLite-backed per user or guest cart session ID)
  app.get('/api/cart', (req: AuthenticatedRequest, res) => {
    const ownerKey = getCartOwnerKey(req);
    const rows = db
      .prepare(
        `SELECT c.id as cart_id, c.quantity, c.selected_size, c.selected_variant, p.*
         FROM cart_items c
         JOIN products p ON p.id = c.product_id
         WHERE c.owner_key = ?
         ORDER BY c.updated_at DESC`,
      )
      .all(ownerKey) as Record<string, unknown>[];

    const items = rows.map((row) => ({
      id: String(row.cart_id),
      productId: String(row.id),
      quantity: Number(row.quantity),
      selectedSize: String(row.selected_size),
      selectedVariant: String(row.selected_variant),
      product: mapProductRow(row),
    }));
    res.json({ items });
  });

  app.post('/api/cart', (req: AuthenticatedRequest, res) => {
    const ownerKey = getCartOwnerKey(req);
    const productId = typeof req.body?.productId === 'string' ? req.body.productId.trim() : '';
    const quantity = Math.max(1, Math.min(10, Math.floor(Number(req.body?.quantity || 1))));
    const selectedSize = typeof req.body?.selectedSize === 'string' ? req.body.selectedSize.trim() : '';
    const selectedVariant = typeof req.body?.selectedVariant === 'string' ? req.body.selectedVariant.trim() : '';

    const prodRow = db.prepare('SELECT * FROM products WHERE id = ?').get(productId) as Record<string, unknown> | undefined;
    if (!prodRow) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const product = mapProductRow(prodRow);
    if (product.stock <= 0) {
      res.status(400).json({ error: 'This piece is currently out of stock.' });
      return;
    }

    const size = selectedSize || product.sizes[0] || 'Standard';
    const variant = selectedVariant || product.variants[0] || product.metal;

    const existing = db
      .prepare('SELECT id, quantity FROM cart_items WHERE owner_key = ? AND product_id = ? AND selected_size = ? AND selected_variant = ?')
      .get(ownerKey, productId, size, variant) as { id: string; quantity: number } | undefined;

    const now = new Date().toISOString();
    if (existing) {
      const nextQty = Math.min(product.stock, existing.quantity + quantity);
      db.prepare('UPDATE cart_items SET quantity = ?, updated_at = ? WHERE id = ?').run(nextQty, now, existing.id);
    } else {
      const nextQty = Math.min(product.stock, quantity);
      db.prepare(
        `INSERT INTO cart_items (id, owner_key, product_id, quantity, selected_size, selected_variant, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      ).run(`ci-${crypto.randomUUID()}`, ownerKey, productId, nextQty, size, variant, now);
    }

    const updated = db
      .prepare(
        `SELECT c.id as cart_id, c.quantity, c.selected_size, c.selected_variant, p.*
         FROM cart_items c JOIN products p ON p.id = c.product_id
         WHERE c.owner_key = ? ORDER BY c.updated_at DESC`,
      )
      .all(ownerKey) as Record<string, unknown>[];

    res.json({
      items: updated.map((row) => ({
        id: String(row.cart_id),
        productId: String(row.id),
        quantity: Number(row.quantity),
        selectedSize: String(row.selected_size),
        selectedVariant: String(row.selected_variant),
        product: mapProductRow(row),
      })),
    });
  });

  app.patch('/api/cart/:itemId', (req: AuthenticatedRequest, res) => {
    const ownerKey = getCartOwnerKey(req);
    const quantity = Math.floor(Number(req.body?.quantity || 1));
    const item = db
      .prepare('SELECT c.id, c.product_id, p.stock FROM cart_items c JOIN products p ON p.id = c.product_id WHERE c.id = ? AND c.owner_key = ?')
      .get(req.params.itemId, ownerKey) as { id: string; product_id: string; stock: number } | undefined;

    if (!item) {
      res.status(404).json({ error: 'Cart item not found.' });
      return;
    }

    if (quantity <= 0) {
      db.prepare('DELETE FROM cart_items WHERE id = ? AND owner_key = ?').run(item.id, ownerKey);
    } else {
      const clamped = Math.min(item.stock, Math.max(1, quantity));
      db.prepare('UPDATE cart_items SET quantity = ?, updated_at = ? WHERE id = ? AND owner_key = ?').run(
        clamped,
        new Date().toISOString(),
        item.id,
        ownerKey,
      );
    }

    const updated = db
      .prepare(
        `SELECT c.id as cart_id, c.quantity, c.selected_size, c.selected_variant, p.*
         FROM cart_items c JOIN products p ON p.id = c.product_id
         WHERE c.owner_key = ? ORDER BY c.updated_at DESC`,
      )
      .all(ownerKey) as Record<string, unknown>[];

    res.json({
      items: updated.map((row) => ({
        id: String(row.cart_id),
        productId: String(row.id),
        quantity: Number(row.quantity),
        selectedSize: String(row.selected_size),
        selectedVariant: String(row.selected_variant),
        product: mapProductRow(row),
      })),
    });
  });

  app.delete('/api/cart/:itemId', (req: AuthenticatedRequest, res) => {
    const ownerKey = getCartOwnerKey(req);
    db.prepare('DELETE FROM cart_items WHERE id = ? AND owner_key = ?').run(req.params.itemId, ownerKey);
    const updated = db
      .prepare(
        `SELECT c.id as cart_id, c.quantity, c.selected_size, c.selected_variant, p.*
         FROM cart_items c JOIN products p ON p.id = c.product_id
         WHERE c.owner_key = ? ORDER BY c.updated_at DESC`,
      )
      .all(ownerKey) as Record<string, unknown>[];
    res.json({
      items: updated.map((row) => ({
        id: String(row.cart_id),
        productId: String(row.id),
        quantity: Number(row.quantity),
        selectedSize: String(row.selected_size),
        selectedVariant: String(row.selected_variant),
        product: mapProductRow(row),
      })),
    });
  });

  app.post('/api/cart/merge', requireAuth, (req: AuthenticatedRequest, res) => {
    const guestSession = typeof req.body?.guestSession === 'string' ? req.body.guestSession.trim() : '';
    const userKey = `user:${req.user!.userId}`;
    if (guestSession && /^[a-zA-Z0-9_-]{8,64}$/.test(guestSession)) {
      const guestKey = `guest:${guestSession}`;
      const guestItems = db.prepare('SELECT * FROM cart_items WHERE owner_key = ?').all(guestKey) as Array<{
        id: string;
        product_id: string;
        quantity: number;
        selected_size: string;
        selected_variant: string;
      }>;
      const now = new Date().toISOString();
      for (const gi of guestItems) {
        const existing = db
          .prepare('SELECT id, quantity FROM cart_items WHERE owner_key = ? AND product_id = ? AND selected_size = ? AND selected_variant = ?')
          .get(userKey, gi.product_id, gi.selected_size, gi.selected_variant) as { id: string; quantity: number } | undefined;
        if (existing) {
          db.prepare('UPDATE cart_items SET quantity = ?, updated_at = ? WHERE id = ?').run(
            existing.quantity + gi.quantity,
            now,
            existing.id,
          );
          db.prepare('DELETE FROM cart_items WHERE id = ?').run(gi.id);
        } else {
          db.prepare('UPDATE cart_items SET owner_key = ?, updated_at = ? WHERE id = ?').run(userKey, now, gi.id);
        }
      }
    }
    res.json({ ok: true });
  });

  // Customer Authentication: Sign Up, Login, Forgot Password, Reset Password
  app.post('/api/auth/signup', (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (name.length < 2) {
      res.status(400).json({ error: 'Please enter your full name.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters.' });
      return;
    }

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const userId = `usr-${crypto.randomUUID()}`;
    const createdAt = new Date().toISOString();
    const passHash = hashPassword(password);

    db.prepare(
      `INSERT INTO users (id, name, email, phone, password_hash, role, created_at)
       VALUES (?, ?, ?, ?, ?, 'customer', ?)`,
    ).run(userId, name, email, phone, passHash, createdAt);

    const token = signSessionToken({ userId, email, role: 'customer' });
    res.status(201).json({
      token,
      user: { id: userId, name, email, phone, role: 'customer', createdAt },
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as
      | { id: string; name: string; email: string; phone: string; password_hash: string; role: 'customer' | 'admin'; created_at: string }
      | undefined;

    if (!row || !verifyPassword(password, row.password_hash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signSessionToken({ userId: row.id, email: row.email, role: row.role });
    res.json({
      token,
      user: {
        id: row.id,
        name: row.name,
        email: row.email,
        phone: row.phone,
        role: row.role,
        createdAt: row.created_at,
      },
    });
  });

  app.post('/api/auth/forgot-password', (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!email) {
      res.status(400).json({ error: 'Please enter your registered email address.' });
      return;
    }
    const row = db.prepare('SELECT id, email FROM users WHERE email = ?').get(email) as { id: string; email: string } | undefined;
    if (!row) {
      // Return generic success to avoid account enumeration
      res.json({
        message: 'If an account matches that email, password reset instructions have been prepared.',
        demoResetCode: null,
      });
      return;
    }

    const rawCode = crypto.randomBytes(4).toString('hex').toUpperCase();
    const tokenHash = crypto.createHash('sha256').update(rawCode).digest('hex');
    const expiresAt = Date.now() + 15 * 60 * 1000;
    db.prepare('INSERT INTO password_resets (id, user_id, token_hash, expires_at, used) VALUES (?, ?, ?, ?, 0)').run(
      `rst-${crypto.randomUUID()}`,
      row.id,
      tokenHash,
      expiresAt,
    );

    res.json({
      message: 'Demo reset code generated (valid 15 minutes). No live email is sent in preview mode.',
      demoResetCode: rawCode,
    });
  });

  app.post('/api/auth/reset-password', (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const resetCode = typeof req.body?.resetCode === 'string' ? req.body.resetCode.trim().toUpperCase() : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (!email || !resetCode || newPassword.length < 8) {
      res.status(400).json({ error: 'Email, reset code, and new password (min 8 chars) are required.' });
      return;
    }

    const user = db.prepare('SELECT id FROM users WHERE email = ?').get(email) as { id: string } | undefined;
    if (!user) {
      res.status(400).json({ error: 'Invalid or expired reset code.' });
      return;
    }

    const tokenHash = crypto.createHash('sha256').update(resetCode).digest('hex');
    const resetRow = db
      .prepare('SELECT * FROM password_resets WHERE user_id = ? AND token_hash = ? AND used = 0 ORDER BY expires_at DESC LIMIT 1')
      .get(user.id, tokenHash) as { id: string; expires_at: number } | undefined;

    if (!resetRow || Date.now() > resetRow.expires_at) {
      res.status(400).json({ error: 'Invalid or expired reset code.' });
      return;
    }

    const newHash = hashPassword(newPassword);
    const tx = db.transaction(() => {
      db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(newHash, user.id);
      db.prepare('UPDATE password_resets SET used = 1 WHERE id = ?').run(resetRow.id);
    });
    tx();

    res.json({ ok: true, message: 'Password updated successfully. You may now sign in.' });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    const row = db
      .prepare('SELECT id, name, email, phone, role, created_at FROM users WHERE id = ?')
      .get(req.user!.userId) as
      | { id: string; name: string; email: string; phone: string; role: 'customer' | 'admin'; created_at: string }
      | undefined;
    if (!row) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    res.json({
      user: {
        id: row.id,
        name: row.name,
        email: row.email,
        phone: row.phone,
        role: row.role,
        createdAt: row.created_at,
      },
    });
  });

  // Customer Account Data: Profile, Addresses, Wishlist, Order History
  app.put('/api/account/profile', requireAuth, (req: AuthenticatedRequest, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
    if (name.length < 2) {
      res.status(400).json({ error: 'Name must be at least 2 characters.' });
      return;
    }
    db.prepare('UPDATE users SET name = ?, phone = ? WHERE id = ?').run(name, phone, req.user!.userId);
    const row = db
      .prepare('SELECT id, name, email, phone, role, created_at FROM users WHERE id = ?')
      .get(req.user!.userId) as Record<string, unknown>;
    res.json({
      user: {
        id: String(row.id),
        name: String(row.name),
        email: String(row.email),
        phone: String(row.phone),
        role: String(row.role),
        createdAt: String(row.created_at),
      },
    });
  });

  app.get('/api/account/addresses', requireAuth, (req: AuthenticatedRequest, res) => {
    const rows = db.prepare('SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC').all(req.user!.userId) as Record<string, unknown>[];
    res.json({
      addresses: rows.map((r) => ({
        id: String(r.id),
        fullName: String(r.full_name),
        phone: String(r.phone),
        line1: String(r.line1),
        line2: String(r.line2 || ''),
        city: String(r.city),
        state: String(r.state),
        postalCode: String(r.postal_code),
        country: String(r.country),
        isDefault: Boolean(r.is_default),
      })),
    });
  });

  app.post('/api/account/addresses', requireAuth, (req: AuthenticatedRequest, res) => {
    const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : '';
    const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
    const line1 = typeof req.body?.line1 === 'string' ? req.body.line1.trim() : '';
    const line2 = typeof req.body?.line2 === 'string' ? req.body.line2.trim() : '';
    const city = typeof req.body?.city === 'string' ? req.body.city.trim() : '';
    const state = typeof req.body?.state === 'string' ? req.body.state.trim() : '';
    const postalCode = typeof req.body?.postalCode === 'string' ? req.body.postalCode.trim() : '';
    const isDefault = Boolean(req.body?.isDefault);

    if (!fullName || !phone || !line1 || !city || !state || !postalCode) {
      res.status(400).json({ error: 'All address fields are required.' });
      return;
    }

    const id = `addr-${crypto.randomUUID()}`;
    const tx = db.transaction(() => {
      if (isDefault) {
        db.prepare('UPDATE addresses SET is_default = 0 WHERE user_id = ?').run(req.user!.userId);
      }
      db.prepare(
        `INSERT INTO addresses (id, user_id, full_name, phone, line1, line2, city, state, postal_code, country, is_default)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'India', ?)`,
      ).run(id, req.user!.userId, fullName, phone, line1, line2, city, state, postalCode, isDefault ? 1 : 0);
    });
    tx();

    const rows = db.prepare('SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC').all(req.user!.userId) as Record<string, unknown>[];
    res.status(201).json({
      addresses: rows.map((r) => ({
        id: String(r.id),
        fullName: String(r.full_name),
        phone: String(r.phone),
        line1: String(r.line1),
        line2: String(r.line2 || ''),
        city: String(r.city),
        state: String(r.state),
        postalCode: String(r.postal_code),
        country: String(r.country),
        isDefault: Boolean(r.is_default),
      })),
    });
  });

  app.delete('/api/account/addresses/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    db.prepare('DELETE FROM addresses WHERE id = ? AND user_id = ?').run(req.params.id, req.user!.userId);
    res.json({ ok: true });
  });

  app.get('/api/account/wishlist', requireAuth, (req: AuthenticatedRequest, res) => {
    const rows = db
      .prepare('SELECT p.* FROM wishlists w JOIN products p ON p.id = w.product_id WHERE w.user_id = ? ORDER BY w.created_at DESC')
      .all(req.user!.userId) as Record<string, unknown>[];
    res.json({ products: rows.map(mapProductRow), productIds: rows.map((r) => String(r.id)) });
  });

  app.post('/api/account/wishlist/toggle', requireAuth, (req: AuthenticatedRequest, res) => {
    const productId = typeof req.body?.productId === 'string' ? req.body.productId.trim() : '';
    if (!productId) {
      res.status(400).json({ error: 'Product ID required.' });
      return;
    }
    const exists = db.prepare('SELECT 1 FROM wishlists WHERE user_id = ? AND product_id = ?').get(req.user!.userId, productId);
    if (exists) {
      db.prepare('DELETE FROM wishlists WHERE user_id = ? AND product_id = ?').run(req.user!.userId, productId);
    } else {
      db.prepare('INSERT OR IGNORE INTO wishlists (user_id, product_id, created_at) VALUES (?, ?, ?)').run(
        req.user!.userId,
        productId,
        new Date().toISOString(),
      );
    }
    const rows = db
      .prepare('SELECT p.* FROM wishlists w JOIN products p ON p.id = w.product_id WHERE w.user_id = ? ORDER BY w.created_at DESC')
      .all(req.user!.userId) as Record<string, unknown>[];
    res.json({ products: rows.map(mapProductRow), productIds: rows.map((r) => String(r.id)) });
  });

  app.get('/api/account/orders', requireAuth, (req: AuthenticatedRequest, res) => {
    const rows = db
      .prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC')
      .all(req.user!.userId) as Record<string, unknown>[];
    res.json({ orders: rows.map(mapOrderRow) });
  });

  // Payment Gateway Integration (When Configured) + Order Placement (Demo by default)
  app.post('/api/checkout/create-payment-intent', async (req, res) => {
    const amountInr = Math.max(0, Math.round(Number(req.body?.amountInr || 0)));
    const preferredGateway = typeof req.body?.gateway === 'string' ? req.body.gateway : 'demo';
    const gateways = getPaymentGatewayStatus();

    if (preferredGateway === 'stripe' && gateways.stripeConfigured && amountInr > 0) {
      try {
        const params = new URLSearchParams();
        params.append('amount', String(amountInr * 100));
        params.append('currency', 'inr');
        params.append('automatic_payment_methods[enabled]', 'true');
        const stripeResp = await fetch('https://api.stripe.com/v1/payment_intents', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY!.trim()}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: params.toString(),
        });
        const stripeData = (await stripeResp.json()) as { id?: string; client_secret?: string; error?: { message?: string } };
        if (!stripeResp.ok) {
          res.status(400).json({ error: stripeData.error?.message || 'Stripe gateway initialization failed.' });
          return;
        }
        res.json({ mode: 'stripe', gatewayConfigured: true, paymentIntentId: stripeData.id, clientSecret: stripeData.client_secret });
        return;
      } catch {
        res.status(502).json({ error: 'Unable to reach Stripe gateway.' });
        return;
      }
    }

    if (preferredGateway === 'razorpay' && gateways.razorpayConfigured && amountInr > 0) {
      try {
        const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID!.trim()}:${process.env.RAZORPAY_KEY_SECRET!.trim()}`).toString('base64');
        const rzpResp = await fetch('https://api.razorpay.com/v1/orders', {
          method: 'POST',
          headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            amount: amountInr * 100,
            currency: 'INR',
            receipt: `aur_${Date.now()}`,
          }),
        });
        const rzpData = (await rzpResp.json()) as { id?: string; error?: { description?: string } };
        if (!rzpResp.ok) {
          res.status(400).json({ error: rzpData.error?.description || 'Razorpay initialization failed.' });
          return;
        }
        res.json({ mode: 'razorpay', gatewayConfigured: true, razorpayOrderId: rzpData.id, keyId: gateways.razorpayKeyId });
        return;
      } catch {
        res.status(502).json({ error: 'Unable to reach Razorpay gateway.' });
        return;
      }
    }

    res.json({
      mode: 'demo',
      gatewayConfigured: false,
      note: 'No live payment gateway keys configured. Order will be recorded as a Demo Order Confirmation.',
    });
  });

  app.post('/api/orders', (req: AuthenticatedRequest, res) => {
    const ownerKey = getCartOwnerKey(req);
    const customerName = typeof req.body?.customerName === 'string' ? req.body.customerName.trim() : '';
    const customerEmail = typeof req.body?.customerEmail === 'string' ? req.body.customerEmail.trim().toLowerCase() : '';
    const customerPhone = typeof req.body?.customerPhone === 'string' ? req.body.customerPhone.trim() : '';
    const shippingAddress = req.body?.shippingAddress;
    const couponCode = typeof req.body?.couponCode === 'string' ? req.body.couponCode.trim().toUpperCase() : '';
    const paymentMethod = typeof req.body?.paymentMethod === 'string' ? req.body.paymentMethod.trim() : 'Demo Insured Checkout';
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];

    if (customerName.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail) || customerPhone.length < 8) {
      res.status(400).json({ error: 'Valid customer name, email, and phone number are required.' });
      return;
    }
    if (!shippingAddress || !shippingAddress.line1 || !shippingAddress.city || !shippingAddress.state || !shippingAddress.postalCode) {
      res.status(400).json({ error: 'Complete shipping address is required.' });
      return;
    }
    if (rawItems.length === 0) {
      res.status(400).json({ error: 'Your shopping bag is empty.' });
      return;
    }

    try {
      const createdOrder = db.transaction(() => {
        const verifiedItems: OrderItem[] = [];
        let subtotalInr = 0;

        for (const reqItem of rawItems) {
          const prodId = typeof reqItem?.productId === 'string' ? reqItem.productId : '';
          const qty = Math.max(1, Math.min(10, Math.floor(Number(reqItem?.quantity || 1))));
          const prodRow = db.prepare('SELECT * FROM products WHERE id = ?').get(prodId) as Record<string, unknown> | undefined;
          if (!prodRow) {
            throw new Error(`Product ${prodId} is no longer available.`);
          }
          const product = mapProductRow(prodRow);
          if (product.stock < qty) {
            throw new Error(`Insufficient stock for ${product.name} (${product.stock} remaining).`);
          }

          db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?').run(qty, product.id);

          subtotalInr += product.priceInr * qty;
          verifiedItems.push({
            productId: product.id,
            sku: product.sku,
            name: product.name,
            imageUrl: product.imageUrl,
            plateSilhouette: product.plateSilhouette,
            selectedSize: typeof reqItem?.selectedSize === 'string' && reqItem.selectedSize ? reqItem.selectedSize : product.sizes[0] || 'Standard',
            selectedVariant:
              typeof reqItem?.selectedVariant === 'string' && reqItem.selectedVariant
                ? reqItem.selectedVariant
                : product.variants[0] || product.metal,
            quantity: qty,
            unitPriceInr: product.priceInr,
          });
        }

        let discountInr = 0;
        let appliedCode: string | null = null;
        if (couponCode) {
          const cpnRow = db.prepare('SELECT * FROM coupons WHERE UPPER(code) = ?').get(couponCode) as Record<string, unknown> | undefined;
          if (cpnRow) {
            const coupon = mapCouponRow(cpnRow);
            discountInr = computeDiscount(subtotalInr, coupon);
            if (discountInr > 0) {
              appliedCode = coupon.code;
              db.prepare('UPDATE coupons SET usage_count = usage_count + 1 WHERE id = ?').run(coupon.id);
            }
          }
        }

        const discountedSubtotal = Math.max(0, subtotalInr - discountInr);
        const shippingInr = discountedSubtotal >= 50000 ? 0 : 1200;
        const gstInr = Math.round(discountedSubtotal * 0.03); // 3% Indian Jewellery GST
        const totalInr = discountedSubtotal + shippingInr + gstInr;

        const orderId = `ord-${crypto.randomUUID()}`;
        const orderNumber = `AUR-2026-${Math.floor(1000 + Math.random() * 9000)}`;
        const createdAt = new Date().toISOString();
        const gateways = getPaymentGatewayStatus();
        const paymentMode =
          paymentMethod.toLowerCase().includes('stripe') && gateways.stripeConfigured
            ? 'stripe'
            : paymentMethod.toLowerCase().includes('razorpay') && gateways.razorpayConfigured
              ? 'razorpay'
              : 'demo';

        const status = paymentMode === 'demo' ? 'Confirmed (Demo)' : 'Crafting';
        const isDemo = paymentMode === 'demo' ? 1 : 0;

        db.prepare(
          `INSERT INTO orders (
            id, order_number, user_id, customer_name, customer_email, customer_phone,
            shipping_address_json, items_json, subtotal_inr, discount_inr, shipping_inr,
            gst_inr, total_inr, coupon_code, payment_method, payment_mode, status, is_demo, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        ).run(
          orderId,
          orderNumber,
          req.user ? req.user.userId : null,
          customerName,
          customerEmail,
          customerPhone,
          JSON.stringify(shippingAddress),
          JSON.stringify(verifiedItems),
          subtotalInr,
          discountInr,
          shippingInr,
          gstInr,
          totalInr,
          appliedCode,
          paymentMethod,
          paymentMode,
          status,
          isDemo,
          createdAt,
        );

        db.prepare('DELETE FROM cart_items WHERE owner_key = ?').run(ownerKey);

        const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as Record<string, unknown>;
        return mapOrderRow(row);
      })();

      res.status(201).json({ order: createdOrder });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to place demo order.' });
    }
  });

  // Newsletter & Contact Inquiries
  app.post('/api/newsletter', (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    db.prepare('INSERT OR IGNORE INTO newsletter_subscribers (id, email, created_at) VALUES (?, ?, ?)').run(
      `sub-${crypto.randomUUID()}`,
      email,
      new Date().toISOString(),
    );
    res.json({ ok: true, message: 'Thank you for joining the AURELIA LUXE Private Dispatch.' });
  });

  app.post('/api/contact', (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
    const subject = typeof req.body?.subject === 'string' ? req.body.subject.trim() : '';
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';

    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || subject.length < 2 || message.length < 10) {
      res.status(400).json({ error: 'Please complete all required inquiry fields.' });
      return;
    }

    db.prepare(
      `INSERT INTO contact_inquiries (id, name, email, phone, subject, message, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ).run(`inq-${crypto.randomUUID()}`, name, email, phone, subject, message, new Date().toISOString());

    res.status(201).json({
      ok: true,
      message: 'Your inquiry has been logged with our Private Client Concierge.',
    });
  });

  // Admin Bootstrap, Claim & Auth
  app.get('/api/admin/bootstrap-status', (_req, res) => {
    const hasPasscodeEnv = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
    const adminRow = db.prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1").get();
    const hasAdminUser = Boolean(adminRow);
    res.json({
      hasPasscodeEnv,
      hasAdminUser,
      requiresClaim: !hasPasscodeEnv && !hasAdminUser,
    });
  });

  app.post('/api/admin/claim', (req, res) => {
    const hasPasscodeEnv = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
    const existingAdmin = db.prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1").get();
    if (hasPasscodeEnv || existingAdmin) {
      res.status(409).json({ error: 'Admin access is already configured. Please sign in.' });
      return;
    }

    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : 'Atelier Director';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8) {
      res.status(400).json({ error: 'Valid admin email and password (min 8 characters) required.' });
      return;
    }

    const passHash = hashPassword(password);
    const createdAt = new Date().toISOString();
    const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(email) as { id: string } | undefined;

    let adminId: string;
    if (existingUser) {
      adminId = existingUser.id;
      db.prepare("UPDATE users SET name = ?, password_hash = ?, role = 'admin' WHERE id = ?").run(name, passHash, adminId);
    } else {
      adminId = `adm-${crypto.randomUUID()}`;
      db.prepare(
        `INSERT INTO users (id, name, email, phone, password_hash, role, created_at)
         VALUES (?, ?, ?, '', ?, 'admin', ?)`,
      ).run(adminId, name, email, passHash, createdAt);
    }

    const token = signSessionToken({ userId: adminId, email, role: 'admin' });
    res.status(201).json({
      token,
      user: { id: adminId, name, email, phone: '', role: 'admin', createdAt },
    });
  });

  app.post('/api/admin/login', (req, res) => {
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode && passcode) {
      if (!timingSafeEqualSecret(passcode, envPasscode)) {
        res.status(401).json({ error: 'Invalid admin passcode.' });
        return;
      }
      const token = signSessionToken({ userId: 'env-admin', email: 'director@aurelialuxe.example', role: 'admin' });
      res.json({
        token,
        user: {
          id: 'env-admin',
          name: 'Atelier Director',
          email: 'director@aurelialuxe.example',
          phone: '',
          role: 'admin',
          createdAt: new Date().toISOString(),
        },
      });
      return;
    }

    if (!email || !password) {
      res.status(400).json({ error: 'Admin credentials are required.' });
      return;
    }

    const row = db.prepare("SELECT * FROM users WHERE email = ? AND role = 'admin'").get(email) as
      | { id: string; name: string; email: string; phone: string; password_hash: string; role: 'admin'; created_at: string }
      | undefined;

    if (!row || !verifyPassword(password, row.password_hash)) {
      res.status(401).json({ error: 'Invalid admin email or password.' });
      return;
    }

    const token = signSessionToken({ userId: row.id, email: row.email, role: 'admin' });
    res.json({
      token,
      user: {
        id: row.id,
        name: row.name,
        email: row.email,
        phone: row.phone,
        role: 'admin',
        createdAt: row.created_at,
      },
    });
  });

  // Admin Protected Endpoints
  app.get('/api/admin/analytics', requireAdmin, (_req, res) => {
    const orders = (db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all() as Record<string, unknown>[]).map(mapOrderRow);
    const products = (db.prepare('SELECT * FROM products').all() as Record<string, unknown>[]).map(mapProductRow);
    const customerCount = (db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'customer'").get() as { c: number }).c;

    const totalRevenueInr = orders.reduce((sum, o) => sum + o.totalInr, 0);
    const lowStockProducts = products.filter((p) => p.stock <= 3);

    const categoryRevenue: Record<string, number> = {};
    for (const o of orders) {
      for (const item of o.items) {
        const prod = products.find((p) => p.id === item.productId);
        const cat = prod?.category || 'Fine Jewellery';
        categoryRevenue[cat] = (categoryRevenue[cat] || 0) + item.unitPriceInr * item.quantity;
      }
    }

    const monthlyDemoSeries = [
      { month: 'Jul', revenueInr: 1420000, orders: 6 },
      { month: 'Aug', revenueInr: 1685000, orders: 8 },
      { month: 'Sep', revenueInr: 1940000, orders: 9 },
      { month: 'Oct', revenueInr: 2890000, orders: 13 },
      { month: 'Nov', revenueInr: 3450000, orders: 16 },
      { month: 'Dec', revenueInr: totalRevenueInr + 1850000, orders: orders.length + 7 },
    ];

    res.json({
      isDemoAnalytics: true,
      kpis: {
        totalRevenueInr,
        totalOrders: orders.length,
        avgOrderValueInr: orders.length > 0 ? Math.round(totalRevenueInr / orders.length) : 0,
        totalCustomers: customerCount,
        totalProducts: products.length,
        lowStockCount: lowStockProducts.length,
      },
      categoryBreakdown: Object.entries(categoryRevenue).map(([category, revenueInr]) => ({ category, revenueInr })),
      monthlyDemoSeries,
      lowStockProducts,
    });
  });

  app.get('/api/admin/products', requireAdmin, (_req, res) => {
    const rows = db.prepare('SELECT * FROM products ORDER BY name ASC').all() as Record<string, unknown>[];
    res.json({ products: rows.map(mapProductRow) });
  });

  app.post('/api/admin/products', requireAdmin, (req, res) => {
    const body = req.body || {};
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const sku = typeof body.sku === 'string' ? body.sku.trim().toUpperCase() : `AUR-${Date.now().toString().slice(-5)}`;
    if (!name) {
      res.status(400).json({ error: 'Product name is required.' });
      return;
    }

    const id = `aur-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 28)}-${Date.now().toString().slice(-4)}`;
    const imageUrl = sanitizeUrl(body.imageUrl, `plate://${body.plateSilhouette || 'solitaire-ring'}`);

    try {
      db.prepare(
        `INSERT INTO products (
          id, sku, name, subtitle, description, category, tags_json, metal, purity,
          weight_grams, diamond_carats, price_inr, original_price_inr, rating, review_count,
          sizes_json, variants_json, stock, is_bestseller, is_new_arrival, is_featured,
          image_url, plate_silhouette, accent_tone, hallmark_code, craft_hours
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        id,
        sku,
        name,
        String(body.subtitle || '18K Gold · Atelier Edition'),
        String(body.description || 'Handcrafted luxury piece from the AURELIA LUXE studio.'),
        String(body.category || 'Gold Jewellery'),
        JSON.stringify(Array.isArray(body.tags) ? body.tags : [String(body.category || 'Gold Jewellery')]),
        String(body.metal || '18K Champagne Gold'),
        String(body.purity || '750 BIS Hallmarked'),
        Number(body.weightGrams || 10),
        String(body.diamondCarats || ''),
        Math.max(1000, Number(body.priceInr || 50000)),
        Math.max(1000, Number(body.originalPriceInr || body.priceInr || 55000)),
        Number(body.rating || 4.9),
        Number(body.reviewCount || 1),
        JSON.stringify(Array.isArray(body.sizes) && body.sizes.length ? body.sizes : ['Standard']),
        JSON.stringify(Array.isArray(body.variants) && body.variants.length ? body.variants : [String(body.metal || '18K Champagne Gold')]),
        Math.max(0, Math.floor(Number(body.stock ?? 5))),
        body.isBestseller ? 1 : 0,
        body.isNewArrival ? 1 : 0,
        body.isFeatured ? 1 : 0,
        imageUrl,
        String(body.plateSilhouette || 'solitaire-ring'),
        String(body.accentTone || 'champagne'),
        String(body.hallmarkCode || `BIS-HUID-${Date.now().toString().slice(-4)}`),
        Math.max(1, Number(body.craftHours || 36)),
      );
      const row = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as Record<string, unknown>;
      res.status(201).json({ product: mapProductRow(row) });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to create product.' });
    }
  });

  app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
    const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id) as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const body = req.body || {};
    const current = mapProductRow(existing);
    const imageUrl = body.imageUrl ? sanitizeUrl(body.imageUrl, current.imageUrl) : current.imageUrl;

    db.prepare(
      `UPDATE products SET
        name = ?, subtitle = ?, description = ?, category = ?, tags_json = ?,
        metal = ?, purity = ?, weight_grams = ?, diamond_carats = ?,
        price_inr = ?, original_price_inr = ?, stock = ?,
        sizes_json = ?, variants_json = ?,
        is_bestseller = ?, is_new_arrival = ?, is_featured = ?,
        image_url = ?, plate_silhouette = ?, accent_tone = ?
      WHERE id = ?`,
    ).run(
      typeof body.name === 'string' && body.name.trim() ? body.name.trim() : current.name,
      typeof body.subtitle === 'string' ? body.subtitle.trim() : current.subtitle,
      typeof body.description === 'string' ? body.description.trim() : current.description,
      typeof body.category === 'string' ? body.category : current.category,
      JSON.stringify(Array.isArray(body.tags) ? body.tags : current.tags),
      typeof body.metal === 'string' ? body.metal : current.metal,
      typeof body.purity === 'string' ? body.purity : current.purity,
      body.weightGrams !== undefined ? Number(body.weightGrams) : current.weightGrams,
      body.diamondCarats !== undefined ? String(body.diamondCarats) : current.diamondCarats ?? '',
      body.priceInr !== undefined ? Math.max(500, Number(body.priceInr)) : current.priceInr,
      body.originalPriceInr !== undefined ? Math.max(500, Number(body.originalPriceInr)) : current.originalPriceInr,
      body.stock !== undefined ? Math.max(0, Math.floor(Number(body.stock))) : current.stock,
      JSON.stringify(Array.isArray(body.sizes) ? body.sizes : current.sizes),
      JSON.stringify(Array.isArray(body.variants) ? body.variants : current.variants),
      body.isBestseller !== undefined ? (body.isBestseller ? 1 : 0) : current.isBestseller ? 1 : 0,
      body.isNewArrival !== undefined ? (body.isNewArrival ? 1 : 0) : current.isNewArrival ? 1 : 0,
      body.isFeatured !== undefined ? (body.isFeatured ? 1 : 0) : current.isFeatured ? 1 : 0,
      imageUrl,
      typeof body.plateSilhouette === 'string' ? body.plateSilhouette : current.plateSilhouette,
      typeof body.accentTone === 'string' ? body.accentTone : current.accentTone,
      current.id,
    );

    const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(current.id) as Record<string, unknown>;
    res.json({ product: mapProductRow(updated) });
  });

  app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
    db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
    res.json({ ok: true });
  });

  app.get('/api/admin/orders', requireAdmin, (_req, res) => {
    const rows = db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all() as Record<string, unknown>[];
    res.json({ orders: rows.map(mapOrderRow) });
  });

  app.patch('/api/admin/orders/:id/status', requireAdmin, (req, res) => {
    const allowedStatuses = ['Confirmed (Demo)', 'Crafting', 'Insured Transit', 'Delivered', 'Cancelled'];
    const status = typeof req.body?.status === 'string' ? req.body.status : '';
    if (!allowedStatuses.includes(status)) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }
    db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, req.params.id);
    const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id) as Record<string, unknown> | undefined;
    if (!row) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    res.json({ order: mapOrderRow(row) });
  });

  app.get('/api/admin/customers', requireAdmin, (_req, res) => {
    const users = db
      .prepare("SELECT id, name, email, phone, role, created_at FROM users WHERE role = 'customer' ORDER BY created_at DESC")
      .all() as Array<{ id: string; name: string; email: string; phone: string; role: string; created_at: string }>;

    const orderStats = db
      .prepare('SELECT user_id, COUNT(*) as order_count, COALESCE(SUM(total_inr), 0) as total_spent FROM orders GROUP BY user_id')
      .all() as Array<{ user_id: string | null; order_count: number; total_spent: number }>;

    const statsMap = new Map(orderStats.filter((s) => s.user_id).map((s) => [s.user_id!, s]));

    res.json({
      customers: users.map((u) => {
        const st = statsMap.get(u.id);
        return {
          id: u.id,
          name: u.name,
          email: u.email,
          phone: u.phone,
          createdAt: u.created_at,
          orderCount: st?.order_count || 0,
          totalSpentInr: st?.total_spent || 0,
        };
      }),
    });
  });

  app.get('/api/admin/coupons', requireAdmin, (_req, res) => {
    const rows = db.prepare('SELECT * FROM coupons ORDER BY code ASC').all() as Record<string, unknown>[];
    res.json({ coupons: rows.map(mapCouponRow) });
  });

  app.post('/api/admin/coupons', requireAdmin, (req, res) => {
    const code = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : '';
    const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';
    const discountType = req.body?.discountType === 'flat' ? 'flat' : 'percent';
    const discountValue = Math.max(1, Number(req.body?.discountValue || 10));
    const minOrderInr = Math.max(0, Number(req.body?.minOrderInr || 0));
    const maxDiscountInr = Math.max(0, Number(req.body?.maxDiscountInr || 50000));

    if (code.length < 3) {
      res.status(400).json({ error: 'Coupon code must be at least 3 characters.' });
      return;
    }

    const id = `cpn-${crypto.randomUUID().slice(0, 8)}`;
    try {
      db.prepare(
        `INSERT INTO coupons (id, code, description, discount_type, discount_value, min_order_inr, max_discount_inr, active, usage_count)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1, 0)`,
      ).run(id, code, description || `${code} Atelier Privilege`, discountType, discountValue, minOrderInr, maxDiscountInr);
      const row = db.prepare('SELECT * FROM coupons WHERE id = ?').get(id) as Record<string, unknown>;
      res.status(201).json({ coupon: mapCouponRow(row) });
    } catch {
      res.status(409).json({ error: 'Coupon code already exists.' });
    }
  });

  app.patch('/api/admin/coupons/:id', requireAdmin, (req, res) => {
    const active = req.body?.active ? 1 : 0;
    db.prepare('UPDATE coupons SET active = ? WHERE id = ?').run(active, req.params.id);
    const row = db.prepare('SELECT * FROM coupons WHERE id = ?').get(req.params.id) as Record<string, unknown> | undefined;
    if (!row) {
      res.status(404).json({ error: 'Coupon not found.' });
      return;
    }
    res.json({ coupon: mapCouponRow(row) });
  });

  app.delete('/api/admin/coupons/:id', requireAdmin, (req, res) => {
    db.prepare('DELETE FROM coupons WHERE id = ?').run(req.params.id);
    res.json({ ok: true });
  });

  app.get('/api/admin/banners', requireAdmin, (_req, res) => {
    const rows = db.prepare('SELECT * FROM banners').all() as Record<string, unknown>[];
    res.json({ banners: rows.map(mapBannerRow) });
  });

  app.put('/api/admin/banners/:id', requireAdmin, (req, res) => {
    const existing = db.prepare('SELECT * FROM banners WHERE id = ?').get(req.params.id) as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Banner not found.' });
      return;
    }
    const cur = mapBannerRow(existing);
    const body = req.body || {};
    const imageUrl = body.imageUrl !== undefined ? sanitizeUrl(body.imageUrl, cur.imageUrl) : cur.imageUrl;
    db.prepare(
      `UPDATE banners SET
        kicker = ?, headline = ?, subheadline = ?,
        cta_primary_label = ?, cta_primary_target = ?,
        cta_secondary_label = ?, cta_secondary_target = ?,
        image_url = ?, active = ?
      WHERE id = ?`,
    ).run(
      typeof body.kicker === 'string' ? body.kicker.trim() : cur.kicker,
      typeof body.headline === 'string' ? body.headline.trim() : cur.headline,
      typeof body.subheadline === 'string' ? body.subheadline.trim() : cur.subheadline,
      typeof body.ctaPrimaryLabel === 'string' ? body.ctaPrimaryLabel.trim() : cur.ctaPrimaryLabel,
      typeof body.ctaPrimaryTarget === 'string' ? body.ctaPrimaryTarget.trim() : cur.ctaPrimaryTarget,
      typeof body.ctaSecondaryLabel === 'string' ? body.ctaSecondaryLabel.trim() : cur.ctaSecondaryLabel ?? '',
      typeof body.ctaSecondaryTarget === 'string' ? body.ctaSecondaryTarget.trim() : cur.ctaSecondaryTarget ?? '',
      imageUrl,
      body.active !== undefined ? (body.active ? 1 : 0) : cur.active ? 1 : 0,
      cur.id,
    );
    const updated = db.prepare('SELECT * FROM banners WHERE id = ?').get(cur.id) as Record<string, unknown>;
    res.json({ banner: mapBannerRow(updated) });
  });

  return app;
}

async function startServer() {
  const app = createApiApp();

  // Vite Dev Middleware or Static Production Build
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve(process.cwd(), 'dist'));
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, allowedHosts: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT || 3000);
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AURELIA LUXE server running on http://0.0.0.0:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startServer().catch((err) => {
    console.error('Failed to start AURELIA LUXE server:', err);
    process.exit(1);
  });
}
