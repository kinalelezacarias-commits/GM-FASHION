import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { and, asc, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from './db/index.ts';
import {
  addresses,
  adminAuthSettings,
  campaigns,
  categories,
  discountCodes,
  newsletterSubscribers,
  orderItems,
  orders,
  products,
  users,
  wishlists,
} from './db/schema.ts';
import { buildFallbackStorefront, SEED_DISCOUNTS } from './db/catalog-defaults.ts';
import { ensureSeedData } from './db/seed.ts';
import {
  hashPasswordScrypt,
  normalizeAngolaPhone,
  signAdminToken,
  verifyPasswordScrypt,
  verifyPlaintextConstantTime,
} from './lib/admin-auth.ts';
import { optionalAuth, requireAdmin, requireAuth, type AuthRequest } from './middleware/auth.ts';

if (!process.env['VERCEL']) {
  dotenv.config();
}

export const app = express();
app.set('trust proxy', 1);

const UPLOADS_DIR = process.env['VERCEL']
  ? path.resolve(os.tmpdir(), 'gm-fashion-uploads')
  : path.resolve(process.cwd(), 'uploads');

function ensureUploadsDir(): string {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  return UPLOADS_DIR;
}

app.use(express.json({ limit: '5mb' }));

function hasDatabaseConfig(): boolean {
  return Boolean(process.env['SQL_HOST']?.trim() && process.env['SQL_DB_NAME']?.trim());
}

function filterFallbackProducts(
  req: Request,
  fallback: ReturnType<typeof buildFallbackStorefront>,
) {
  const q = typeof req.query['q'] === 'string' ? req.query['q'].trim().toLowerCase() : '';
  const categorySlug = typeof req.query['category'] === 'string' ? req.query['category'].trim() : '';
  const sizeFilter = typeof req.query['size'] === 'string' ? req.query['size'].trim() : '';
  const colorFilter = typeof req.query['color'] === 'string' ? req.query['color'].trim().toLowerCase() : '';
  const collection = typeof req.query['collection'] === 'string' ? req.query['collection'].trim() : '';
  const minPrice = req.query['minPrice'] ? Number(req.query['minPrice']) : null;
  const maxPrice = req.query['maxPrice'] ? Number(req.query['maxPrice']) : null;
  const inStock = req.query['inStock'] === 'true';
  const onlyPromo = req.query['promo'] === 'true';
  const sort = typeof req.query['sort'] === 'string' ? req.query['sort'] : 'featured';

  let filtered = [...fallback.products];
  if (
    categorySlug &&
    categorySlug !== 'todos' &&
    categorySlug !== 'novidades' &&
    categorySlug !== 'mais-vendidos' &&
    categorySlug !== 'promocoes'
  ) {
    filtered = filtered.filter((p) => p.categorySlug === categorySlug);
  }
  if (categorySlug === 'novidades' || collection === 'novidades') {
    filtered = filtered.filter((p) => p.isNew);
  }
  if (categorySlug === 'mais-vendidos' || collection === 'mais-vendidos') {
    filtered = filtered.filter((p) => p.isBestseller);
  }
  if (categorySlug === 'promocoes' || onlyPromo) {
    filtered = filtered.filter((p) => p.promoPriceCents !== null);
  }
  if (q) {
    filtered = filtered.filter((p) =>
      `${p.name} ${p.description} ${p.collectionTag ?? ''}`.toLowerCase().includes(q),
    );
  }
  if (inStock) {
    filtered = filtered.filter((p) => p.stock > 0);
  }
  if (sizeFilter) {
    filtered = filtered.filter((p) => p.sizes.includes(sizeFilter));
  }
  if (colorFilter) {
    filtered = filtered.filter((p) =>
      p.colors.some((c) => c.name.toLowerCase().includes(colorFilter)),
    );
  }
  if (minPrice !== null && Number.isFinite(minPrice) && minPrice >= 0) {
    const minCents = Math.round(minPrice * 100);
    filtered = filtered.filter((p) => (p.promoPriceCents ?? p.priceCents) >= minCents);
  }
  if (maxPrice !== null && Number.isFinite(maxPrice) && maxPrice >= 0) {
    const maxCents = Math.round(maxPrice * 100);
    filtered = filtered.filter((p) => (p.promoPriceCents ?? p.priceCents) <= maxCents);
  }

  if (sort === 'price_asc') {
    filtered.sort((a, b) => (a.promoPriceCents ?? a.priceCents) - (b.promoPriceCents ?? b.priceCents));
  } else if (sort === 'price_desc') {
    filtered.sort((a, b) => (b.promoPriceCents ?? b.priceCents) - (a.promoPriceCents ?? a.priceCents));
  } else if (sort === 'newest') {
    filtered.sort((a, b) => Number(b.isNew) - Number(a.isNew) || b.id - a.id);
  } else if (sort === 'bestseller') {
    filtered.sort((a, b) => Number(b.isBestseller) - Number(a.isBestseller) || b.id - a.id);
  } else {
    filtered.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || Number(b.isNew) - Number(a.isNew));
  }
  return filtered;
}

// Lazy single-flight seed initialization (never probes DB on server startup)
let seedPromise: Promise<void> | null = null;
function ensureSeededOnce(): Promise<void> {
  if (!seedPromise) {
    seedPromise = ensureSeedData().catch((err) => {
      console.error('Lazy seed error:', err);
      seedPromise = null;
    });
  }
  return seedPromise;
}

function isSafeMediaUrl(url: string): boolean {
  const t = url.trim();
  return (
    t.startsWith('/assets/') ||
    t.startsWith('/src/') ||
    t.startsWith('/api/uploads/') ||
    t.startsWith('https://') ||
    t.startsWith('http://')
  );
}

function toSlug(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const colorSchema = z.object({
  name: z.string().trim().min(1).max(60),
  hex: z.string().regex(/^#[0-9a-fA-F]{6}$/),
});

const safeUrlSchema = z.string().trim().refine(isSafeMediaUrl, {
  message: 'URL de imagem inválida.',
});

const productBodySchema = z.object({
  name: z.string().trim().min(2).max(140),
  slug: z.string().trim().min(2).max(160).optional(),
  description: z.string().trim().min(4).max(2000),
  categoryId: z.number().int().positive().nullable().optional(),
  priceCents: z.number().int().min(1000).max(100_000_000),
  promoPriceCents: z.number().int().min(1000).max(100_000_000).nullable().optional(),
  stock: z.number().int().min(0).max(100000),
  sizes: z.array(z.string().trim().min(1).max(20)).min(1).max(20),
  colors: z.array(colorSchema).min(1).max(16),
  images: z.array(safeUrlSchema).min(1).max(12),
  isNew: z.boolean().optional(),
  isBestseller: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  collectionTag: z.string().trim().max(80).nullable().optional(),
  careNotes: z.string().trim().max(600).nullable().optional(),
  isActive: z.boolean().optional(),
});

const categoryBodySchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().max(400).optional(),
  imageUrl: safeUrlSchema.optional().or(z.literal('')),
  sortOrder: z.number().int().min(0).max(999).optional(),
  isFeatured: z.boolean().optional(),
});

