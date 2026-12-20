import { eq, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  IMG,
  SEED_CAMPAIGNS,
  SEED_CATEGORIES,
  SEED_DISCOUNTS,
  SEED_PRODUCTS,
} from './catalog-defaults.ts';
import {
  campaigns,
  categories,
  discountCodes,
  products,
} from './schema.ts';

export { IMG };

export async function ensureSeedData(): Promise<void> {
  try {
    const existingCats = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(categories);
    if ((existingCats[0]?.count ?? 0) === 0) {
      for (const cat of SEED_CATEGORIES) {
        await db.insert(categories).values(cat).onConflictDoNothing({ target: categories.slug });
      }
    }

    const existingProds = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(products);
    if ((existingProds[0]?.count ?? 0) === 0) {
      const allCats = await db.select().from(categories);
      const catIdBySlug = new Map(allCats.map((c) => [c.slug, c.id]));

      for (const p of SEED_PRODUCTS) {
        const categoryId = catIdBySlug.get(p.categorySlug) ?? null;
        await db
          .insert(products)
          .values({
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
            isActive: true,
          })
          .onConflictDoNothing({ target: products.slug });
      }
    }

    const existingCampaigns = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(campaigns);
    if ((existingCampaigns[0]?.count ?? 0) === 0) {
      for (const c of SEED_CAMPAIGNS) {
        await db.insert(campaigns).values(c);
      }
    }

    const existingDiscounts = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(discountCodes);
    if ((existingDiscounts[0]?.count ?? 0) === 0) {
      for (const d of SEED_DISCOUNTS) {
        await db
          .insert(discountCodes)
          .values(d)
          .onConflictDoNothing({ target: discountCodes.code });
      }
    }
  } catch (err) {
    console.error('Seed check error:', err);
  }
}

export async function getCategoryBySlug(slug: string) {
  const [cat] = await db.select().from(categories).where(eq(categories.slug, slug)).limit(1);
  return cat ?? null;
}
