var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// src/server-app.ts
import crypto3 from "crypto";
import fs2 from "fs";
import os from "os";
import path2 from "path";
import dotenv from "dotenv";
import express from "express";
import { and, asc, desc, eq as eq3, ilike, inArray, or, sql as sql2 } from "drizzle-orm";
import { z } from "zod";

// src/db/index.ts
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

// src/db/schema.ts
var schema_exports = {};
__export(schema_exports, {
  addresses: () => addresses,
  adminAuthSettings: () => adminAuthSettings,
  campaigns: () => campaigns,
  categories: () => categories,
  discountCodes: () => discountCodes,
  newsletterSubscribers: () => newsletterSubscribers,
  orderItems: () => orderItems,
  orders: () => orders,
  products: () => products,
  users: () => users,
  wishlists: () => wishlists
});
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex
} from "drizzle-orm/pg-core";
var users = pgTable("users", {
  id: serial("id").primaryKey(),
  uid: text("uid").notNull().unique(),
  email: text("email").notNull(),
  fullName: text("full_name").default(""),
  phone: text("phone").default(""),
  role: text("role").notNull().default("customer"),
  // 'customer' | 'admin'
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var addresses = pgTable("addresses", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  label: text("label").notNull().default("Casa"),
  recipientName: text("recipient_name").notNull(),
  street: text("street").notNull(),
  city: text("city").notNull(),
  postalCode: text("postal_code").notNull(),
  country: text("country").notNull().default("Portugal"),
  phone: text("phone").notNull().default(""),
  isDefault: boolean("is_default").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").default(""),
  imageUrl: text("image_url").default(""),
  sortOrder: integer("sort_order").notNull().default(0),
  isFeatured: boolean("is_featured").notNull().default(false)
});
var products = pgTable("products", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  categoryId: integer("category_id").references(() => categories.id, { onDelete: "set null" }),
  priceCents: integer("price_cents").notNull(),
  promoPriceCents: integer("promo_price_cents"),
  stock: integer("stock").notNull().default(0),
  sizes: jsonb("sizes").$type().notNull().default([]),
  colors: jsonb("colors").$type().notNull().default([]),
  images: jsonb("images").$type().notNull().default([]),
  isNew: boolean("is_new").notNull().default(false),
  isBestseller: boolean("is_bestseller").notNull().default(false),
  isFeatured: boolean("is_featured").notNull().default(false),
  collectionTag: text("collection_tag").default("Ess\xEAncia"),
  careNotes: text("care_notes").default("Lavar a frio com sab\xE3o neutro. Passar do avesso em temperatura suave."),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});
var wishlists = pgTable(
  "wishlists",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
    productId: integer("product_id").references(() => products.id, { onDelete: "cascade" }).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull()
  },
  (table) => [uniqueIndex("wishlists_user_product_idx").on(table.userId, table.productId)]
);
var campaigns = pgTable("campaigns", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  subtitle: text("subtitle").default(""),
  ctaLabel: text("cta_label").notNull().default("Descobrir cole\xE7\xE3o"),
  ctaCategorySlug: text("cta_category_slug").default(""),
  imageUrl: text("image_url").default(""),
  badgeText: text("badge_text").default("Edi\xE7\xE3o Limitada"),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var discountCodes = pgTable("discount_codes", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  discountPercent: integer("discount_percent").notNull(),
  minOrderCents: integer("min_order_cents").notNull().default(0),
  maxUses: integer("max_uses"),
  usedCount: integer("used_count").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  orderNumber: text("order_number").notNull().unique(),
  userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
  customerEmail: text("customer_email").notNull(),
  customerName: text("customer_name").notNull(),
  customerPhone: text("customer_phone").default(""),
  shippingAddress: jsonb("shipping_address").$type().notNull(),
  deliveryMethod: text("delivery_method").notNull().default("normal"),
  paymentMethod: text("payment_method").notNull().default("mbway"),
  discountCode: text("discount_code"),
  subtotalCents: integer("subtotal_cents").notNull(),
  discountCents: integer("discount_cents").notNull().default(0),
  shippingCents: integer("shipping_cents").notNull().default(0),
  totalCents: integer("total_cents").notNull(),
  status: text("status").notNull().default("confirmada"),
  // confirmada | em_preparacao | enviada | entregue | cancelada
  trackingCode: text("tracking_code").default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});