const campaignBodySchema = z.object({
  title: z.string().trim().min(2).max(120),
  subtitle: z.string().trim().max(400).optional(),
  ctaLabel: z.string().trim().min(2).max(60).optional(),
  ctaCategorySlug: z.string().trim().max(100).optional(),
  imageUrl: safeUrlSchema.optional().or(z.literal('')),
  badgeText: z.string().trim().max(60).optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().min(0).max(999).optional(),
});

const discountBodySchema = z.object({
  code: z.string().trim().min(2).max(32).transform((v) => v.toUpperCase()),
  discountPercent: z.number().int().min(1).max(90),
  minOrderCents: z.number().int().min(0).max(100_000_000).optional(),
  maxUses: z.number().int().positive().max(1000000).nullable().optional(),
  isActive: z.boolean().optional(),
  expiresAt: z.string().nullable().optional(),
});

const addressBodySchema = z.object({
  label: z.string().trim().min(1).max(40).default('Casa'),
  recipientName: z.string().trim().min(2).max(120),
  street: z.string().trim().min(3).max(200),
  city: z.string().trim().min(2).max(100),
  postalCode: z.string().trim().max(60).default(''),
  country: z.string().trim().min(2).max(80).default('Angola'),
  phone: z.string().trim().max(40).default(''),
  isDefault: z.boolean().optional(),
});

const createOrderSchema = z.object({
  customerName: z.string().trim().min(2).max(120),
  customerEmail: z.string().trim().email().max(160),
  customerPhone: z.string().trim().max(40).optional(),
  shippingAddress: z.object({
    recipientName: z.string().trim().min(2).max(120),
    street: z.string().trim().min(3).max(200),
    city: z.string().trim().min(2).max(100),
    postalCode: z.string().trim().max(60).default(''),
    country: z.string().trim().min(2).max(80).default('Angola'),
    phone: z.string().trim().max(40).default(''),
  }),
  deliveryMethod: z.enum(['normal', 'expresso', 'boutique']),
  paymentMethod: z.enum(['multicaixa_express', 'iban', 'referencia', 'entrega', 'mbway', 'multibanco', 'cartao']),
  discountCode: z.string().trim().max(32).optional().nullable(),
  items: z
    .array(
      z.object({
        productId: z.number().int().positive(),
        size: z.string().trim().min(1).max(20),
        color: z.string().trim().min(1).max(60),
        quantity: z.number().int().min(1).max(20),
      }),
    )
    .min(1)
    .max(50),
});

function enrichProducts<
  T extends { categoryId: number | null },
>(rows: T[], catMap: Map<number, { name: string; slug: string }>) {
  return rows.map((p) => {
    const cat = p.categoryId ? catMap.get(p.categoryId) : undefined;
    return {
      ...p,
      categoryName: cat?.name ?? null,
      categorySlug: cat?.slug ?? null,
    };
  });
}

// Health check for Vercel / uptime monitoring
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

