/**
 * Replaces the catalog with the sample data in `./data.ts`.
 * Run with `npm run db:seed` after `npm run db:migrate`. Every statement goes
 * in one `db.batch`, which Neon runs as a single transaction, so a failed seed
 * leaves the previous catalog in place and re-running it is safe.
 */

import { randomUUID } from "node:crypto";

import { db } from "@/db";
import { categories, products, productStock } from "@/db/schema";

import { seedCategories, seedProducts } from "./data";

type StockRow = typeof productStock.$inferInsert;

async function main() {
  const categoryIds = new Map(seedCategories.map((c) => [c.slug, randomUUID()]));

  const categoryRows = seedCategories.map((c, i) => ({
    id: categoryIds.get(c.slug)!,
    slug: c.slug,
    name: c.name,
    eyebrow: c.eyebrow ?? null,
    imageUrl: c.image ?? null,
    featured: c.featured ?? false,
    position: i,
  }));

  // Stagger created_at so "oldest first" ordering matches the array order.
  const start = Date.now() - seedProducts.length * 60_000;

  const productRows = seedProducts.map((p, i) => {
    const categoryId = categoryIds.get(p.categorySlug);
    if (!categoryId) throw new Error(`Unknown category "${p.categorySlug}" for ${p.slug}`);
    if (p.sizes && p.stock !== undefined) {
      throw new Error(`${p.slug} has both sizes and a one-size stock count`);
    }
    return {
      id: randomUUID(),
      categoryId,
      slug: p.slug,
      reference: p.reference,
      name: p.name,
      color: p.color,
      description: p.description,
      priceCents: Math.round(p.price * 100),
      badge: p.badge ?? null,
      images: p.images,
      details: p.details,
      createdAt: new Date(start + i * 60_000),
    };
  });

  const stockRows = seedProducts.flatMap((p, i): StockRow[] => {
    const productId = productRows[i].id;
    return p.sizes
      ? p.sizes.map((s, position) => ({ productId, size: s.label, quantity: s.stock, position }))
      : [{ productId, size: null, quantity: p.stock ?? 0, position: 0 }];
  });

  await db.batch([
    db.delete(productStock),
    db.delete(products),
    db.delete(categories),
    db.insert(categories).values(categoryRows),
    db.insert(products).values(productRows),
    db.insert(productStock).values(stockRows),
  ]);

  console.log(
    `Seeded ${categoryRows.length} categories, ${productRows.length} products, ${stockRows.length} stock rows.`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