var orderItems = pgTable("order_items", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").references(() => orders.id, { onDelete: "cascade" }).notNull(),
  productId: integer("product_id").references(() => products.id, { onDelete: "set null" }),
  productName: text("product_name").notNull(),
  productImage: text("product_image").default(""),
  size: text("size").notNull(),
  color: text("color").notNull(),
  quantity: integer("quantity").notNull(),
  unitPriceCents: integer("unit_price_cents").notNull()
});
var newsletterSubscribers = pgTable("newsletter_subscribers", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var adminAuthSettings = pgTable("admin_auth_settings", {
  id: serial("id").primaryKey(),
  phone: text("phone").notNull(),
  passwordHash: text("password_hash").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});

// src/db/index.ts
var createPool = () => {
  if (!global._postgresPool) {
    global._postgresPool = new Pool({
      host: process.env["SQL_HOST"],
      port: process.env["SQL_PORT"] ? Number(process.env["SQL_PORT"]) : void 0,
      user: process.env["SQL_USER"],
      password: process.env["SQL_PASSWORD"],
      database: process.env["SQL_DB_NAME"],
      ssl: process.env["SQL_SSL"] === "true" ? { rejectUnauthorized: false } : void 0,
      max: 10,
      idleTimeoutMillis: 3e4,
      connectionTimeoutMillis: 15e3
    });
    global._postgresPool.on("error", (err) => {
      console.error("Unexpected error on idle SQL pool client:", err);
    });
  }
  return global._postgresPool;
};
var pool = createPool();
var db = drizzle(pool, { schema: schema_exports });

// src/db/catalog-defaults.ts
var IMG = {
  vestidoFloral: "/assets/aistudio/Fineza_f48ca4f2.jpeg",
  conjuntoCamadas: "/assets/aistudio/ff_85282e7e.jpeg",
  conjuntoBrancoPreto: "/assets/aistudio/Fnz_a24024e7.jpeg",
  topsMangaComprida: "/assets/aistudio/Finezap_7d890a1a.jpeg",
  saiasCetim: "/assets/aistudio/saias_90de76b4.jpeg"
};
var SEED_CATEGORIES = [
  { slug: "vestidos", name: "Vestidos", description: "Vestidos rodados florais e silhuetas marcantes para ocasi\xF5es especiais.", imageUrl: IMG.vestidoFloral, sortOrder: 1, isFeatured: true },
  { slug: "conjuntos", name: "Conjuntos", description: "Conjuntos coordenados modernos com cortes femininos e elegantes.", imageUrl: IMG.conjuntoCamadas, sortOrder: 2, isFeatured: true },
  { slug: "roupa-elegante", name: "Roupa elegante", description: "Pe\xE7as sofisticadas com acabamentos de destaque para eventos e noites.", imageUrl: IMG.conjuntoBrancoPreto, sortOrder: 3, isFeatured: true },
  { slug: "tops", name: "Tops", description: "Essenciais vers\xE1teis de manga comprida em tons neutros e suaves.", imageUrl: IMG.topsMangaComprida, sortOrder: 4, isFeatured: true },
  { slug: "saias", name: "Saias", description: "Saias midi em cetim luminoso dispon\xEDveis numa paleta exclusiva de cores.", imageUrl: IMG.saiasCetim, sortOrder: 5, isFeatured: true },
  { slug: "blazers", name: "Blazers", description: "Estrutura impec\xE1vel com detalhes refinados.", imageUrl: IMG.conjuntoBrancoPreto, sortOrder: 6, isFeatured: false },
  { slug: "bolsas", name: "Bolsas", description: "Carteiras e malas femininas selecionadas.", imageUrl: IMG.conjuntoBrancoPreto, sortOrder: 7, isFeatured: false },
  { slug: "calcado", name: "Cal\xE7ado", description: "Sand\xE1lias e saltos finos para completar o visual.", imageUrl: IMG.conjuntoCamadas, sortOrder: 8, isFeatured: false },
  { slug: "blusas", name: "Blusas", description: "Tecidos leves com caimento feminino suave.", imageUrl: IMG.topsMangaComprida, sortOrder: 9, isFeatured: false },
  { slug: "camisas", name: "Camisas", description: "Cl\xE1ssicos intemporais reinterpretados.", imageUrl: IMG.topsMangaComprida, sortOrder: 10, isFeatured: false },
  { slug: "t-shirts", name: "T-shirts", description: "B\xE1sicos de corte limpo e conforto di\xE1rio.", imageUrl: IMG.topsMangaComprida, sortOrder: 11, isFeatured: false },
  { slug: "calcas", name: "Cal\xE7as", description: "Cintura alta e fluidez elegante.", imageUrl: IMG.saiasCetim, sortOrder: 12, isFeatured: false },
  { slug: "jeans", name: "Jeans", description: "Denim refinado com modelagem feminina.", imageUrl: IMG.topsMangaComprida, sortOrder: 13, isFeatured: false },
  { slug: "macacoes", name: "Macac\xF5es", description: "Eleg\xE2ncia numa \xFAnica pe\xE7a com detalhe cintado.", imageUrl: IMG.vestidoFloral, sortOrder: 14, isFeatured: false },
  { slug: "casacos", name: "Casacos", description: "Sobretudos e casacos curtos de acabamento premium.", imageUrl: IMG.conjuntoBrancoPreto, sortOrder: 15, isFeatured: false },
  { slug: "roupa-casual", name: "Roupa casual", description: "Descontra\xE7\xE3o sofisticada para o dia a dia.", imageUrl: IMG.conjuntoCamadas, sortOrder: 16, isFeatured: false },
  { slug: "acessorios", name: "Acess\xF3rios", description: "Detalhes que completam a assinatura de cada look.", imageUrl: IMG.conjuntoBrancoPreto, sortOrder: 17, isFeatured: false }
];
var SEED_PRODUCTS = [
  {
    slug: "vestido-floral-riscas-gm",
    name: "Vestido Floral \xE0s Riscas",
    description: "Vestido rodado elegante com corpete estruturado, decote frente \xFAnica com abertura delicada em V e estampa floral sobre riscas verticais. Dispon\xEDvel nas vers\xF5es rosa com flores e verde lima com flores azuis.",
    categorySlug: "vestidos",
    priceCents: 45e5,
    promoPriceCents: 38e5,
    stock: 12,
    sizes: ["XS", "S", "M", "L", "XL"],
    colors: [
      { name: "Rosa Floral", hex: "#D98AB3" },
      { name: "Verde Lima Floral", hex: "#A8BD52" }
    ],
    images: [IMG.vestidoFloral],
    isNew: true,
    isBestseller: true,
    isFeatured: true,
    collectionTag: "Destaque GM",
    careNotes: "Lavar a frio com sab\xE3o neutro. Engomar suavemente pelo avesso."
  },
  {
    slug: "conjunto-top-saia-camadas",
    name: "Conjunto Top & Saia em Camadas",
    description: "Conjunto vibrante e feminino composto por top curto de al\xE7as largas franzidas e saia comprida volumosa em camadas fluidas. Ideal para dias de sol, passeios e celebra\xE7\xF5es ao ar livre.",
    categorySlug: "conjuntos",
    priceCents: 36e5,
    promoPriceCents: null,
    stock: 14,
    sizes: ["XS", "S", "M", "L"],
    colors: [
      { name: "Azul Celeste", hex: "#6EA8E5" },
      { name: "Vermelho Intenso", hex: "#C81D25" }
    ],
    images: [IMG.conjuntoCamadas],
    isNew: true,
    isBestseller: true,
    isFeatured: true,
    collectionTag: "Cole\xE7\xE3o Sol",
    careNotes: "Lavar a 30\xB0C em ciclo suave. Secar \xE0 sombra."
  },
  {
    slug: "conjunto-elegance-pesponto",
    name: "Conjunto Elegance Branco & Preto",
    description: "Conjunto sofisticado de duas pe\xE7as em malha canelada encorpada branca com pesponto preto contrastante, bolsos frontais com lapela e bot\xF5es met\xE1licos. Corte ajustado que valoriza a silhueta.",
    categorySlug: "roupa-elegante",
    priceCents: 42e5,
    promoPriceCents: 35e5,
    stock: 9,
    sizes: ["XS", "S", "M", "L"],
    colors: [{ name: "Branco com Preto", hex: "#F6F5F2" }],
    images: [IMG.conjuntoBrancoPreto],
    isNew: true,
    isBestseller: true,
    isFeatured: true,
    collectionTag: "Assinatura GM",
    careNotes: "Lavar delicadamente em \xE1gua fria com cores semelhantes."
  },
  {
    slug: "tops-manga-comprida-essencia",
    name: "Top Manga Comprida Ess\xEAncia",
    description: "Top ajustado de gola redonda e manga comprida em malha macia e confort\xE1vel. Pe\xE7a essencial e vers\xE1til para combinar com saias em cetim, jeans ou cal\xE7as de alfaiataria.",
    categorySlug: "tops",
    priceCents: 18e5,
    promoPriceCents: null,
    stock: 25,
    sizes: ["XS", "S", "M", "L", "XL"],
    colors: [
      { name: "Preto", hex: "#171515" },
      { name: "Branco", hex: "#FAF8F5" },
      { name: "Azul Beb\xE9", hex: "#B9D6F2" }
    ],
    images: [IMG.topsMangaComprida],
    isNew: true,
    isBestseller: true,
    isFeatured: true,
    collectionTag: "Essenciais",
    careNotes: "Lavar a 30\xB0C. N\xE3o usar lix\xEDvia."
  },
  {
    slug: "saia-midi-cetim-luminoso",
    name: "Saia Midi em Cetim Luminoso",
    description: "Saia midi cortada em vi\xE9s em cetim fluido de brilho sedoso e movimento impec\xE1vel. Dispon\xEDvel numa ampla paleta de cores para criar looks casuais ou sofisticados.",
    categorySlug: "saias",
    priceCents: 24e5,
    promoPriceCents: 195e4,
    stock: 20,
    sizes: ["XS", "S", "M", "L", "XL"],
    colors: [
      { name: "Preto", hex: "#171515" },
      { name: "Rosa Suave", hex: "#DFA5B2" },
      { name: "Verde Esmeralda", hex: "#0F4C4C" },
      { name: "Azul Marinho", hex: "#1B2D52" },
      { name: "Verde Oliva", hex: "#7D8B52" },
      { name: "Vinho", hex: "#5D1521" },
      { name: "Champagne", hex: "#D8CCB8" },
      { name: "Azul Celeste", hex: "#94B8DC" },
      { name: "Castanho", hex: "#432B1E" },
      { name: "Vermelho", hex: "#8F161B" }
    ],
    images: [IMG.saiasCetim],
    isNew: true,
    isBestseller: true,
    isFeatured: true,
    collectionTag: "Paleta Cetim",
    careNotes: "Passar suavemente a vapor pelo avesso."
  }
];
var SEED_CAMPAIGNS = [
  {
    title: "A Eleg\xE2ncia Come\xE7a em Ti",
    subtitle: "Descobre os nossos novos vestidos florais, conjuntos em camadas e saias midi em cetim luminoso \u2014 dispon\xEDveis em Angola.",
    ctaLabel: "Descobrir cole\xE7\xE3o",
    ctaCategorySlug: "vestidos",
    imageUrl: IMG.vestidoFloral,
    badgeText: "Nova Cole\xE7\xE3o",
    isActive: true,
    sortOrder: 1
  },
  {
    title: "Saias em Cetim & Conjuntos Chic",
    subtitle: "Pe\xE7as vers\xE1teis com caimento impec\xE1vel e cores vibrantes para real\xE7ar a tua presen\xE7a em qualquer ocasi\xE3o.",
    ctaLabel: "Ver saias em cetim",
    ctaCategorySlug: "saias",
    imageUrl: IMG.saiasCetim,
    badgeText: "Destaque da Boutique",
    isActive: true,
    sortOrder: 2
  }
];
var SEED_DISCOUNTS = [
  { code: "GM10", discountPercent: 10, minOrderCents: 0, maxUses: 500, isActive: true },
  { code: "ELEGANCIA15", discountPercent: 15, minOrderCents: 8e6, maxUses: 200, isActive: true },
  { code: "BEMVINDA20", discountPercent: 20, minOrderCents: 12e6, maxUses: 100, isActive: true }
];
function buildFallbackStorefront() {
  const categories2 = SEED_CATEGORIES.map((c, idx) => ({
    id: idx + 1,
    slug: c.slug,
    name: c.name,
    description: c.description,
    imageUrl: c.imageUrl,
    sortOrder: c.sortOrder,
    isFeatured: c.isFeatured,
    productCount: SEED_PRODUCTS.filter((p) => p.categorySlug === c.slug).length
  }));
  const catBySlug = new Map(categories2.map((c) => [c.slug, c]));
  const products2 = SEED_PRODUCTS.map((p, idx) => {
    const cat = catBySlug.get(p.categorySlug);
    return {
      id: idx + 1,
      slug: p.slug,
      name: p.name,
      description: p.description,
      categoryId: cat?.id ?? null,
      categoryName: cat?.name ?? null,
      categorySlug: cat?.slug ?? null,
      priceCents: p.priceCents,
      promoPriceCents: p.promoPriceCents,
      stock: p.stock,
      sizes: p.sizes,
      colors: p.colors,
      images: p.images,
      isNew: p.isNew,
      isBestseller: p.isBestseller,
      isFeatured: p.isFeatured,
      collectionTag: p.collectionTag,
      careNotes: p.careNotes,
      isActive: true
    };
  });
  const campaigns2 = SEED_CAMPAIGNS.map((c, idx) => ({
    id: idx + 1,
    title: c.title,
    subtitle: c.subtitle,
    ctaLabel: c.ctaLabel,
    ctaCategorySlug: c.ctaCategorySlug,
    imageUrl: c.imageUrl,
    badgeText: c.badgeText,
    isActive: c.isActive,
    sortOrder: c.sortOrder
  }));
  return { categories: categories2, campaigns: campaigns2, products: products2 };
}

// src/db/seed.ts
import { eq, sql } from "drizzle-orm";
async function ensureSeedData() {
  try {
    const existingCats = await db.select({ count: sql`count(*)::int` }).from(categories);
    if ((existingCats[0]?.count ?? 0) === 0) {
      for (const cat of SEED_CATEGORIES) {
        await db.insert(categories).values(cat).onConflictDoNothing({ target: categories.slug });
      }
    }
    const existingProds = await db.select({ count: sql`count(*)::int` }).from(products);
    if ((existingProds[0]?.count ?? 0) === 0) {
      const allCats = await db.select().from(categories);
      const catIdBySlug = new Map(allCats.map((c) => [c.slug, c.id]));
      for (const p of SEED_PRODUCTS) {
        const categoryId = catIdBySlug.get(p.categorySlug) ?? null;
        await db.insert(products).values({
          slug: p.slug,
          name: p.name,
          description: p.description,
          categoryId,
          priceCents: p.priceCents,
          promoPriceCents: p.promoPriceCents,
          stock: p.stock,
          sizes: p.sizes,
          colors: p.colors,
          images: p.images,
          isNew: p.isNew,
          isBestseller: p.isBestseller,
          isFeatured: p.isFeatured,
          collectionTag: p.collectionTag,
          careNotes: p.careNotes,
          isActive: true
        }).onConflictDoNothing({ target: products.slug });
      }
    }
    const existingCampaigns = await db.select({ count: sql`count(*)::int` }).from(campaigns);
    if ((existingCampaigns[0]?.count ?? 0) === 0) {
      for (const c of SEED_CAMPAIGNS) {
        await db.insert(campaigns).values(c);
      }
    }
    const existingDiscounts = await db.select({ count: sql`count(*)::int` }).from(discountCodes);
    if ((existingDiscounts[0]?.count ?? 0) === 0) {
      for (const d of SEED_DISCOUNTS) {
        await db.insert(discountCodes).values(d).onConflictDoNothing({ target: discountCodes.code });
      }
    }
  } catch (err) {
    console.error("Seed check error:", err);
  }
}

// src/lib/admin-auth.ts
import crypto from "crypto";
var cachedEphemeralSecret = null;
function resolveSessionSecret() {
  const explicit = process.env["SESSION_SECRET"]?.trim();
  if (explicit) return explicit;
  const envPass = process.env["ADMIN_PASSWORD"]?.trim();
  if (envPass) {
    const envPhone = process.env["ADMIN_PHONE"]?.trim() || "";
    return crypto.createHash("sha256").update(`${envPhone}:${envPass}:gm-fashion-admin-session`).digest("hex");
  }
  if (!cachedEphemeralSecret) {
    cachedEphemeralSecret = crypto.randomBytes(32).toString("hex");
  }
  return cachedEphemeralSecret;
}
var TOKEN_TTL_MS = 24 * 60 * 60 * 1e3;
function normalizeAngolaPhone(input) {
  const digits = input.replace(/\D/g, "");
  if (digits.startsWith("244") && digits.length >= 12) {
    return digits.slice(3);
  }
  return digits;
}
function hashPasswordScrypt(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}
function verifyPasswordScrypt(password, storedHash) {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const keyBuf = Buffer.from(keyHex, "hex");
    if (derived.length !== keyBuf.length) return false;
    return crypto.timingSafeEqual(derived, keyBuf);
  } catch {
    return false;
  }
}
function verifyPlaintextConstantTime(input, expected) {
  const hashA = crypto.createHash("sha256").update(input).digest();
  const hashB = crypto.createHash("sha256").update(expected).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}