// Serve uploaded admin images safely with path confinement (lazy dir lookup)
app.get('/api/uploads/:filename', (req: Request, res: Response) => {
  try {
    const filename = path.basename(String(req.params['filename'] ?? ''));
    if (!/^[a-zA-Z0-9._-]+$/.test(filename)) {
      res.status(400).json({ error: 'Nome de ficheiro inválido.' });
      return;
    }
    const baseDir = UPLOADS_DIR;
    const resolved = path.resolve(baseDir, filename);
    if (!resolved.startsWith(baseDir + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({ error: 'Imagem não encontrada.' });
      return;
    }
    res.sendFile(resolved);
  } catch (error) {
    console.error('Serve upload error:', error);
    res.status(404).json({ error: 'Imagem não encontrada.' });
  }
});

// ========================
// PUBLIC STOREFRONT ROUTES
// ========================

app.get('/api/bootstrap', async (_req: Request, res: Response) => {
  if (!hasDatabaseConfig()) {
    res.json(buildFallbackStorefront());
    return;
  }
  try {
    await ensureSeededOnce();
    const [allCategories, allCampaigns, activeProducts] = await Promise.all([
      db.select().from(categories).orderBy(asc(categories.sortOrder), asc(categories.name)),
      db
        .select()
        .from(campaigns)
        .where(eq(campaigns.isActive, true))
        .orderBy(asc(campaigns.sortOrder), desc(campaigns.createdAt)),
      db
        .select()
        .from(products)
        .where(eq(products.isActive, true))
        .orderBy(desc(products.isFeatured), desc(products.createdAt)),
    ]);

    const catMap = new Map(allCategories.map((c) => [c.id, { name: c.name, slug: c.slug }]));
    const countMap = new Map<number, number>();
    for (const p of activeProducts) {
      if (p.categoryId) countMap.set(p.categoryId, (countMap.get(p.categoryId) ?? 0) + 1);
    }

    res.json({
      categories: allCategories.map((c) => ({ ...c, productCount: countMap.get(c.id) ?? 0 })),
      campaigns: allCampaigns,
      products: enrichProducts(activeProducts, catMap),
    });
  } catch (error) {
    console.error('Bootstrap error (serving catalog fallback):', error);
    res.json(buildFallbackStorefront());
  }
});

app.get('/api/categories', async (_req: Request, res: Response) => {
  if (!hasDatabaseConfig()) {
    res.json({ categories: buildFallbackStorefront().categories });
    return;
  }
  try {
    await ensureSeededOnce();
    const [allCats, counts] = await Promise.all([
      db.select().from(categories).orderBy(asc(categories.sortOrder), asc(categories.name)),
      db
        .select({
          categoryId: products.categoryId,
          total: sql<number>`count(*)::int`,
        })
        .from(products)
        .where(eq(products.isActive, true))
        .groupBy(products.categoryId),
    ]);
    const countMap = new Map(counts.map((c) => [c.categoryId, c.total]));
    res.json({
      categories: allCats.map((c) => ({
        ...c,
        productCount: countMap.get(c.id) ?? 0,
      })),
    });
  } catch (error) {
    console.error('Categories error (serving fallback):', error);
    res.json({ categories: buildFallbackStorefront().categories });
  }
});

app.get('/api/products', async (req: Request, res: Response) => {
  if (!hasDatabaseConfig()) {
    res.json({ products: filterFallbackProducts(req, buildFallbackStorefront()) });
    return;
  }
  try {
    await ensureSeededOnce();
    const q = typeof req.query['q'] === 'string' ? req.query['q'].trim() : '';
    const categorySlug = typeof req.query['category'] === 'string' ? req.query['category'].trim() : '';
    const sizeFilter = typeof req.query['size'] === 'string' ? req.query['size'].trim() : '';
    const colorFilter = typeof req.query['color'] === 'string' ? req.query['color'].trim().toLowerCase() : '';
    const collection = typeof req.query['collection'] === 'string' ? req.query['collection'].trim() : '';
    const minPrice = req.query['minPrice'] ? Number(req.query['minPrice']) : null;
    const maxPrice = req.query['maxPrice'] ? Number(req.query['maxPrice']) : null;
    const inStock = req.query['inStock'] === 'true';
    const onlyPromo = req.query['promo'] === 'true';
    const sort = typeof req.query['sort'] === 'string' ? req.query['sort'] : 'featured';
    const includeInactive = req.query['includeInactive'] === 'true';

    const allCats = await db.select().from(categories);
    const catMap = new Map(allCats.map((c) => [c.id, { name: c.name, slug: c.slug }]));

    const conditions = [];
    if (!includeInactive) {
      conditions.push(eq(products.isActive, true));
    }
    if (
      categorySlug &&
      categorySlug !== 'todos' &&
      categorySlug !== 'novidades' &&
      categorySlug !== 'mais-vendidos' &&
      categorySlug !== 'promocoes'
    ) {
      const cat = allCats.find((c) => c.slug === categorySlug);
      if (!cat) {
        res.json({ products: [] });
        return;
      }
      conditions.push(eq(products.categoryId, cat.id));
    }
    if (categorySlug === 'novidades' || collection === 'novidades') {
      conditions.push(eq(products.isNew, true));
    }
    if (categorySlug === 'mais-vendidos' || collection === 'mais-vendidos') {
      conditions.push(eq(products.isBestseller, true));
    }
    if (categorySlug === 'promocoes' || onlyPromo) {
      conditions.push(sql`${products.promoPriceCents} is not null`);
    }
    if (q) {
      conditions.push(
        or(
          ilike(products.name, `%${q}%`),
          ilike(products.description, `%${q}%`),
          ilike(products.collectionTag, `%${q}%`),
        ),
      );
    }
    if (inStock) {
      conditions.push(sql`${products.stock} > 0`);
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const rows = await db
      .select()
      .from(products)
      .where(whereClause)
      .orderBy(desc(products.createdAt));

    let filtered = enrichProducts(rows, catMap);

    if (sizeFilter) {
      filtered = filtered.filter((p) => p.sizes.includes(sizeFilter));
    }
    if (colorFilter) {
      filtered = filtered.filter((p) =>
        p.colors.some((c) => c.name.toLowerCase().includes(colorFilter)),
      );
    }
    if (minPrice !== null && Number.isFinite(minPrice) && minPrice >= 0) {
      const minCents = Math.round(minPrice * 100);
      filtered = filtered.filter((p) => (p.promoPriceCents ?? p.priceCents) >= minCents);
    }
    if (maxPrice !== null && Number.isFinite(maxPrice) && maxPrice >= 0) {
      const maxCents = Math.round(maxPrice * 100);
      filtered = filtered.filter((p) => (p.promoPriceCents ?? p.priceCents) <= maxCents);
    }

    if (sort === 'price_asc') {
      filtered.sort((a, b) => (a.promoPriceCents ?? a.priceCents) - (b.promoPriceCents ?? b.priceCents));
    } else if (sort === 'price_desc') {
      filtered.sort((a, b) => (b.promoPriceCents ?? b.priceCents) - (a.promoPriceCents ?? a.priceCents));
    } else if (sort === 'newest') {
      filtered.sort((a, b) => Number(b.isNew) - Number(a.isNew) || b.id - a.id);
    } else if (sort === 'bestseller') {
      filtered.sort((a, b) => Number(b.isBestseller) - Number(a.isBestseller) || b.id - a.id);
    } else {
      filtered.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || Number(b.isNew) - Number(a.isNew));
    }

    res.json({ products: filtered });
  } catch (error) {
    console.error('Products list error (serving fallback):', error);
    res.json({ products: filterFallbackProducts(req, buildFallbackStorefront()) });
  }
});

app.get('/api/products/:slug', async (req: Request, res: Response) => {
  const slug = String(req.params['slug'] ?? '').trim();
  if (!hasDatabaseConfig()) {
    const fallback = buildFallbackStorefront();
    const found = fallback.products.find((p) => p.slug === slug);
    if (!found) {
      res.status(404).json({ error: 'Peça não encontrada.' });
      return;
    }
    res.json({
      product: found,
      similar: fallback.products.filter((p) => p.id !== found.id).slice(0, 4),
    });
    return;
  }
  try {
    await ensureSeededOnce();
    const [product] = await db
      .select()
      .from(products)
      .where(and(eq(products.slug, slug), eq(products.isActive, true)))
      .limit(1);

    if (!product) {
      res.status(404).json({ error: 'Peça não encontrada.' });
      return;
    }

    const allCats = await db.select().from(categories);
    const catMap = new Map(allCats.map((c) => [c.id, { name: c.name, slug: c.slug }]));

    const similarRows = await db
      .select()
      .from(products)
      .where(and(eq(products.isActive, true), sql`${products.id} <> ${product.id}`))
      .orderBy(
        product.categoryId
          ? sql`CASE WHEN ${products.categoryId} = ${product.categoryId} THEN 0 ELSE 1 END`
          : desc(products.isFeatured),
        desc(products.isBestseller),
      )
      .limit(4);

    res.json({
      product: enrichProducts([product], catMap)[0],
      similar: enrichProducts(similarRows, catMap),
    });
  } catch (error) {
    console.error('Product detail error (serving fallback):', error);
    const fallback = buildFallbackStorefront();
    const found = fallback.products.find((p) => p.slug === slug);
    if (!found) {
      res.status(404).json({ error: 'Peça não encontrada.' });
      return;
    }
    res.json({
      product: found,
      similar: fallback.products.filter((p) => p.id !== found.id).slice(0, 4),
    });
  }
});

app.get('/api/campaigns', async (_req: Request, res: Response) => {
  if (!hasDatabaseConfig()) {
    res.json({ campaigns: buildFallbackStorefront().campaigns });
    return;
  }
  try {
    await ensureSeededOnce();
    const rows = await db
      .select()
      .from(campaigns)
      .where(eq(campaigns.isActive, true))
      .orderBy(asc(campaigns.sortOrder), desc(campaigns.createdAt));
    res.json({ campaigns: rows });
  } catch (error) {
    console.error('Campaigns error (serving fallback):', error);
    res.json({ campaigns: buildFallbackStorefront().campaigns });
  }
});

app.post('/api/discount-codes/validate', async (req: Request, res: Response) => {
  const parsed = z
    .object({
      code: z.string().trim().min(1).max(32),
      subtotalCents: z.number().int().min(0),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Código inválido.' });
    return;
  }

  const codeUpper = parsed.data.code.toUpperCase();
  const validateLocal = () => {
    const disc = SEED_DISCOUNTS.find((d) => d.code === codeUpper && d.isActive);
    if (!disc) {
      res.status(404).json({ error: 'Código de desconto não encontrado ou inativo.' });
      return;
    }
    if (parsed.data.subtotalCents < disc.minOrderCents) {
      const formattedMin = new Intl.NumberFormat('pt-AO', { maximumFractionDigits: 0 }).format(
        Math.round(disc.minOrderCents / 100),
      );
      res.status(400).json({ error: `Válido para compras a partir de ${formattedMin} Kz.` });
      return;
    }
    res.json({
      code: disc.code,
      discountPercent: disc.discountPercent,
      discountCents: Math.round((parsed.data.subtotalCents * disc.discountPercent) / 100),
    });
  };

  if (!hasDatabaseConfig()) {
    validateLocal();
    return;
  }

  try {
    await ensureSeededOnce();
    const [discount] = await db
      .select()
      .from(discountCodes)
      .where(eq(discountCodes.code, codeUpper))
      .limit(1);

    if (!discount || !discount.isActive) {
      res.status(404).json({ error: 'Código de desconto não encontrado ou inativo.' });
      return;
    }
    if (discount.expiresAt && new Date(discount.expiresAt).getTime() < Date.now()) {
      res.status(400).json({ error: 'Este código já expirou.' });
      return;
    }
    if (discount.maxUses !== null && discount.usedCount >= discount.maxUses) {
      res.status(400).json({ error: 'Este código atingiu o limite de utilizações.' });
      return;
    }
    if (parsed.data.subtotalCents < discount.minOrderCents) {
      const formattedMin = new Intl.NumberFormat('pt-AO', { maximumFractionDigits: 0 }).format(
        Math.round(discount.minOrderCents / 100),
      );
      res.status(400).json({
        error: `Válido para compras a partir de ${formattedMin} Kz.`,
      });
      return;
    }

    const discountCents = Math.round((parsed.data.subtotalCents * discount.discountPercent) / 100);
    res.json({
      code: discount.code,
      discountPercent: discount.discountPercent,
      discountCents,
    });
  } catch (error) {
    console.error('Validate discount error (serving fallback):', error);
    validateLocal();
  }
});

app.post('/api/newsletter', async (req: Request, res: Response) => {
  if (!hasDatabaseConfig()) {
    res.json({ ok: true, message: 'Bem-vinda ao círculo privado GM FASHION.' });
    return;
  }
  try {
    const parsed = z.object({ email: z.string().trim().email().max(160) }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Por favor insira um endereço de email válido.' });
      return;
    }
    await db
      .insert(newsletterSubscribers)
      .values({ email: parsed.data.email.toLowerCase() })
      .onConflictDoNothing({ target: newsletterSubscribers.email });
    res.json({ ok: true, message: 'Bem-vinda ao círculo privado GM FASHION.' });
  } catch (error) {
    console.error('Newsletter error:', error);
    res.status(500).json({ error: 'Não foi possível concluir a subscrição.' });
  }
});

// Create Order (server-authoritative pricing, stock verification, transactional decrement)
app.post('/api/orders', optionalAuth, async (req: AuthRequest, res: Response) => {
  if (!hasDatabaseConfig()) {
    res.status(503).json({
      error: 'A base de dados de encomendas ainda não está ligada neste servidor. Pode concluir a encomenda diretamente pelo WhatsApp +244 938 618 968.',
    });
    return;
  }
  try {
    await ensureSeededOnce();
    const parsed = createOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Verifique os dados da encomenda e tente novamente.' });
      return;
    }

    const payload = parsed.data;
    const productIds = Array.from(new Set(payload.items.map((i) => i.productId)));

    const orderResult = await db.transaction(async (tx) => {
      const dbProducts = await tx
        .select()
        .from(products)
        .where(and(inArray(products.id, productIds), eq(products.isActive, true)));

      const productMap = new Map(dbProducts.map((p) => [p.id, p]));
      let subtotalCents = 0;
      const lineItems: Array<{
        productId: number;
        productName: string;
        productImage: string;
        size: string;
        color: string;
        quantity: number;
        unitPriceCents: number;
      }> = [];

      for (const reqItem of payload.items) {
        const prod = productMap.get(reqItem.productId);
        if (!prod) {
          throw new Error('Uma das peças selecionadas já não está disponível.');
        }
        if (prod.stock < reqItem.quantity) {
          throw new Error(`Stock insuficiente para "${prod.name}". Restam ${prod.stock} unidades.`);
        }
        const unitPriceCents = prod.promoPriceCents ?? prod.priceCents;
        subtotalCents += unitPriceCents * reqItem.quantity;

        const [decremented] = await tx
          .update(products)
          .set({ stock: sql`${products.stock} - ${reqItem.quantity}`, updatedAt: new Date() })
          .where(and(eq(products.id, prod.id), sql`${products.stock} >= ${reqItem.quantity}`))
          .returning();

        if (!decremented) {
          throw new Error(`Stock insuficiente para "${prod.name}".`);
        }

        lineItems.push({
          productId: prod.id,
          productName: prod.name,
          productImage: prod.images[0] ?? '',
          size: reqItem.size,
          color: reqItem.color,
          quantity: reqItem.quantity,
          unitPriceCents,
        });
      }

      // Apply discount code if provided
      let discountCents = 0;
      let appliedCode: string | null = null;
      if (payload.discountCode && payload.discountCode.trim()) {
        const codeUpper = payload.discountCode.trim().toUpperCase();
        const [disc] = await tx
          .select()
          .from(discountCodes)
          .where(eq(discountCodes.code, codeUpper))
          .limit(1);
        if (
          disc &&
          disc.isActive &&
          (!disc.expiresAt || new Date(disc.expiresAt).getTime() >= Date.now()) &&
          (disc.maxUses === null || disc.usedCount < disc.maxUses) &&
          subtotalCents >= disc.minOrderCents
        ) {
          discountCents = Math.round((subtotalCents * disc.discountPercent) / 100);
          appliedCode = disc.code;
          await tx
            .update(discountCodes)
            .set({ usedCount: sql`${discountCodes.usedCount} + 1` })
            .where(eq(discountCodes.id, disc.id));
        }
      }

      // Delivery fee calculation (Angola — Kz)
      const afterDiscount = Math.max(0, subtotalCents - discountCents);
      let shippingCents = 0;
      if (payload.deliveryMethod === 'normal') {
        shippingCents = afterDiscount >= 8_000_000 ? 0 : 350_000;
      } else if (payload.deliveryMethod === 'expresso') {
        shippingCents = 650_000;
      }

      const totalCents = afterDiscount + shippingCents;
      const randomPart = crypto.randomInt(1000, 9999);
      const orderNumber = `GM-${new Date().getFullYear()}-${randomPart}${Date.now().toString().slice(-3)}`;
      const trackingCode = `AO${crypto.randomInt(10000000, 99999999)}GM`;

      const [order] = await tx
        .insert(orders)
        .values({
          orderNumber,
          userId: req.dbUser?.id ?? null,
          customerEmail: payload.customerEmail.toLowerCase(),
          customerName: payload.customerName,
          customerPhone: payload.customerPhone ?? payload.shippingAddress.phone,
          shippingAddress: payload.shippingAddress,
          deliveryMethod: payload.deliveryMethod,
          paymentMethod: payload.paymentMethod,
          discountCode: appliedCode,
          subtotalCents,
          discountCents,
          shippingCents,
          totalCents,
          status: 'confirmada',
          trackingCode,
        })
        .returning();

      const insertedItems = await tx
        .insert(orderItems)
        .values(lineItems.map((item) => ({ ...item, orderId: order.id })))
        .returning();

      return { ...order, items: insertedItems };
    });

    res.status(201).json({ order: orderResult });
  } catch (error) {
    console.error('Create order error:', error);
    const msg =
      error instanceof Error &&
      (error.message.includes('Stock') || error.message.includes('peças'))
        ? error.message
        : 'Não foi possível concluir a sua encomenda. Tente novamente.';
    res.status(400).json({ error: msg });
  }
});

// Public Order Tracking (requires exact orderNumber + email)
app.get('/api/orders/track', async (req: Request, res: Response) => {
  if (!hasDatabaseConfig()) {
    res.status(503).json({
      error: 'O rastreio automático ainda não está ligado neste servidor. Fale connosco no WhatsApp +244 938 618 968 para acompanhar a sua encomenda.',
    });
    return;
  }
  try {
    const orderNumber = typeof req.query['orderNumber'] === 'string' ? req.query['orderNumber'].trim().toUpperCase() : '';
    const email = typeof req.query['email'] === 'string' ? req.query['email'].trim().toLowerCase() : '';
    if (!orderNumber || !email) {
      res.status(400).json({ error: 'Indique o número da encomenda e o email utilizado.' });
      return;
    }

    const [order] = await db
      .select()
      .from(orders)
      .where(and(eq(orders.orderNumber, orderNumber), eq(orders.customerEmail, email)))
      .limit(1);

    if (!order) {
      res.status(404).json({ error: 'Encomenda não encontrada para os dados indicados.' });
      return;
    }

    const items = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id));
    res.json({ order: { ...order, items } });
  } catch (error) {
    console.error('Track order error:', error);
    res.status(500).json({ error: 'Erro ao acompanhar a encomenda.' });
  }
});

