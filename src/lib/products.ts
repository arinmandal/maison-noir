import "server-only";

import { asc, desc, eq, inArray, ne, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";

import { db } from "@/db";
import { categories, products, productStock } from "@/db/schema";
import type { Category, Collection, Product } from "@/lib/catalog";

/**
 * Catalog reads. Every function is cached (`hours` profile, tagged
 * "products") so pages that use them still prerender; after changing catalog
 * or stock rows, call `revalidateTag("products")` to refresh them.
 */

const withRelations = {
  category: true as const,
  stock: { orderBy: [asc(productStock.position)] },
};

type ProductRow = typeof products.$inferSelect & {
  category: typeof categories.$inferSelect;
  stock: (typeof productStock.$inferSelect)[];
};

function toProduct(row: ProductRow): Product {
  const sized = row.stock.filter((s) => s.size !== null);
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category.name,
    categorySlug: row.category.slug,
    categoryId: row.categoryId,
    price: row.priceCents / 100,
    images: row.images,
    badge: row.badge ?? undefined,
    color: row.color,
    reference: row.reference,
    description: row.description,
    details: row.details,
    ...(sized.length > 0
      ? { sizes: sized.map((s) => ({ label: s.size!, stock: s.quantity })) }
      : { stock: row.stock[0]?.quantity ?? 0 }),
  };
}

/**
 * Only slugs that exist in the catalog reach the per-slug cache, so requests
 * for made-up slugs can't create unbounded cache entries or DB queries.
 */
export async function getProduct(slug: string): Promise<Product | undefined> {
  if (!(await getProductSlugs()).includes(slug)) return undefined;
  return getListedProduct(slug);
}

async function getListedProduct(slug: string): Promise<Product | undefined> {
  "use cache";
  cacheLife("hours");
  cacheTag("products", `product:${slug}`);

  const row = await db.query.products.findFirst({
    where: eq(products.slug, slug),
    with: withRelations,
  });
  return row ? toProduct(row) : undefined;
}

export async function getProductSlugs(): Promise<string[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("products");

  const rows = await db.select({ slug: products.slug }).from(products).orderBy(asc(products.createdAt));
  return rows.map((r) => r.slug);
}

/** Products for the given slugs, in the order given; unknown slugs are skipped. */
export async function getProductsBySlugs(slugs: string[]): Promise<Product[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("products");

  if (slugs.length === 0) return [];
  const rows = await db.query.products.findMany({
    where: inArray(products.slug, slugs),
    with: withRelations,
  });
  const bySlug = new Map(rows.map((r) => [r.slug, r]));
  return slugs.flatMap((s) => {
    const row = bySlug.get(s);
    return row ? [toProduct(row)] : [];
  });
}

/**
 * The whole catalog, newest first, for in-memory search. One cache entry, so
 * search queries never create per-query cache entries or DB queries.
 */
export async function getAllProducts(): Promise<Product[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("products");

  const rows = await db.query.products.findMany({
    orderBy: [desc(products.createdAt), asc(products.slug)],
    with: withRelations,
  });
  return rows.map(toProduct);
}

/** The most recently added products, newest first. */
export async function getNewArrivals(limit = 12): Promise<Product[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("products");

  const rows = await db.query.products.findMany({
    orderBy: [desc(products.createdAt), asc(products.slug)],
    limit,
    with: withRelations,
  });
  return rows.map(toProduct);
}

/** Same-category products first, then the rest of the catalog. */
export async function getRelatedProducts(
  product: Pick<Product, "id" | "categoryId">,
  limit = 4,
): Promise<Product[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("products");

  const rows = await db.query.products.findMany({
    where: ne(products.id, product.id),
    orderBy: [desc(sql`${products.categoryId} = ${product.categoryId}`), asc(products.createdAt)],
    limit,
    with: withRelations,
  });
  return rows.map(toProduct);
}

/**
 * A category and its products, newest first. Like `getProduct`, only slugs
 * that exist reach the per-slug cache.
 */
export async function getCategory(slug: string): Promise<Category | undefined> {
  if (!(await getCategorySlugs()).includes(slug)) return undefined;
  return getListedCategory(slug);
}

async function getListedCategory(slug: string): Promise<Category | undefined> {
  "use cache";
  cacheLife("hours");
  cacheTag("products", `category:${slug}`);

  const row = await db.query.categories.findFirst({
    where: eq(categories.slug, slug),
    with: {
      products: {
        orderBy: [desc(products.createdAt), asc(products.slug)],
        with: { stock: withRelations.stock },
      },
    },
  });
  if (!row) return undefined;
  return {
    slug: row.slug,
    name: row.name,
    eyebrow: row.eyebrow ?? undefined,
    products: row.products.map((p) => toProduct({ ...p, category: row })),
  };
}

export async function getCategorySlugs(): Promise<string[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("products");

  const rows = await db.select({ slug: categories.slug }).from(categories).orderBy(asc(categories.position));
  return rows.map((r) => r.slug);
}

/** Categories shown as tiles on the home page. */
export async function getHomeCategories(): Promise<Collection[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("products");

  const rows = await db
    .select()
    .from(categories)
    .where(eq(categories.featured, true))
    .orderBy(asc(categories.position));
  // A tile needs an image; skip featured categories that don't have one yet.
  return rows.flatMap((c) =>
    c.imageUrl ? [{ slug: c.slug, title: c.name, eyebrow: c.eyebrow ?? "", image: c.imageUrl }] : [],
  );
}