function signAdminToken(phone) {
  const payload = {
    role: "admin",
    phone: normalizeAngolaPhone(phone),
    exp: Date.now() + TOKEN_TTL_MS
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", resolveSessionSecret()).update(encoded).digest("base64url");
  return `adm.${encoded}.${sig}`;
}
function verifyAdminToken(token) {
  if (!token.startsWith("adm.")) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [, encoded, sig] = parts;
  if (!encoded || !sig) return null;
  try {
    const expectedSig = crypto.createHmac("sha256", resolveSessionSecret()).update(encoded).digest("base64url");
    const a = Buffer.from(sig, "utf8");
    const b = Buffer.from(expectedSig, "utf8");
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    );
    if (payload.role !== "admin" || typeof payload.exp !== "number" || payload.exp < Date.now()) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

// src/lib/firebase-admin.ts
import crypto2 from "crypto";
import fs from "fs";
import path from "path";
var GOOGLE_CERTS_URL = "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";
var CLOCK_SKEW_SECONDS = 300;
function resolveProjectId() {
  const fromEnv = process.env["FIREBASE_PROJECT_ID"]?.trim() || process.env["VITE_FIREBASE_PROJECT_ID"]?.trim();
  if (fromEnv) return fromEnv;
  const candidates = [
    new URL("../../firebase-applet-config.json", import.meta.url),
    path.resolve(process.cwd(), "firebase-applet-config.json")
  ];
  for (const candidate of candidates) {
    try {
      const raw = fs.readFileSync(candidate, "utf8");
      const parsed = JSON.parse(raw);
      if (parsed.projectId) return parsed.projectId;
    } catch {
    }
  }
  return void 0;
}
var projectId = resolveProjectId();
var cachedCerts = null;
var cachedCertsExpiresAt = 0;
function parseMaxAgeSeconds(cacheControl) {
  if (!cacheControl) return 3600;
  const match = /max-age=(\d+)/i.exec(cacheControl);
  if (!match) return 3600;
  const parsed = Number(match[1]);
  return Number.isFinite(parsed) && parsed > 0 ? Math.min(parsed, 86400) : 3600;
}
async function getGooglePublicCerts(forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && cachedCerts && now < cachedCertsExpiresAt) {
    return cachedCerts;
  }
  const response = await fetch(GOOGLE_CERTS_URL);
  if (!response.ok) {
    throw new Error(`Falha ao obter certificados p\xFAblicos Firebase (HTTP ${response.status}).`);
  }
  const certs = await response.json();
  const maxAgeSeconds = parseMaxAgeSeconds(response.headers.get("cache-control"));
  cachedCerts = certs;
  cachedCertsExpiresAt = now + maxAgeSeconds * 1e3;
  return certs;
}
function decodeBase64UrlJson(segment) {
  const json = Buffer.from(segment, "base64url").toString("utf8");
  return JSON.parse(json);
}
async function verifyFirebaseIdToken(idToken) {
  if (!projectId) {
    throw new Error("FIREBASE_PROJECT_ID n\xE3o configurado.");
  }
  const parts = idToken.split(".");
  if (parts.length !== 3) {
    throw new Error("Token Firebase inv\xE1lido.");
  }
  const [headerB64, payloadB64, signatureB64] = parts;
  if (!headerB64 || !payloadB64 || !signatureB64) {
    throw new Error("Token Firebase incompleto.");
  }
  const header = decodeBase64UrlJson(headerB64);
  if (header.alg !== "RS256" || typeof header.kid !== "string" || !header.kid) {
    throw new Error("Cabe\xE7alho de token Firebase inv\xE1lido.");
  }
  let certs = await getGooglePublicCerts(false);
  let pem = certs[header.kid];
  if (!pem) {
    certs = await getGooglePublicCerts(true);
    pem = certs[header.kid];
  }
  if (!pem) {
    throw new Error("Chave p\xFAblica Firebase n\xE3o encontrada para este token.");
  }
  const verifier = crypto2.createVerify("RSA-SHA256");
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();
  const signature = Buffer.from(signatureB64, "base64url");
  const validSignature = verifier.verify(pem, signature);
  if (!validSignature) {
    throw new Error("Assinatura do token Firebase inv\xE1lida.");
  }
  const payload = decodeBase64UrlJson(payloadB64);
  const nowSeconds = Math.floor(Date.now() / 1e3);
  const expectedIssuer = `https://securetoken.google.com/${projectId}`;
  const exp = typeof payload["exp"] === "number" ? payload["exp"] : 0;
  const iat = typeof payload["iat"] === "number" ? payload["iat"] : 0;
  const authTime = typeof payload["auth_time"] === "number" ? payload["auth_time"] : iat;
  const aud = typeof payload["aud"] === "string" ? payload["aud"] : "";
  const iss = typeof payload["iss"] === "string" ? payload["iss"] : "";
  const sub = typeof payload["sub"] === "string" ? payload["sub"] : "";
  if (exp <= nowSeconds - CLOCK_SKEW_SECONDS) {
    throw new Error("Token Firebase expirado.");
  }
  if (iat > nowSeconds + CLOCK_SKEW_SECONDS) {
    throw new Error("Token Firebase emitido no futuro.");
  }
  if (authTime > nowSeconds + CLOCK_SKEW_SECONDS) {
    throw new Error("Hora de autentica\xE7\xE3o inv\xE1lida.");
  }
  if (aud !== projectId) {
    throw new Error("Audi\xEAncia do token Firebase inv\xE1lida.");
  }
  if (iss !== expectedIssuer) {
    throw new Error("Emissor do token Firebase inv\xE1lido.");
  }
  if (!sub || sub.length > 128) {
    throw new Error("Identificador de utilizador Firebase inv\xE1lido.");
  }
  return {
    ...payload,
    uid: sub,
    sub,
    aud,
    iss,
    exp,
    iat,
    auth_time: authTime,
    email: typeof payload["email"] === "string" ? payload["email"] : void 0,
    email_verified: typeof payload["email_verified"] === "boolean" ? payload["email_verified"] : void 0,
    name: typeof payload["name"] === "string" ? payload["name"] : void 0,
    picture: typeof payload["picture"] === "string" ? payload["picture"] : void 0
  };
}
var adminAuth = {
  verifyIdToken: verifyFirebaseIdToken
};

// src/db/users.ts
import { eq as eq2 } from "drizzle-orm";
async function getOrCreateUser(uid, email, displayName) {
  try {
    const existing = await db.select().from(users).where(eq2(users.uid, uid)).limit(1);
    const adminEnvEmail = process.env["ADMIN_EMAIL"]?.trim().toLowerCase();
    const normalizedEmail = email.trim().toLowerCase();
    const matchesEnvAdmin = Boolean(adminEnvEmail && normalizedEmail === adminEnvEmail);
    if (existing[0]) {
      const user = existing[0];
      if (matchesEnvAdmin && user.role !== "admin") {
        const [promoted] = await db.update(users).set({ role: "admin", email }).where(eq2(users.uid, uid)).returning();
        return promoted;
      }
      if (email && user.email !== email) {
        const [updated] = await db.update(users).set({ email }).where(eq2(users.uid, uid)).returning();
        return updated;
      }
      return user;
    }
    const assignedRole = matchesEnvAdmin ? "admin" : "customer";
    const [created] = await db.insert(users).values({
      uid,
      email,
      fullName: displayName ?? "",
      role: assignedRole
    }).onConflictDoUpdate({
      target: users.uid,
      set: { email }
    }).returning();
    return created;
  } catch (error) {
    console.error("Database user upsert failed:", error);
    throw new Error("N\xE3o foi poss\xEDvel sincronizar a conta neste momento.", { cause: error });
  }
}

// src/middleware/auth.ts
var requireAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "Sess\xE3o necess\xE1ria. Por favor inicie sess\xE3o." });
    return;
  }
  const token = authHeader.slice("Bearer ".length).trim();
  if (!token) {
    res.status(401).json({ error: "Token inv\xE1lido." });
    return;
  }
  if (token.startsWith("adm.")) {
    const adminPayload = verifyAdminToken(token);
    if (adminPayload) {
      req.isPhoneAdmin = true;
      req.adminPhone = adminPayload.phone;
      next();
      return;
    }
    res.status(401).json({ error: "Sess\xE3o administrativa expirada. Entre novamente." });
    return;
  }
  const hasDb = Boolean(process.env["SQL_HOST"]?.trim() && process.env["SQL_DB_NAME"]?.trim());
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;
    if (!hasDb) {
      res.status(503).json({
        error: "A base de dados de clientes ainda n\xE3o est\xE1 ligada neste servidor."
      });
      return;
    }
    const dbUser = await getOrCreateUser(
      decoded.uid,
      decoded.email ?? "",
      typeof decoded.name === "string" ? decoded.name : void 0
    );
    req.dbUser = dbUser;
    next();
  } catch (error) {
    console.error("Error verifying Firebase ID token:", error);
    res.status(401).json({ error: "Sess\xE3o expirada ou inv\xE1lida. Inicie sess\xE3o novamente." });
  }
};
var optionalAuth = async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    next();
    return;
  }
  const token = authHeader.slice("Bearer ".length).trim();
  if (!token || token.startsWith("adm.")) {
    next();
    return;
  }
  const hasDb = Boolean(process.env["SQL_HOST"]?.trim() && process.env["SQL_DB_NAME"]?.trim());
  if (!hasDb) {
    next();
    return;
  }
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;
    req.dbUser = await getOrCreateUser(
      decoded.uid,
      decoded.email ?? "",
      typeof decoded.name === "string" ? decoded.name : void 0
    );
  } catch {
  }
  next();
};
var requireAdmin = async (req, res, next) => {
  if (req.isPhoneAdmin) {
    next();
    return;
  }
  if (!req.dbUser) {
    res.status(401).json({ error: "Autentica\xE7\xE3o necess\xE1ria." });
    return;
  }
  if (req.dbUser.role !== "admin") {
    res.status(403).json({ error: "Acesso restrito \xE0 administra\xE7\xE3o da GM FASHION." });
    return;
  }
  next();
};