// ========================
// CUSTOMER ACCOUNT ROUTES
// ========================

app.get('/api/account/me', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.dbUser!.id;
    const [userAddresses, userWishlist, userOrders] = await Promise.all([
      db.select().from(addresses).where(eq(addresses.userId, userId)).orderBy(desc(addresses.isDefault), desc(addresses.createdAt)),
      db.select({ productId: wishlists.productId }).from(wishlists).where(eq(wishlists.userId, userId)),
      db.select().from(orders).where(eq(orders.userId, userId)).orderBy(desc(orders.createdAt)),
    ]);

    const orderIds = userOrders.map((o) => o.id);
    const itemsRows =
      orderIds.length > 0
        ? await db.select().from(orderItems).where(inArray(orderItems.orderId, orderIds))
        : [];
    const itemsByOrder = new Map<number, typeof itemsRows>();
    for (const item of itemsRows) {
      const list = itemsByOrder.get(item.orderId) ?? [];
      list.push(item);
      itemsByOrder.set(item.orderId, list);
    }

    res.json({
      user: req.dbUser,
      addresses: userAddresses,
      wishlistProductIds: userWishlist.map((w) => w.productId),
      orders: userOrders.map((o) => ({ ...o, items: itemsByOrder.get(o.id) ?? [] })),
    });
  } catch (error) {
    console.error('Account me error:', error);
    res.status(500).json({ error: 'Erro ao carregar a tua conta.' });
  }
});

app.patch('/api/account/me', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const parsed = z
      .object({
        fullName: z.string().trim().min(2).max(120),
        phone: z.string().trim().max(40).default(''),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Dados pessoais inválidos.' });
      return;
    }

    const [updated] = await db
      .update(users)
      .set({ fullName: parsed.data.fullName, phone: parsed.data.phone })
      .where(eq(users.id, req.dbUser!.id))
      .returning();
    res.json({ user: updated });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Erro ao atualizar perfil.' });
  }
});

app.post('/api/account/addresses', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const parsed = addressBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Verifique os campos da morada.' });
      return;
    }
    const userId = req.dbUser!.id;
    if (parsed.data.isDefault) {
      await db.update(addresses).set({ isDefault: false }).where(eq(addresses.userId, userId));
    }
    const [created] = await db
      .insert(addresses)
      .values({ ...parsed.data, userId })
      .returning();
    res.status(201).json({ address: created });
  } catch (error) {
    console.error('Create address error:', error);
    res.status(500).json({ error: 'Erro ao guardar morada.' });
  }
});

app.delete('/api/account/addresses/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params['id']);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Morada inválida.' });
      return;
    }
    await db
      .delete(addresses)
      .where(and(eq(addresses.id, id), eq(addresses.userId, req.dbUser!.id)));
    res.json({ ok: true });
  } catch (error) {
    console.error('Delete address error:', error);
    res.status(500).json({ error: 'Erro ao remover morada.' });
  }
});

app.post('/api/account/wishlist/toggle', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const parsed = z.object({ productId: z.number().int().positive() }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Produto inválido.' });
      return;
    }
    const userId = req.dbUser!.id;
    const [existing] = await db
      .select()
      .from(wishlists)
      .where(and(eq(wishlists.userId, userId), eq(wishlists.productId, parsed.data.productId)))
      .limit(1);

    if (existing) {
      await db.delete(wishlists).where(eq(wishlists.id, existing.id));
    } else {
      await db.insert(wishlists).values({ userId, productId: parsed.data.productId }).onConflictDoNothing();
    }

    const updated = await db
      .select({ productId: wishlists.productId })
      .from(wishlists)
      .where(eq(wishlists.userId, userId));
    res.json({ wishlistProductIds: updated.map((w) => w.productId) });
  } catch (error) {
    console.error('Wishlist toggle error:', error);
    res.status(500).json({ error: 'Erro ao atualizar lista de desejos.' });
  }
});

// ========================
// ADMIN PHONE+PASSWORD AUTH
// ========================

app.get('/api/admin/auth/status', async (_req: Request, res: Response) => {
  try {
    const envPassword = process.env['ADMIN_PASSWORD']?.trim();
    if (envPassword) {
      res.json({ configured: true, source: 'env', dbAvailable: hasDatabaseConfig() });
      return;
    }
    if (!hasDatabaseConfig()) {
      res.json({ configured: false, source: 'unconfigured', dbAvailable: false });
      return;
    }
    const [row] = await db.select({ id: adminAuthSettings.id }).from(adminAuthSettings).limit(1);
    res.json({ configured: Boolean(row), source: row ? 'db' : 'unset', dbAvailable: true });
  } catch (error) {
    console.error('Admin auth status error:', error);
    res.json({ configured: false, source: 'unconfigured', dbAvailable: false });
  }
});

app.get('/api/admin/auth/session', requireAuth, requireAdmin, (req: AuthRequest, res: Response) => {
  res.json({
    ok: true,
    mode: req.isPhoneAdmin ? 'phone' : 'firebase',
    phone: req.adminPhone ?? null,
    email: req.dbUser?.email ?? null,
  });
});