// src/server-app.ts
if (!process.env["VERCEL"]) {
  dotenv.config();
}
var app = express();
app.set("trust proxy", 1);
var UPLOADS_DIR = process.env["VERCEL"] ? path2.resolve(os.tmpdir(), "gm-fashion-uploads") : path2.resolve(process.cwd(), "uploads");
function ensureUploadsDir() {
  if (!fs2.existsSync(UPLOADS_DIR)) {
    fs2.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  return UPLOADS_DIR;
}
app.use(express.json({ limit: "5mb" }));
function hasDatabaseConfig() {
  return Boolean(process.env["SQL_HOST"]?.trim() && process.env["SQL_DB_NAME"]?.trim());
}
function filterFallbackProducts(req, fallback) {
  const q = typeof req.query["q"] === "string" ? req.query["q"].trim().toLowerCase() : "";
  const categorySlug = typeof req.query["category"] === "string" ? req.query["category"].trim() : "";
  const sizeFilter = typeof req.query["size"] === "string" ? req.query["size"].trim() : "";
  const colorFilter = typeof req.query["color"] === "string" ? req.query["color"].trim().toLowerCase() : "";
  const collection = typeof req.query["collection"] === "string" ? req.query["collection"].trim() : "";
  const minPrice = req.query["minPrice"] ? Number(req.query["minPrice"]) : null;
  const maxPrice = req.query["maxPrice"] ? Number(req.query["maxPrice"]) : null;
  const inStock = req.query["inStock"] === "true";
  const onlyPromo = req.query["promo"] === "true";
  const sort = typeof req.query["sort"] === "string" ? req.query["sort"] : "featured";
  let filtered = [...fallback.products];
  if (categorySlug && categorySlug !== "todos" && categorySlug !== "novidades" && categorySlug !== "mais-vendidos" && categorySlug !== "promocoes") {
    filtered = filtered.filter((p) => p.categorySlug === categorySlug);
  }
  if (categorySlug === "novidades" || collection === "novidades") {
    filtered = filtered.filter((p) => p.isNew);
  }
  if (categorySlug === "mais-vendidos" || collection === "mais-vendidos") {
    filtered = filtered.filter((p) => p.isBestseller);
  }
  if (categorySlug === "promocoes" || onlyPromo) {
    filtered = filtered.filter((p) => p.promoPriceCents !== null);
  }
  if (q) {
    filtered = filtered.filter(
      (p) => `${p.name} ${p.description} ${p.collectionTag ?? ""}`.toLowerCase().includes(q)
    );
  }
  if (inStock) {
    filtered = filtered.filter((p) => p.stock > 0);
  }
  if (sizeFilter) {
    filtered = filtered.filter((p) => p.sizes.includes(sizeFilter));
  }
  if (colorFilter) {
    filtered = filtered.filter(
      (p) => p.colors.some((c) => c.name.toLowerCase().includes(colorFilter))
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
  if (sort === "price_asc") {
    filtered.sort((a, b) => (a.promoPriceCents ?? a.priceCents) - (b.promoPriceCents ?? b.priceCents));
  } else if (sort === "price_desc") {
    filtered.sort((a, b) => (b.promoPriceCents ?? b.priceCents) - (a.promoPriceCents ?? a.priceCents));
  } else if (sort === "newest") {
    filtered.sort((a, b) => Number(b.isNew) - Number(a.isNew) || b.id - a.id);
  } else if (sort === "bestseller") {
    filtered.sort((a, b) => Number(b.isBestseller) - Number(a.isBestseller) || b.id - a.id);
  } else {
    filtered.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || Number(b.isNew) - Number(a.isNew));
  }
  return filtered;
}
var seedPromise = null;
function ensureSeededOnce() {
  if (!seedPromise) {
    seedPromise = ensureSeedData().catch((err) => {
      console.error("Lazy seed error:", err);
      seedPromise = null;
    });
  }
  return seedPromise;
}
function isSafeMediaUrl(url) {
  const t = url.trim();
  return t.startsWith("/assets/") || t.startsWith("/src/") || t.startsWith("/api/uploads/") || t.startsWith("https://") || t.startsWith("http://");
}
function toSlug(input) {
  return input.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
var colorSchema = z.object({
  name: z.string().trim().min(1).max(60),
  hex: z.string().regex(/^#[0-9a-fA-F]{6}$/)
});
var safeUrlSchema = z.string().trim().refine(isSafeMediaUrl, {
  message: "URL de imagem inv\xE1lida."
});
var productBodySchema = z.object({
  name: z.string().trim().min(2).max(140),
  slug: z.string().trim().min(2).max(160).optional(),
  description: z.string().trim().min(4).max(2e3),
  categoryId: z.number().int().positive().nullable().optional(),
  priceCents: z.number().int().min(1e3).max(1e8),
  promoPriceCents: z.number().int().min(1e3).max(1e8).nullable().optional(),
  stock: z.number().int().min(0).max(1e5),
  sizes: z.array(z.string().trim().min(1).max(20)).min(1).max(20),
  colors: z.array(colorSchema).min(1).max(16),
  images: z.array(safeUrlSchema).min(1).max(12),
  isNew: z.boolean().optional(),
  isBestseller: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  collectionTag: z.string().trim().max(80).nullable().optional(),
  careNotes: z.string().trim().max(600).nullable().optional(),
  isActive: z.boolean().optional()
});
var categoryBodySchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().max(400).optional(),
  imageUrl: safeUrlSchema.optional().or(z.literal("")),
  sortOrder: z.number().int().min(0).max(999).optional(),
  isFeatured: z.boolean().optional()
});
var campaignBodySchema = z.object({
  title: z.string().trim().min(2).max(120),
  subtitle: z.string().trim().max(400).optional(),
  ctaLabel: z.string().trim().min(2).max(60).optional(),
  ctaCategorySlug: z.string().trim().max(100).optional(),
  imageUrl: safeUrlSchema.optional().or(z.literal("")),
  badgeText: z.string().trim().max(60).optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().min(0).max(999).optional()
});
var discountBodySchema = z.object({
  code: z.string().trim().min(2).max(32).transform((v) => v.toUpperCase()),
  discountPercent: z.number().int().min(1).max(90),
  minOrderCents: z.number().int().min(0).max(1e8).optional(),
  maxUses: z.number().int().positive().max(1e6).nullable().optional(),
  isActive: z.boolean().optional(),
  expiresAt: z.string().nullable().optional()
});
var addressBodySchema = z.object({
  label: z.string().trim().min(1).max(40).default("Casa"),
  recipientName: z.string().trim().min(2).max(120),
  street: z.string().trim().min(3).max(200),
  city: z.string().trim().min(2).max(100),
  postalCode: z.string().trim().max(60).default(""),
  country: z.string().trim().min(2).max(80).default("Angola"),
  phone: z.string().trim().max(40).default(""),
  isDefault: z.boolean().optional()
});
var createOrderSchema = z.object({
  customerName: z.string().trim().min(2).max(120),
  customerEmail: z.string().trim().email().max(160),
  customerPhone: z.string().trim().max(40).optional(),
  shippingAddress: z.object({
    recipientName: z.string().trim().min(2).max(120),
    street: z.string().trim().min(3).max(200),
    city: z.string().trim().min(2).max(100),
    postalCode: z.string().trim().max(60).default(""),
    country: z.string().trim().min(2).max(80).default("Angola"),
    phone: z.string().trim().max(40).default("")
  }),
  deliveryMethod: z.enum(["normal", "expresso", "boutique"]),
  paymentMethod: z.enum(["multicaixa_express", "iban", "referencia", "entrega", "mbway", "multibanco", "cartao"]),
  discountCode: z.string().trim().max(32).optional().nullable(),
  items: z.array(
    z.object({
      productId: z.number().int().positive(),
      size: z.string().trim().min(1).max(20),
      color: z.string().trim().min(1).max(60),
      quantity: z.number().int().min(1).max(20)
    })
  ).min(1).max(50)
});
function enrichProducts(rows, catMap) {
  return rows.map((p) => {
    const cat = p.categoryId ? catMap.get(p.categoryId) : void 0;
    return {
      ...p,
      categoryName: cat?.name ?? null,
      categorySlug: cat?.slug ?? null
    };
  });
}
app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});
app.get("/api/uploads/:filename", (req, res) => {
  try {
    const filename = path2.basename(String(req.params["filename"] ?? ""));
    if (!/^[a-zA-Z0-9._-]+$/.test(filename)) {
      res.status(400).json({ error: "Nome de ficheiro inv\xE1lido." });
      return;
    }
    const baseDir = UPLOADS_DIR;
    const resolved = path2.resolve(baseDir, filename);
    if (!resolved.startsWith(baseDir + path2.sep) || !fs2.existsSync(resolved)) {
      res.status(404).json({ error: "Imagem n\xE3o encontrada." });
      return;
    }
    res.sendFile(resolved);
  } catch (error) {
    console.error("Serve upload error:", error);
    res.status(404).json({ error: "Imagem n\xE3o encontrada." });
  }
});
app.get("/api/bootstrap", async (_req, res) => {
  if (!hasDatabaseConfig()) {
    res.json(buildFallbackStorefront());
    return;
  }
  try {
    await ensureSeededOnce();
    const [allCategories, allCampaigns, activeProducts] = await Promise.all([
      db.select().from(categories).orderBy(asc(categories.sortOrder), asc(categories.name)),
      db.select().from(campaigns).where(eq3(campaigns.isActive, true)).orderBy(asc(campaigns.sortOrder), desc(campaigns.createdAt)),
      db.select().from(products).where(eq3(products.isActive, true)).orderBy(desc(products.isFeatured), desc(products.createdAt))
    ]);
    const catMap = new Map(allCategories.map((c) => [c.id, { name: c.name, slug: c.slug }]));
    const countMap = /* @__PURE__ */ new Map();
    for (const p of activeProducts) {
      if (p.categoryId) countMap.set(p.categoryId, (countMap.get(p.categoryId) ?? 0) + 1);
    }
    res.json({
      categories: allCategories.map((c) => ({ ...c, productCount: countMap.get(c.id) ?? 0 })),
      campaigns: allCampaigns,
      products: enrichProducts(activeProducts, catMap)
    });
  } catch (error) {
    console.error("Bootstrap error (serving catalog fallback):", error);
    res.json(buildFallbackStorefront());
  }
});
app.get("/api/categories", async (_req, res) => {
  if (!hasDatabaseConfig()) {
    res.json({ categories: buildFallbackStorefront().categories });
    return;
  }
  try {
    await ensureSeededOnce();
    const [allCats, counts] = await Promise.all([
      db.select().from(categories).orderBy(asc(categories.sortOrder), asc(categories.name)),
      db.select({
        categoryId: products.categoryId,
        total: sql2`count(*)::int`
      }).from(products).where(eq3(products.isActive, true)).groupBy(products.categoryId)
    ]);
    const countMap = new Map(counts.map((c) => [c.categoryId, c.total]));
    res.json({
      categories: allCats.map((c) => ({
        ...c,
        productCount: countMap.get(c.id) ?? 0
      }))
    });
  } catch (error) {
    console.error("Categories error (serving fallback):", error);
    res.json({ categories: buildFallbackStorefront().categories });
  }
});
app.get("/api/products", async (req, res) => {
  if (!hasDatabaseConfig()) {
    res.json({ products: filterFallbackProducts(req, buildFallbackStorefront()) });
    return;
  }
  try {
    await ensureSeededOnce();
    const q = typeof req.query["q"] === "string" ? req.query["q"].trim() : "";
    const categorySlug = typeof req.query["category"] === "string" ? req.query["category"].trim() : "";
    const sizeFilter = typeof req.query["size"] === "string" ? req.query["size"].trim() : "";
    const colorFilter = typeof req.query["color"] === "string" ? req.query["color"].trim().toLowerCase() : "";
    const collection = typeof req.query["collection"] === "string" ? req.query["collection"].trim() : "";
    const minPrice = req.query["minPrice"] ? Number(req.query["minPrice"]) : null;
    const maxPrice = req.query["maxPrice"] ? Number(req.query["maxPrice"]) : null;
    const inStock = req.query["inStock"] === "true";
    const onlyPromo = req.query["promo"] === "true";
    const sort = typeof req.query["sort"] === "string" ? req.query["sort"] : "featured";
    const includeInactive = req.query["includeInactive"] === "true";
    const allCats = await db.select().from(categories);
    const catMap = new Map(allCats.map((c) => [c.id, { name: c.name, slug: c.slug }]));
    const conditions = [];
    if (!includeInactive) {
      conditions.push(eq3(products.isActive, true));
    }
    if (categorySlug && categorySlug !== "todos" && categorySlug !== "novidades" && categorySlug !== "mais-vendidos" && categorySlug !== "promocoes") {
      const cat = allCats.find((c) => c.slug === categorySlug);
      if (!cat) {
        res.json({ products: [] });
        return;
      }
      conditions.push(eq3(products.categoryId, cat.id));
    }
    if (categorySlug === "novidades" || collection === "novidades") {
      conditions.push(eq3(products.isNew, true));
    }
    if (categorySlug === "mais-vendidos" || collection === "mais-vendidos") {
      conditions.push(eq3(products.isBestseller, true));
    }
    if (categorySlug === "promocoes" || onlyPromo) {
      conditions.push(sql2`${products.promoPriceCents} is not null`);
    }
    if (q) {
      conditions.push(
        or(
          ilike(products.name, `%${q}%`),
          ilike(products.description, `%${q}%`),
          ilike(products.collectionTag, `%${q}%`)
        )
      );
    }
    if (inStock) {
      conditions.push(sql2`${products.stock} > 0`);
    }
    const whereClause = conditions.length > 0 ? and(...conditions) : void 0;
    const rows = await db.select().from(products).where(whereClause).orderBy(desc(products.createdAt));
    let filtered = enrichProducts(rows, catMap);
    if (sizeFilter) {
      filtered = filtered.filter((p) => p.sizes.includes(sizeFilter));
    }
    if (colorFilter) {
      filtered = filtered.filter(
        (p) => p.colors.some((c) => c.name.toLowerCase().includes(colorFilter))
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
    if (sort === "price_asc") {
      filtered.sort((a, b) => (a.promoPriceCents ?? a.priceCents) - (b.promoPriceCents ?? b.priceCents));
    } else if (sort === "price_desc") {
      filtered.sort((a, b) => (b.promoPriceCents ?? b.priceCents) - (a.promoPriceCents ?? a.priceCents));
    } else if (sort === "newest") {
      filtered.sort((a, b) => Number(b.isNew) - Number(a.isNew) || b.id - a.id);
    } else if (sort === "bestseller") {
      filtered.sort((a, b) => Number(b.isBestseller) - Number(a.isBestseller) || b.id - a.id);
    } else {
      filtered.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || Number(b.isNew) - Number(a.isNew));
    }
    res.json({ products: filtered });
  } catch (error) {
    console.error("Products list error (serving fallback):", error);
    res.json({ products: filterFallbackProducts(req, buildFallbackStorefront()) });
  }
});
app.get("/api/products/:slug", async (req, res) => {
  const slug = String(req.params["slug"] ?? "").trim();
  if (!hasDatabaseConfig()) {
    const fallback = buildFallbackStorefront();
    const found = fallback.products.find((p) => p.slug === slug);
    if (!found) {
      res.status(404).json({ error: "Pe\xE7a n\xE3o encontrada." });
      return;
    }
    res.json({
      product: found,
      similar: fallback.products.filter((p) => p.id !== found.id).slice(0, 4)
    });
    return;
  }
  try {
    await ensureSeededOnce();
    const [product] = await db.select().from(products).where(and(eq3(products.slug, slug), eq3(products.isActive, true))).limit(1);
    if (!product) {
      res.status(404).json({ error: "Pe\xE7a n\xE3o encontrada." });
      return;
    }
    const allCats = await db.select().from(categories);
    const catMap = new Map(allCats.map((c) => [c.id, { name: c.name, slug: c.slug }]));
    const similarRows = await db.select().from(products).where(and(eq3(products.isActive, true), sql2`${products.id} <> ${product.id}`)).orderBy(
      product.categoryId ? sql2`CASE WHEN ${products.categoryId} = ${product.categoryId} THEN 0 ELSE 1 END` : desc(products.isFeatured),
      desc(products.isBestseller)
    ).limit(4);
    res.json({
      product: enrichProducts([product], catMap)[0],
      similar: enrichProducts(similarRows, catMap)
    });
  } catch (error) {
    console.error("Product detail error (serving fallback):", error);
    const fallback = buildFallbackStorefront();
    const found = fallback.products.find((p) => p.slug === slug);
    if (!found) {
      res.status(404).json({ error: "Pe\xE7a n\xE3o encontrada." });
      return;
    }
    res.json({
      product: found,
      similar: fallback.products.filter((p) => p.id !== found.id).slice(0, 4)
    });
  }
});
app.get("/api/campaigns", async (_req, res) => {
  if (!hasDatabaseConfig()) {
    res.json({ campaigns: buildFallbackStorefront().campaigns });
    return;
  }
  try {
    await ensureSeededOnce();
    const rows = await db.select().from(campaigns).where(eq3(campaigns.isActive, true)).orderBy(asc(campaigns.sortOrder), desc(campaigns.createdAt));
    res.json({ campaigns: rows });
  } catch (error) {
    console.error("Campaigns error (serving fallback):", error);
    res.json({ campaigns: buildFallbackStorefront().campaigns });
  }
});
app.post("/api/discount-codes/validate", async (req, res) => {
  const parsed = z.object({
    code: z.string().trim().min(1).max(32),
    subtotalCents: z.number().int().min(0)
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "C\xF3digo inv\xE1lido." });
    return;
  }
  const codeUpper = parsed.data.code.toUpperCase();
  const validateLocal = () => {
    const disc = SEED_DISCOUNTS.find((d) => d.code === codeUpper && d.isActive);
    if (!disc) {
      res.status(404).json({ error: "C\xF3digo de desconto n\xE3o encontrado ou inativo." });
      return;
    }
    if (parsed.data.subtotalCents < disc.minOrderCents) {
      const formattedMin = new Intl.NumberFormat("pt-AO", { maximumFractionDigits: 0 }).format(
        Math.round(disc.minOrderCents / 100)
      );
      res.status(400).json({ error: `V\xE1lido para compras a partir de ${formattedMin} Kz.` });
      return;
    }
    res.json({
      code: disc.code,
      discountPercent: disc.discountPercent,
      discountCents: Math.round(parsed.data.subtotalCents * disc.discountPercent / 100)
    });
  };
  if (!hasDatabaseConfig()) {
    validateLocal();
    return;
  }
  try {
    await ensureSeededOnce();
    const [discount] = await db.select().from(discountCodes).where(eq3(discountCodes.code, codeUpper)).limit(1);
    if (!discount || !discount.isActive) {
      res.status(404).json({ error: "C\xF3digo de desconto n\xE3o encontrado ou inativo." });
      return;
    }
    if (discount.expiresAt && new Date(discount.expiresAt).getTime() < Date.now()) {
      res.status(400).json({ error: "Este c\xF3digo j\xE1 expirou." });
      return;
    }
    if (discount.maxUses !== null && discount.usedCount >= discount.maxUses) {
      res.status(400).json({ error: "Este c\xF3digo atingiu o limite de utiliza\xE7\xF5es." });
      return;
    }
    if (parsed.data.subtotalCents < discount.minOrderCents) {
      const formattedMin = new Intl.NumberFormat("pt-AO", { maximumFractionDigits: 0 }).format(
        Math.round(discount.minOrderCents / 100)
      );
      res.status(400).json({
        error: `V\xE1lido para compras a partir de ${formattedMin} Kz.`
      });
      return;
    }
    const discountCents = Math.round(parsed.data.subtotalCents * discount.discountPercent / 100);
    res.json({
      code: discount.code,
      discountPercent: discount.discountPercent,
      discountCents
    });
  } catch (error) {
    console.error("Validate discount error (serving fallback):", error);
    validateLocal();
  }
});
app.post("/api/newsletter", async (req, res) => {
  if (!hasDatabaseConfig()) {
    res.json({ ok: true, message: "Bem-vinda ao c\xEDrculo privado GM FASHION." });
    return;
  }
  try {
    const parsed = z.object({ email: z.string().trim().email().max(160) }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Por favor insira um endere\xE7o de email v\xE1lido." });
      return;
    }
    await db.insert(newsletterSubscribers).values({ email: parsed.data.email.toLowerCase() }).onConflictDoNothing({ target: newsletterSubscribers.email });
    res.json({ ok: true, message: "Bem-vinda ao c\xEDrculo privado GM FASHION." });
  } catch (error) {
    console.error("Newsletter error:", error);
    res.status(500).json({ error: "N\xE3o foi poss\xEDvel concluir a subscri\xE7\xE3o." });
  }
});
app.post("/api/orders", optionalAuth, async (req, res) => {
  if (!hasDatabaseConfig()) {
    res.status(503).json({
      error: "A base de dados de encomendas ainda n\xE3o est\xE1 ligada neste servidor. Pode concluir a encomenda diretamente pelo WhatsApp +244 938 618 968."
    });
    return;
  }
  try {
    await ensureSeededOnce();
    const parsed = createOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Verifique os dados da encomenda e tente novamente." });
      return;
    }
    const payload = parsed.data;
    const productIds = Array.from(new Set(payload.items.map((i) => i.productId)));
    const orderResult = await db.transaction(async (tx) => {
      const dbProducts = await tx.select().from(products).where(and(inArray(products.id, productIds), eq3(products.isActive, true)));
      const productMap = new Map(dbProducts.map((p) => [p.id, p]));
      let subtotalCents = 0;
      const lineItems = [];
      for (const reqItem of payload.items) {
        const prod = productMap.get(reqItem.productId);
        if (!prod) {
          throw new Error("Uma das pe\xE7as selecionadas j\xE1 n\xE3o est\xE1 dispon\xEDvel.");
        }
        if (prod.stock < reqItem.quantity) {
          throw new Error(`Stock insuficiente para "${prod.name}". Restam ${prod.stock} unidades.`);
        }
        const unitPriceCents = prod.promoPriceCents ?? prod.priceCents;
        subtotalCents += unitPriceCents * reqItem.quantity;
        const [decremented] = await tx.update(products).set({ stock: sql2`${products.stock} - ${reqItem.quantity}`, updatedAt: /* @__PURE__ */ new Date() }).where(and(eq3(products.id, prod.id), sql2`${products.stock} >= ${reqItem.quantity}`)).returning();
        if (!decremented) {
          throw new Error(`Stock insuficiente para "${prod.name}".`);
        }
        lineItems.push({
          productId: prod.id,
          productName: prod.name,
          productImage: prod.images[0] ?? "",
          size: reqItem.size,
          color: reqItem.color,
          quantity: reqItem.quantity,
          unitPriceCents
        });
      }
      let discountCents = 0;
      let appliedCode = null;
      if (payload.discountCode && payload.discountCode.trim()) {
        const codeUpper = payload.discountCode.trim().toUpperCase();
        const [disc] = await tx.select().from(discountCodes).where(eq3(discountCodes.code, codeUpper)).limit(1);
        if (disc && disc.isActive && (!disc.expiresAt || new Date(disc.expiresAt).getTime() >= Date.now()) && (disc.maxUses === null || disc.usedCount < disc.maxUses) && subtotalCents >= disc.minOrderCents) {
          discountCents = Math.round(subtotalCents * disc.discountPercent / 100);
          appliedCode = disc.code;
          await tx.update(discountCodes).set({ usedCount: sql2`${discountCodes.usedCount} + 1` }).where(eq3(discountCodes.id, disc.id));
        }
      }
      const afterDiscount = Math.max(0, subtotalCents - discountCents);
      let shippingCents = 0;
      if (payload.deliveryMethod === "normal") {
        shippingCents = afterDiscount >= 8e6 ? 0 : 35e4;
      } else if (payload.deliveryMethod === "expresso") {
        shippingCents = 65e4;
      }
      const totalCents = afterDiscount + shippingCents;
      const randomPart = crypto3.randomInt(1e3, 9999);
      const orderNumber = `GM-${(/* @__PURE__ */ new Date()).getFullYear()}-${randomPart}${Date.now().toString().slice(-3)}`;
      const trackingCode = `AO${crypto3.randomInt(1e7, 99999999)}GM`;
      const [order] = await tx.insert(orders).values({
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
        status: "confirmada",
        trackingCode
      }).returning();
      const insertedItems = await tx.insert(orderItems).values(lineItems.map((item) => ({ ...item, orderId: order.id }))).returning();
      return { ...order, items: insertedItems };
    });
    res.status(201).json({ order: orderResult });
  } catch (error) {
    console.error("Create order error:", error);
    const msg = error instanceof Error && (error.message.includes("Stock") || error.message.includes("pe\xE7as")) ? error.message : "N\xE3o foi poss\xEDvel concluir a sua encomenda. Tente novamente.";
    res.status(400).json({ error: msg });
  }
});
app.get("/api/orders/track", async (req, res) => {
  if (!hasDatabaseConfig()) {
    res.status(503).json({
      error: "O rastreio autom\xE1tico ainda n\xE3o est\xE1 ligado neste servidor. Fale connosco no WhatsApp +244 938 618 968 para acompanhar a sua encomenda."
    });
    return;
  }
  try {
    const orderNumber = typeof req.query["orderNumber"] === "string" ? req.query["orderNumber"].trim().toUpperCase() : "";
    const email = typeof req.query["email"] === "string" ? req.query["email"].trim().toLowerCase() : "";
    if (!orderNumber || !email) {
      res.status(400).json({ error: "Indique o n\xFAmero da encomenda e o email utilizado." });
      return;
    }
    const [order] = await db.select().from(orders).where(and(eq3(orders.orderNumber, orderNumber), eq3(orders.customerEmail, email))).limit(1);
    if (!order) {
      res.status(404).json({ error: "Encomenda n\xE3o encontrada para os dados indicados." });
      return;
    }
    const items = await db.select().from(orderItems).where(eq3(orderItems.orderId, order.id));
    res.json({ order: { ...order, items } });
  } catch (error) {
    console.error("Track order error:", error);
    res.status(500).json({ error: "Erro ao acompanhar a encomenda." });
  }
});
app.get("/api/account/me", requireAuth, async (req, res) => {
  try {
    const userId = req.dbUser.id;
    const [userAddresses, userWishlist, userOrders] = await Promise.all([
      db.select().from(addresses).where(eq3(addresses.userId, userId)).orderBy(desc(addresses.isDefault), desc(addresses.createdAt)),
      db.select({ productId: wishlists.productId }).from(wishlists).where(eq3(wishlists.userId, userId)),
      db.select().from(orders).where(eq3(orders.userId, userId)).orderBy(desc(orders.createdAt))
    ]);
    const orderIds = userOrders.map((o) => o.id);
    const itemsRows = orderIds.length > 0 ? await db.select().from(orderItems).where(inArray(orderItems.orderId, orderIds)) : [];
    const itemsByOrder = /* @__PURE__ */ new Map();
    for (const item of itemsRows) {
      const list = itemsByOrder.get(item.orderId) ?? [];
      list.push(item);
      itemsByOrder.set(item.orderId, list);
    }
    res.json({
      user: req.dbUser,
      addresses: userAddresses,
      wishlistProductIds: userWishlist.map((w) => w.productId),
      orders: userOrders.map((o) => ({ ...o, items: itemsByOrder.get(o.id) ?? [] }))
    });
  } catch (error) {
    console.error("Account me error:", error);
    res.status(500).json({ error: "Erro ao carregar a tua conta." });
  }
});
app.patch("/api/account/me", requireAuth, async (req, res) => {
  try {
    const parsed = z.object({
      fullName: z.string().trim().min(2).max(120),
      phone: z.string().trim().max(40).default("")
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Dados pessoais inv\xE1lidos." });
      return;
    }
    const [updated] = await db.update(users).set({ fullName: parsed.data.fullName, phone: parsed.data.phone }).where(eq3(users.id, req.dbUser.id)).returning();
    res.json({ user: updated });
  } catch (error) {
    console.error("Update profile error:", error);
    res.status(500).json({ error: "Erro ao atualizar perfil." });
  }
});
app.post("/api/account/addresses", requireAuth, async (req, res) => {
  try {
    const parsed = addressBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Verifique os campos da morada." });
      return;
    }
    const userId = req.dbUser.id;
    if (parsed.data.isDefault) {
      await db.update(addresses).set({ isDefault: false }).where(eq3(addresses.userId, userId));
    }
    const [created] = await db.insert(addresses).values({ ...parsed.data, userId }).returning();
    res.status(201).json({ address: created });
  } catch (error) {
    console.error("Create address error:", error);
    res.status(500).json({ error: "Erro ao guardar morada." });
  }
});
app.delete("/api/account/addresses/:id", requireAuth, async (req, res) => {
  try {
    const id = Number(req.params["id"]);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: "Morada inv\xE1lida." });
      return;
    }
    await db.delete(addresses).where(and(eq3(addresses.id, id), eq3(addresses.userId, req.dbUser.id)));
    res.json({ ok: true });
  } catch (error) {
    console.error("Delete address error:", error);
    res.status(500).json({ error: "Erro ao remover morada." });
  }
});
app.post("/api/account/wishlist/toggle", requireAuth, async (req, res) => {
  try {
    const parsed = z.object({ productId: z.number().int().positive() }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Produto inv\xE1lido." });
      return;
    }
    const userId = req.dbUser.id;
    const [existing] = await db.select().from(wishlists).where(and(eq3(wishlists.userId, userId), eq3(wishlists.productId, parsed.data.productId))).limit(1);
    if (existing) {
      await db.delete(wishlists).where(eq3(wishlists.id, existing.id));
    } else {
      await db.insert(wishlists).values({ userId, productId: parsed.data.productId }).onConflictDoNothing();
    }
    const updated = await db.select({ productId: wishlists.productId }).from(wishlists).where(eq3(wishlists.userId, userId));
    res.json({ wishlistProductIds: updated.map((w) => w.productId) });
  } catch (error) {
    console.error("Wishlist toggle error:", error);
    res.status(500).json({ error: "Erro ao atualizar lista de desejos." });
  }
});
app.get("/api/admin/auth/status", async (_req, res) => {
  try {
    const envPassword = process.env["ADMIN_PASSWORD"]?.trim();
    if (envPassword) {
      res.json({ configured: true, source: "env", dbAvailable: hasDatabaseConfig() });
      return;
    }
    if (!hasDatabaseConfig()) {
      res.json({ configured: false, source: "unconfigured", dbAvailable: false });
      return;
    }
    const [row] = await db.select({ id: adminAuthSettings.id }).from(adminAuthSettings).limit(1);
    res.json({ configured: Boolean(row), source: row ? "db" : "unset", dbAvailable: true });
  } catch (error) {
    console.error("Admin auth status error:", error);
    res.json({ configured: false, source: "unconfigured", dbAvailable: false });
  }
});
app.get("/api/admin/auth/session", requireAuth, requireAdmin, (req, res) => {
  res.json({
    ok: true,
    mode: req.isPhoneAdmin ? "phone" : "firebase",
    phone: req.adminPhone ?? null,
    email: req.dbUser?.email ?? null
  });
});
app.post("/api/admin/auth/setup", async (req, res) => {
  const envPassword = process.env["ADMIN_PASSWORD"]?.trim();
  if (envPassword) {
    res.status(403).json({ error: "As credenciais j\xE1 est\xE3o configuradas no servidor." });
    return;
  }
  if (!hasDatabaseConfig()) {
    res.status(503).json({
      error: "Configure as vari\xE1veis de ambiente ADMIN_PHONE e ADMIN_PASSWORD nas defini\xE7\xF5es do projeto na Vercel para ativar o painel administrativo."
    });
    return;
  }
  try {
    const [existing] = await db.select().from(adminAuthSettings).limit(1);
    if (existing) {
      res.status(403).json({ error: "O acesso administrativo j\xE1 foi ativado." });
      return;
    }
    const parsed = z.object({
      phone: z.string().trim().min(9).max(20),
      password: z.string().min(8).max(100)
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Indique um n\xFAmero v\xE1lido (9 d\xEDgitos) e senha com pelo menos 8 caracteres." });
      return;
    }
    const normalizedPhone = normalizeAngolaPhone(parsed.data.phone);
    if (normalizedPhone.length < 9) {
      res.status(400).json({ error: "N\xFAmero angolano inv\xE1lido." });
      return;
    }
    const passwordHash = hashPasswordScrypt(parsed.data.password);
    await db.insert(adminAuthSettings).values({
      phone: normalizedPhone,
      passwordHash
    });
    const token = signAdminToken(normalizedPhone);
    res.status(201).json({ token, phone: normalizedPhone });
  } catch (error) {
    console.error("Admin auth setup error:", error);
    res.status(503).json({
      error: "N\xE3o foi poss\xEDvel ligar \xE0 base de dados. Configure ADMIN_PHONE e ADMIN_PASSWORD nas vari\xE1veis de ambiente da Vercel."
    });
  }
});
app.post("/api/admin/auth/login", async (req, res) => {
  try {
    const parsed = z.object({
      phone: z.string().trim().min(6).max(25),
      password: z.string().min(1).max(100)
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Preencha o n\xFAmero e a senha." });
      return;
    }
    const inputPhone = normalizeAngolaPhone(parsed.data.phone);
    const envPassword = process.env["ADMIN_PASSWORD"]?.trim();
    const envPhone = process.env["ADMIN_PHONE"]?.trim();
    if (envPassword) {
      const phoneOk = envPhone ? verifyPlaintextConstantTime(inputPhone, normalizeAngolaPhone(envPhone)) : true;
      const passOk = verifyPlaintextConstantTime(parsed.data.password, envPassword);
      if (!phoneOk || !passOk) {
        res.status(401).json({ error: "N\xFAmero ou senha incorretos." });
        return;
      }
      const token = signAdminToken(inputPhone);
      res.json({ token, phone: inputPhone });
      return;
    }
    if (!hasDatabaseConfig()) {
      res.status(503).json({
        error: "Configure as vari\xE1veis de ambiente ADMIN_PHONE e ADMIN_PASSWORD nas defini\xE7\xF5es do projeto na Vercel para iniciar sess\xE3o como administrador."
      });
      return;
    }
    try {
      const [stored] = await db.select().from(adminAuthSettings).limit(1);
      if (!stored) {
        res.status(400).json({ error: "Configure primeiro as credenciais de administra\xE7\xE3o." });
        return;
      }
      const phoneOk = verifyPlaintextConstantTime(inputPhone, normalizeAngolaPhone(stored.phone));
      const passOk = verifyPasswordScrypt(parsed.data.password, stored.passwordHash);
      if (!phoneOk || !passOk) {
        res.status(401).json({ error: "N\xFAmero ou senha incorretos." });
        return;
      }
      const token = signAdminToken(stored.phone);
      res.json({ token, phone: stored.phone });
    } catch (error) {
      console.error("Admin login DB error:", error);
      res.status(503).json({
        error: "Base de dados indispon\xEDvel neste servidor. Configure ADMIN_PHONE e ADMIN_PASSWORD nas vari\xE1veis de ambiente da Vercel."
      });
    }
  } catch (error) {
    console.error("Admin login unexpected error:", error);
    res.status(500).json({
      error: "Erro interno ao validar o acesso administrativo. Verifique os registos do servidor."
    });
  }
});
app.get("/api/admin/dashboard", requireAuth, requireAdmin, async (_req, res) => {
  if (!hasDatabaseConfig()) {
    const fallback = buildFallbackStorefront();
    const catCountMap = /* @__PURE__ */ new Map();
    for (const p of fallback.products) {
      const cName = p.categoryName || "Sem categoria";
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
        averageOrderCents: 0
      },
      revenueByStatus: [],
      topCategories: Array.from(catCountMap.entries()).map(([categoryName, count]) => ({ categoryName, count })).sort((a, b) => b.count - a.count).slice(0, 6),
      lowStockProducts: fallback.products.filter((p) => p.stock <= 6).slice(0, 8),
      recentOrders: []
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
      newsCountRow
    ] = await Promise.all([
      db.select().from(orders).orderBy(desc(orders.createdAt)),
      db.select().from(products).orderBy(asc(products.stock)),
      db.select().from(categories).orderBy(asc(categories.sortOrder)),
      db.select({ id: users.id }).from(users),
      db.select().from(campaigns).where(eq3(campaigns.isActive, true)),
      db.select({ total: sql2`count(*)::int` }).from(newsletterSubscribers)
    ]);
    const nonCancelledOrders = allOrders.filter((o) => o.status !== "cancelada");
    const totalRevenueCents = nonCancelledOrders.reduce((acc, o) => acc + o.totalCents, 0);
    const averageOrderCents = nonCancelledOrders.length > 0 ? Math.round(totalRevenueCents / nonCancelledOrders.length) : 0;
    const statusAgg = /* @__PURE__ */ new Map();
    for (const o of allOrders) {
      const cur = statusAgg.get(o.status) ?? { count: 0, totalCents: 0 };
      cur.count += 1;
      cur.totalCents += o.totalCents;
      statusAgg.set(o.status, cur);
    }
    const catMap = new Map(allCategories.map((c) => [c.id, { name: c.name, slug: c.slug }]));
    const catCountMap = /* @__PURE__ */ new Map();
    for (const p of allProducts) {
      const cName = p.categoryId ? catMap.get(p.categoryId)?.name ?? "Sem categoria" : "Sem categoria";
      catCountMap.set(cName, (catCountMap.get(cName) ?? 0) + 1);
    }
    const lowStockProducts = enrichProducts(
      allProducts.filter((p) => p.stock <= 6),
      catMap
    ).slice(0, 8);
    const recentOrders = allOrders.slice(0, 10);
    const recentOrderIds = recentOrders.map((o) => o.id);
    const itemsRows = recentOrderIds.length > 0 ? await db.select().from(orderItems).where(inArray(orderItems.orderId, recentOrderIds)) : [];
    const itemsByOrder = /* @__PURE__ */ new Map();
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
        averageOrderCents
      },
      revenueByStatus: Array.from(statusAgg.entries()).map(([status, v]) => ({
        status,
        count: v.count,
        totalCents: v.totalCents
      })),
      topCategories: Array.from(catCountMap.entries()).map(([categoryName, count]) => ({ categoryName, count })).sort((a, b) => b.count - a.count).slice(0, 6),
      lowStockProducts,
      recentOrders: recentOrders.map((o) => ({ ...o, items: itemsByOrder.get(o.id) ?? [] }))
    });
  } catch (error) {
    console.error("Admin dashboard error:", error);
    res.status(500).json({ error: "Erro ao carregar estat\xEDsticas do painel." });
  }
});
app.post("/api/admin/upload", requireAuth, requireAdmin, async (req, res) => {
  try {
    const parsed = z.object({
      dataUrl: z.string().min(30).max(5e6)
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Ficheiro inv\xE1lido." });
      return;
    }
    const match = /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(
      parsed.data.dataUrl
    );
    if (!match) {
      res.status(400).json({ error: "Formato n\xE3o suportado. Utilize PNG, JPG ou WebP." });
      return;
    }
    const mime = match[1];
    const base64Data = match[2];
    const buffer = Buffer.from(base64Data, "base64");
    if (buffer.length > 3 * 1024 * 1024) {
      res.status(400).json({ error: "A imagem excede o limite m\xE1ximo de 3 MB." });
      return;
    }
    const baseDir = ensureUploadsDir();
    const ext = mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg";
    const filename = `gm_${crypto3.randomUUID()}.${ext}`;
    const targetPath = path2.resolve(baseDir, filename);
    if (!targetPath.startsWith(baseDir + path2.sep)) {
      res.status(400).json({ error: "Caminho de ficheiro inv\xE1lido." });
      return;
    }
    fs2.writeFileSync(targetPath, buffer);
    res.status(201).json({ url: `/api/uploads/${filename}` });
  } catch (error) {
    console.error("Upload error:", error);
    res.status(500).json({ error: "Erro ao guardar a fotografia." });
  }
});
app.post("/api/admin/products", requireAuth, requireAdmin, async (req, res) => {
  try {
    const parsed = productBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Verifique todos os campos obrigat\xF3rios do produto." });
      return;
    }
    const d = parsed.data;
    const baseSlug = toSlug(d.slug || d.name);
    const uniqueSlug = `${baseSlug}-${Date.now().toString().slice(-4)}`;
    const [created] = await db.insert(products).values({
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
      collectionTag: d.collectionTag ?? "Ess\xEAncia",
      careNotes: d.careNotes ?? "Lavar a frio com sab\xE3o neutro.",
      isActive: d.isActive ?? true
    }).returning();
    res.status(201).json({ product: created });
  } catch (error) {
    console.error("Create product error:", error);
    res.status(500).json({ error: "Erro ao criar produto." });
  }
});
app.patch("/api/admin/products/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params["id"]);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: "ID inv\xE1lido." });
      return;
    }
    const parsed = productBodySchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Dados de atualiza\xE7\xE3o inv\xE1lidos." });
      return;
    }
    const [updated] = await db.update(products).set({ ...parsed.data, updatedAt: /* @__PURE__ */ new Date() }).where(eq3(products.id, id)).returning();
    if (!updated) {
      res.status(404).json({ error: "Produto n\xE3o encontrado." });
      return;
    }
    res.json({ product: updated });
  } catch (error) {
    console.error("Update product error:", error);
    res.status(500).json({ error: "Erro ao atualizar produto." });
  }
});
app.delete("/api/admin/products/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params["id"]);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: "ID inv\xE1lido." });
      return;
    }
    await db.delete(products).where(eq3(products.id, id));
    res.json({ ok: true });
  } catch (error) {
    console.error("Delete product error:", error);
    res.status(500).json({ error: "Erro ao eliminar produto." });
  }
});
app.post("/api/admin/categories", requireAuth, requireAdmin, async (req, res) => {
  try {
    const parsed = categoryBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Dados de categoria inv\xE1lidos." });
      return;
    }
    const slug = toSlug(parsed.data.slug || parsed.data.name);
    const [created] = await db.insert(categories).values({
      name: parsed.data.name,
      slug,
      description: parsed.data.description ?? "",
      imageUrl: parsed.data.imageUrl ?? "",
      sortOrder: parsed.data.sortOrder ?? 20,
      isFeatured: parsed.data.isFeatured ?? false
    }).returning();
    res.status(201).json({ category: created });
  } catch (error) {
    console.error("Create category error:", error);
    res.status(500).json({ error: "Erro ao criar categoria (verifique se o nome j\xE1 existe)." });
  }
});
app.patch("/api/admin/categories/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params["id"]);
    const parsed = categoryBodySchema.partial().safeParse(req.body);
    if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
      res.status(400).json({ error: "Dados inv\xE1lidos." });
      return;
    }
    const [updated] = await db.update(categories).set(parsed.data).where(eq3(categories.id, id)).returning();
    res.json({ category: updated });
  } catch (error) {
    console.error("Update category error:", error);
    res.status(500).json({ error: "Erro ao atualizar categoria." });
  }
});
app.delete("/api/admin/categories/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params["id"]);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: "ID inv\xE1lido." });
      return;
    }
    await db.delete(categories).where(eq3(categories.id, id));
    res.json({ ok: true });
  } catch (error) {
    console.error("Delete category error:", error);
    res.status(500).json({ error: "Erro ao eliminar categoria." });
  }
});
app.get("/api/admin/orders", requireAuth, requireAdmin, async (_req, res) => {
  try {
    const rows = await db.select().from(orders).orderBy(desc(orders.createdAt));
    const orderIds = rows.map((o) => o.id);
    const itemsRows = orderIds.length > 0 ? await db.select().from(orderItems).where(inArray(orderItems.orderId, orderIds)) : [];
    const itemsByOrder = /* @__PURE__ */ new Map();
    for (const item of itemsRows) {
      const list = itemsByOrder.get(item.orderId) ?? [];
      list.push(item);
      itemsByOrder.set(item.orderId, list);
    }
    res.json({
      orders: rows.map((o) => ({ ...o, items: itemsByOrder.get(o.id) ?? [] }))
    });
  } catch (error) {
    console.error("Admin orders error:", error);
    res.status(500).json({ error: "Erro ao listar encomendas." });
  }
});
app.patch("/api/admin/orders/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params["id"]);
    const parsed = z.object({
      status: z.enum(["confirmada", "em_preparacao", "enviada", "entregue", "cancelada"]).optional(),
      trackingCode: z.string().trim().max(60).optional()
    }).safeParse(req.body);
    if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
      res.status(400).json({ error: "Dados inv\xE1lidos." });
      return;
    }
    const [updated] = await db.update(orders).set({ ...parsed.data, updatedAt: /* @__PURE__ */ new Date() }).where(eq3(orders.id, id)).returning();
    res.json({ order: updated });
  } catch (error) {
    console.error("Update order error:", error);
    res.status(500).json({ error: "Erro ao atualizar encomenda." });
  }
});
app.get("/api/admin/customers", requireAuth, requireAdmin, async (_req, res) => {
  try {
    const allUsers = await db.select().from(users).orderBy(desc(users.createdAt));
    const orderStats = await db.select({
      userId: orders.userId,
      orderCount: sql2`count(*)::int`,
      spentCents: sql2`coalesce(sum(${orders.totalCents}), 0)::int`
    }).from(orders).where(sql2`${orders.userId} is not null and ${orders.status} <> 'cancelada'`).groupBy(orders.userId);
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
        spentCents: statsMap.get(u.id)?.spentCents ?? 0
      }))
    });
  } catch (error) {
    console.error("Admin customers error:", error);
    res.status(500).json({ error: "Erro ao listar clientes." });
  }
});
app.patch("/api/admin/customers/:id/role", requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params["id"]);
    const parsed = z.object({ role: z.enum(["customer", "admin"]) }).safeParse(req.body);
    if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
      res.status(400).json({ error: "Dados inv\xE1lidos." });
      return;
    }
    const [updated] = await db.update(users).set({ role: parsed.data.role }).where(eq3(users.id, id)).returning();
    res.json({ customer: updated });
  } catch (error) {
    console.error("Update customer role error:", error);
    res.status(500).json({ error: "Erro ao atualizar permiss\xF5es." });
  }
});
app.get("/api/admin/campaigns", requireAuth, requireAdmin, async (_req, res) => {
  try {
    const rows = await db.select().from(campaigns).orderBy(asc(campaigns.sortOrder), desc(campaigns.createdAt));
    res.json({ campaigns: rows });
  } catch (error) {
    console.error("Admin campaigns error:", error);
    res.status(500).json({ error: "Erro ao listar campanhas." });
  }
});
app.post("/api/admin/campaigns", requireAuth, requireAdmin, async (req, res) => {
  try {
    const parsed = campaignBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Dados de campanha inv\xE1lidos." });
      return;
    }
    const [created] = await db.insert(campaigns).values(parsed.data).returning();
    res.status(201).json({ campaign: created });
  } catch (error) {
    console.error("Create campaign error:", error);
    res.status(500).json({ error: "Erro ao criar campanha." });
  }
});
app.patch("/api/admin/campaigns/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params["id"]);
    const parsed = campaignBodySchema.partial().safeParse(req.body);
    if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
      res.status(400).json({ error: "Dados inv\xE1lidos." });
      return;
    }
    const [updated] = await db.update(campaigns).set(parsed.data).where(eq3(campaigns.id, id)).returning();
    res.json({ campaign: updated });
  } catch (error) {
    console.error("Update campaign error:", error);
    res.status(500).json({ error: "Erro ao atualizar campanha." });
  }
});
app.delete("/api/admin/campaigns/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params["id"]);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: "ID inv\xE1lido." });
      return;
    }
    await db.delete(campaigns).where(eq3(campaigns.id, id));
    res.json({ ok: true });
  } catch (error) {
    console.error("Delete campaign error:", error);
    res.status(500).json({ error: "Erro ao remover campanha." });
  }
});
app.get("/api/admin/discounts", requireAuth, requireAdmin, async (_req, res) => {
  try {
    const rows = await db.select().from(discountCodes).orderBy(desc(discountCodes.createdAt));
    res.json({ discounts: rows });
  } catch (error) {
    console.error("Admin discounts error:", error);
    res.status(500).json({ error: "Erro ao listar c\xF3digos de desconto." });
  }
});
app.post("/api/admin/discounts", requireAuth, requireAdmin, async (req, res) => {
  try {
    const parsed = discountBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Dados do c\xF3digo de desconto inv\xE1lidos." });
      return;
    }
    const [created] = await db.insert(discountCodes).values({
      code: parsed.data.code,
      discountPercent: parsed.data.discountPercent,
      minOrderCents: parsed.data.minOrderCents ?? 0,
      maxUses: parsed.data.maxUses ?? null,
      isActive: parsed.data.isActive ?? true,
      expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null
    }).returning();
    res.status(201).json({ discount: created });
  } catch (error) {
    console.error("Create discount error:", error);
    res.status(500).json({ error: "Erro ao criar c\xF3digo (verifique se j\xE1 existe)." });
  }
});
app.patch("/api/admin/discounts/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params["id"]);
    const parsed = discountBodySchema.partial().safeParse(req.body);
    if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
      res.status(400).json({ error: "Dados inv\xE1lidos." });
      return;
    }
    const [updated] = await db.update(discountCodes).set({
      ...parsed.data,
      expiresAt: parsed.data.expiresAt === void 0 ? void 0 : parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null
    }).where(eq3(discountCodes.id, id)).returning();
    res.json({ discount: updated });
  } catch (error) {
    console.error("Update discount error:", error);
    res.status(500).json({ error: "Erro ao atualizar c\xF3digo." });
  }
});
app.delete("/api/admin/discounts/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params["id"]);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: "ID inv\xE1lido." });
      return;
    }
    await db.delete(discountCodes).where(eq3(discountCodes.id, id));
    res.json({ ok: true });
  } catch (error) {
    console.error("Delete discount error:", error);
    res.status(500).json({ error: "Erro ao remover c\xF3digo." });
  }
});
app.use("/api", (_req, res) => {
  res.status(404).json({ error: "Endpoint n\xE3o encontrado." });
});
app.use((err, _req, res, _next) => {
  console.error("Unhandled API error:", err);
  if (!res.headersSent) {
    res.status(500).json({ error: "Ocorreu um erro inesperado no servidor." });
  }
});
var server_app_default = app;
export {
  app,
  server_app_default as default
};