app.post('/api/admin/auth/setup', async (req: Request, res: Response) => {
  const envPassword = process.env['ADMIN_PASSWORD']?.trim();
  if (envPassword) {
    res.status(403).json({ error: 'As credenciais já estão configuradas no servidor.' });
    return;
  }
  if (!hasDatabaseConfig()) {
    res.status(503).json({
      error: 'Configure as variáveis de ambiente ADMIN_PHONE e ADMIN_PASSWORD nas definições do projeto na Vercel para ativar o painel administrativo.',
    });
    return;
  }
  try {
    const [existing] = await db.select().from(adminAuthSettings).limit(1);
    if (existing) {
      res.status(403).json({ error: 'O acesso administrativo já foi ativado.' });
      return;
    }

    const parsed = z
      .object({
        phone: z.string().trim().min(9).max(20),
        password: z.string().min(8).max(100),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Indique um número válido (9 dígitos) e senha com pelo menos 8 caracteres.' });
      return;
    }

    const normalizedPhone = normalizeAngolaPhone(parsed.data.phone);
    if (normalizedPhone.length < 9) {
      res.status(400).json({ error: 'Número angolano inválido.' });
      return;
    }

    const passwordHash = hashPasswordScrypt(parsed.data.password);
    await db.insert(adminAuthSettings).values({
      phone: normalizedPhone,
      passwordHash,
    });

    const token = signAdminToken(normalizedPhone);
    res.status(201).json({ token, phone: normalizedPhone });
  } catch (error) {
    console.error('Admin auth setup error:', error);
    res.status(503).json({
      error: 'Não foi possível ligar à base de dados. Configure ADMIN_PHONE e ADMIN_PASSWORD nas variáveis de ambiente da Vercel.',
    });
  }
});

app.post('/api/admin/auth/login', async (req: Request, res: Response) => {
  try {
    const parsed = z
      .object({
        phone: z.string().trim().min(6).max(25),
        password: z.string().min(1).max(100),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Preencha o número e a senha.' });
      return;
    }

    const inputPhone = normalizeAngolaPhone(parsed.data.phone);
    const envPassword = process.env['ADMIN_PASSWORD']?.trim();
    const envPhone = process.env['ADMIN_PHONE']?.trim();

    if (envPassword) {
      const phoneOk = envPhone
        ? verifyPlaintextConstantTime(inputPhone, normalizeAngolaPhone(envPhone))
        : true;
      const passOk = verifyPlaintextConstantTime(parsed.data.password, envPassword);
      if (!phoneOk || !passOk) {
        res.status(401).json({ error: 'Número ou senha incorretos.' });
        return;
      }
      const token = signAdminToken(inputPhone);
      res.json({ token, phone: inputPhone });
      return;
    }

    if (!hasDatabaseConfig()) {
      res.status(503).json({
        error: 'Configure as variáveis de ambiente ADMIN_PHONE e ADMIN_PASSWORD nas definições do projeto na Vercel para iniciar sessão como administrador.',
      });
      return;
    }

    try {
      const [stored] = await db.select().from(adminAuthSettings).limit(1);
      if (!stored) {
        res.status(400).json({ error: 'Configure primeiro as credenciais de administração.' });
        return;
      }

      const phoneOk = verifyPlaintextConstantTime(inputPhone, normalizeAngolaPhone(stored.phone));
      const passOk = verifyPasswordScrypt(parsed.data.password, stored.passwordHash);
      if (!phoneOk || !passOk) {
        res.status(401).json({ error: 'Número ou senha incorretos.' });
        return;
      }

      const token = signAdminToken(stored.phone);
      res.json({ token, phone: stored.phone });
    } catch (error) {
      console.error('Admin login DB error:', error);
      res.status(503).json({
        error: 'Base de dados indisponível neste servidor. Configure ADMIN_PHONE e ADMIN_PASSWORD nas variáveis de ambiente da Vercel.',
      });
    }
  } catch (error) {
    console.error('Admin login unexpected error:', error);
    res.status(500).json({
      error: 'Erro interno ao validar o acesso administrativo. Verifique os registos do servidor.',
    });
  }
});

// ========================
// ADMIN BACK-OFFICE ROUTES
// ========================

app.get('/api/admin/dashboard', requireAuth, requireAdmin, async (_req: AuthRequest, res: Response) => {
  if (!hasDatabaseConfig()) {
    const fallback = buildFallbackStorefront();
    const catCountMap = new Map<string, number>();
    for (const p of fallback.products) {
      const cName = p.categoryName || 'Sem categoria';
      catCountMap.set(cName, (catCountMap.get(cName) ?? 0) + 1);
    }
    res.json({
      metrics: {
        totalRevenueCents: 0,
        ordersCount: 0,
        customersCount: 0,
        productsCount: fallback.products.length,
        lowStockCount: fallback.products.filter((p) => p.stock <= 6).length,
        activeCampaignsCount: fallback.campaigns.length,
        newsletterCount: 0,
        averageOrderCents: 0,
      },
      revenueByStatus: [],
      topCategories: Array.from(catCountMap.entries())
        .map(([categoryName, count]) => ({ categoryName, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 6),
      lowStockProducts: fallback.products.filter((p) => p.stock <= 6).slice(0, 8),
      recentOrders: [],
    });
    return;
  }
  try {
    await ensureSeededOnce();
    const [
      allOrders,
      allProducts,
      allCategories,
      allUsers,
      allCampaigns,
      newsCountRow,
    ] = await Promise.all([
      db.select().from(orders).orderBy(desc(orders.createdAt)),
      db.select().from(products).orderBy(asc(products.stock)),
      db.select().from(categories).orderBy(asc(categories.sortOrder)),
      db.select({ id: users.id }).from(users),
      db.select().from(campaigns).where(eq(campaigns.isActive, true)),
      db.select({ total: sql<number>`count(*)::int` }).from(newsletterSubscribers),
    ]);

    const nonCancelledOrders = allOrders.filter((o) => o.status !== 'cancelada');
    const totalRevenueCents = nonCancelledOrders.reduce((acc, o) => acc + o.totalCents, 0);
    const averageOrderCents =
      nonCancelledOrders.length > 0 ? Math.round(totalRevenueCents / nonCancelledOrders.length) : 0;

    const statusAgg = new Map<string, { count: number; totalCents: number }>();
    for (const o of allOrders) {
      const cur = statusAgg.get(o.status) ?? { count: 0, totalCents: 0 };
      cur.count += 1;
      cur.totalCents += o.totalCents;
      statusAgg.set(o.status, cur);
    }

    const catMap = new Map(allCategories.map((c) => [c.id, { name: c.name, slug: c.slug }]));
    const catCountMap = new Map<string, number>();
    for (const p of allProducts) {
      const cName = p.categoryId ? catMap.get(p.categoryId)?.name ?? 'Sem categoria' : 'Sem categoria';
      catCountMap.set(cName, (catCountMap.get(cName) ?? 0) + 1);
    }

    const lowStockProducts = enrichProducts(
      allProducts.filter((p) => p.stock <= 6),
      catMap,
    ).slice(0, 8);

    const recentOrders = allOrders.slice(0, 10);
    const recentOrderIds = recentOrders.map((o) => o.id);
    const itemsRows =
      recentOrderIds.length > 0
        ? await db.select().from(orderItems).where(inArray(orderItems.orderId, recentOrderIds))
        : [];
    const itemsByOrder = new Map<number, typeof itemsRows>();
    for (const i of itemsRows) {
      const arr = itemsByOrder.get(i.orderId) ?? [];
      arr.push(i);
      itemsByOrder.set(i.orderId, arr);
    }

    res.json({
      metrics: {
        totalRevenueCents,
        ordersCount: allOrders.length,
        customersCount: allUsers.length,
        productsCount: allProducts.length,
        lowStockCount: allProducts.filter((p) => p.stock <= 6).length,
        activeCampaignsCount: allCampaigns.length,
        newsletterCount: newsCountRow[0]?.total ?? 0,
        averageOrderCents,
      },
      revenueByStatus: Array.from(statusAgg.entries()).map(([status, v]) => ({
        status,
        count: v.count,
        totalCents: v.totalCents,
      })),
      topCategories: Array.from(catCountMap.entries())
        .map(([categoryName, count]) => ({ categoryName, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 6),
      lowStockProducts,
      recentOrders: recentOrders.map((o) => ({ ...o, items: itemsByOrder.get(o.id) ?? [] })),
    });
  } catch (error) {
    console.error('Admin dashboard error:', error);
    res.status(500).json({ error: 'Erro ao carregar estatísticas do painel.' });
  }
});

// Admin Image Upload (validates MIME type + size + confines path inside uploads dir)
app.post('/api/admin/upload', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const parsed = z
      .object({
        dataUrl: z.string().min(30).max(5_000_000),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Ficheiro inválido.' });
      return;
    }

    const match = /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(
      parsed.data.dataUrl,
    );
    if (!match) {
      res.status(400).json({ error: 'Formato não suportado. Utilize PNG, JPG ou WebP.' });
      return;
    }

    const mime = match[1];
    const base64Data = match[2];
    const buffer = Buffer.from(base64Data, 'base64');
    if (buffer.length > 3 * 1024 * 1024) {
      res.status(400).json({ error: 'A imagem excede o limite máximo de 3 MB.' });
      return;
    }

    const baseDir = ensureUploadsDir();
    const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
    const filename = `gm_${crypto.randomUUID()}.${ext}`;
    const targetPath = path.resolve(baseDir, filename);
    if (!targetPath.startsWith(baseDir + path.sep)) {
      res.status(400).json({ error: 'Caminho de ficheiro inválido.' });
      return;
    }

    fs.writeFileSync(targetPath, buffer);
    res.status(201).json({ url: `/api/uploads/${filename}` });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Erro ao guardar a fotografia.' });
  }
});

// Admin Products CRUD
app.post('/api/admin/products', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const parsed = productBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Verifique todos os campos obrigatórios do produto.' });
      return;
    }
    const d = parsed.data;
    const baseSlug = toSlug(d.slug || d.name);
    const uniqueSlug = `${baseSlug}-${Date.now().toString().slice(-4)}`;

    const [created] = await db
      .insert(products)
      .values({
        name: d.name,
        slug: uniqueSlug,
        description: d.description,
        categoryId: d.categoryId ?? null,
        priceCents: d.priceCents,
        promoPriceCents: d.promoPriceCents ?? null,
        stock: d.stock,
        sizes: d.sizes,
        colors: d.colors,
        images: d.images,
        isNew: d.isNew ?? false,
        isBestseller: d.isBestseller ?? false,
        isFeatured: d.isFeatured ?? false,
        collectionTag: d.collectionTag ?? 'Essência',
        careNotes: d.careNotes ?? 'Lavar a frio com sabão neutro.',
        isActive: d.isActive ?? true,
      })
      .returning();

    res.status(201).json({ product: created });
  } catch (error) {
    console.error('Create product error:', error);
    res.status(500).json({ error: 'Erro ao criar produto.' });
  }
});

app.patch('/api/admin/products/:id', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params['id']);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'ID inválido.' });
      return;
    }
    const parsed = productBodySchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Dados de atualização inválidos.' });
      return;
    }
    const [updated] = await db
      .update(products)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(products.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Produto não encontrado.' });
      return;
    }
    res.json({ product: updated });
  } catch (error) {
    console.error('Update product error:', error);
    res.status(500).json({ error: 'Erro ao atualizar produto.' });
  }
});

app.delete('/api/admin/products/:id', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params['id']);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'ID inválido.' });
      return;
    }
    await db.delete(products).where(eq(products.id, id));
    res.json({ ok: true });
  } catch (error) {
    console.error('Delete product error:', error);
    res.status(500).json({ error: 'Erro ao eliminar produto.' });
  }
});

// Admin Categories CRUD
app.post('/api/admin/categories', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const parsed = categoryBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Dados de categoria inválidos.' });
      return;
    }
    const slug = toSlug(parsed.data.slug || parsed.data.name);
    const [created] = await db
      .insert(categories)
      .values({
        name: parsed.data.name,
        slug,
        description: parsed.data.description ?? '',
        imageUrl: parsed.data.imageUrl ?? '',
        sortOrder: parsed.data.sortOrder ?? 20,
        isFeatured: parsed.data.isFeatured ?? false,
      })
      .returning();
    res.status(201).json({ category: created });
  } catch (error) {
    console.error('Create category error:', error);
    res.status(500).json({ error: 'Erro ao criar categoria (verifique se o nome já existe).' });
  }
});

app.patch('/api/admin/categories/:id', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params['id']);
    const parsed = categoryBodySchema.partial().safeParse(req.body);
    if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
      res.status(400).json({ error: 'Dados inválidos.' });
      return;
    }
    const [updated] = await db
      .update(categories)
      .set(parsed.data)
      .where(eq(categories.id, id))
      .returning();
    res.json({ category: updated });
  } catch (error) {
    console.error('Update category error:', error);
    res.status(500).json({ error: 'Erro ao atualizar categoria.' });
  }
});

app.delete('/api/admin/categories/:id', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params['id']);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'ID inválido.' });
      return;
    }
    await db.delete(categories).where(eq(categories.id, id));
    res.json({ ok: true });
  } catch (error) {
    console.error('Delete category error:', error);
    res.status(500).json({ error: 'Erro ao eliminar categoria.' });
  }
});

// Admin Orders
app.get('/api/admin/orders', requireAuth, requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const rows = await db.select().from(orders).orderBy(desc(orders.createdAt));
    const orderIds = rows.map((o) => o.id);
    const itemsRows =
      orderIds.length > 0
        ? await db.select().from(orderItems).where(inArray(orderItems.orderId, orderIds))
        : [];
    const itemsByOrder = new Map<number, typeof itemsRows>();
    for (const item of itemsRows) {
      const list = itemsByOrder.get(item.orderId) ?? [];
      list.push(item);
      itemsByOrder.set(item.orderId, list);
    }
    res.json({
      orders: rows.map((o) => ({ ...o, items: itemsByOrder.get(o.id) ?? [] })),
    });
  } catch (error) {
    console.error('Admin orders error:', error);
    res.status(500).json({ error: 'Erro ao listar encomendas.' });
  }
});

app.patch('/api/admin/orders/:id', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params['id']);
    const parsed = z
      .object({
        status: z.enum(['confirmada', 'em_preparacao', 'enviada', 'entregue', 'cancelada']).optional(),
        trackingCode: z.string().trim().max(60).optional(),
      })
      .safeParse(req.body);
    if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
      res.status(400).json({ error: 'Dados inválidos.' });
      return;
    }
    const [updated] = await db
      .update(orders)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(orders.id, id))
      .returning();
    res.json({ order: updated });
  } catch (error) {
    console.error('Update order error:', error);
    res.status(500).json({ error: 'Erro ao atualizar encomenda.' });
  }
});

// Admin Customers
app.get('/api/admin/customers', requireAuth, requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const allUsers = await db.select().from(users).orderBy(desc(users.createdAt));
    const orderStats = await db
      .select({
        userId: orders.userId,
        orderCount: sql<number>`count(*)::int`,
        spentCents: sql<number>`coalesce(sum(${orders.totalCents}), 0)::int`,
      })
      .from(orders)
      .where(sql`${orders.userId} is not null and ${orders.status} <> 'cancelada'`)
      .groupBy(orders.userId);
    const statsMap = new Map(orderStats.map((s) => [s.userId, s]));

    res.json({
      customers: allUsers.map((u) => ({
        id: u.id,
        uid: u.uid,
        email: u.email,
        fullName: u.fullName,
        phone: u.phone,
        role: u.role,
        createdAt: u.createdAt,
        orderCount: statsMap.get(u.id)?.orderCount ?? 0,
        spentCents: statsMap.get(u.id)?.spentCents ?? 0,
      })),
    });
  } catch (error) {
    console.error('Admin customers error:', error);
    res.status(500).json({ error: 'Erro ao listar clientes.' });
  }
});

app.patch('/api/admin/customers/:id/role', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params['id']);
    const parsed = z.object({ role: z.enum(['customer', 'admin']) }).safeParse(req.body);
    if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
      res.status(400).json({ error: 'Dados inválidos.' });
      return;
    }
    const [updated] = await db
      .update(users)
      .set({ role: parsed.data.role })
      .where(eq(users.id, id))
      .returning();
    res.json({ customer: updated });
  } catch (error) {
    console.error('Update customer role error:', error);
    res.status(500).json({ error: 'Erro ao atualizar permissões.' });
  }
});

// Admin Campaigns CRUD
app.get('/api/admin/campaigns', requireAuth, requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const rows = await db.select().from(campaigns).orderBy(asc(campaigns.sortOrder), desc(campaigns.createdAt));
    res.json({ campaigns: rows });
  } catch (error) {
    console.error('Admin campaigns error:', error);
    res.status(500).json({ error: 'Erro ao listar campanhas.' });
  }
});

app.post('/api/admin/campaigns', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const parsed = campaignBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Dados de campanha inválidos.' });
      return;
    }
    const [created] = await db.insert(campaigns).values(parsed.data).returning();
    res.status(201).json({ campaign: created });
  } catch (error) {
    console.error('Create campaign error:', error);
    res.status(500).json({ error: 'Erro ao criar campanha.' });
  }
});

app.patch('/api/admin/campaigns/:id', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params['id']);
    const parsed = campaignBodySchema.partial().safeParse(req.body);
    if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
      res.status(400).json({ error: 'Dados inválidos.' });
      return;
    }
    const [updated] = await db.update(campaigns).set(parsed.data).where(eq(campaigns.id, id)).returning();
    res.json({ campaign: updated });
  } catch (error) {
    console.error('Update campaign error:', error);
    res.status(500).json({ error: 'Erro ao atualizar campanha.' });
  }
});

app.delete('/api/admin/campaigns/:id', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params['id']);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'ID inválido.' });
      return;
    }
    await db.delete(campaigns).where(eq(campaigns.id, id));
    res.json({ ok: true });
  } catch (error) {
    console.error('Delete campaign error:', error);
    res.status(500).json({ error: 'Erro ao remover campanha.' });
  }
});

// Admin Discount Codes CRUD
app.get('/api/admin/discounts', requireAuth, requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const rows = await db.select().from(discountCodes).orderBy(desc(discountCodes.createdAt));
    res.json({ discounts: rows });
  } catch (error) {
    console.error('Admin discounts error:', error);
    res.status(500).json({ error: 'Erro ao listar códigos de desconto.' });
  }
});

app.post('/api/admin/discounts', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const parsed = discountBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Dados do código de desconto inválidos.' });
      return;
    }
    const [created] = await db
      .insert(discountCodes)
      .values({
        code: parsed.data.code,
        discountPercent: parsed.data.discountPercent,
        minOrderCents: parsed.data.minOrderCents ?? 0,
        maxUses: parsed.data.maxUses ?? null,
        isActive: parsed.data.isActive ?? true,
        expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null,
      })
      .returning();
    res.status(201).json({ discount: created });
  } catch (error) {
    console.error('Create discount error:', error);
    res.status(500).json({ error: 'Erro ao criar código (verifique se já existe).' });
  }
});

app.patch('/api/admin/discounts/:id', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params['id']);
    const parsed = discountBodySchema.partial().safeParse(req.body);
    if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
      res.status(400).json({ error: 'Dados inválidos.' });
      return;
    }
    const [updated] = await db
      .update(discountCodes)
      .set({
        ...parsed.data,
        expiresAt:
          parsed.data.expiresAt === undefined
            ? undefined
            : parsed.data.expiresAt
              ? new Date(parsed.data.expiresAt)
              : null,
      })
      .where(eq(discountCodes.id, id))
      .returning();
    res.json({ discount: updated });
  } catch (error) {
    console.error('Update discount error:', error);
    res.status(500).json({ error: 'Erro ao atualizar código.' });
  }
});

app.delete('/api/admin/discounts/:id', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params['id']);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'ID inválido.' });
      return;
    }
    await db.delete(discountCodes).where(eq(discountCodes.id, id));
    res.json({ ok: true });
  } catch (error) {
    console.error('Delete discount error:', error);
    res.status(500).json({ error: 'Erro ao remover código.' });
  }
});

// Unknown API route handler
app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'Endpoint não encontrado.' });
});

// Global error handler (avoids leaking internal stack traces)
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Unhandled API error:', err);
  if (!res.headersSent) {
    res.status(500).json({ error: 'Ocorreu um erro inesperado no servidor.' });
  }
});

export default app;
