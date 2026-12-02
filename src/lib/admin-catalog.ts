import "server-only";

import { and, asc, count, eq, getTableColumns, ilike, lte, or } from "drizzle-orm";

import { db } from "@/db";
import { categories, products, productStock } from "@/db/schema";
import { escapeLike, STOCK_PAGE_SIZE, type StockQuery } from "@/lib/admin-shared";
import { LOW_STOCK_THRESHOLD } from "@/lib/catalog";

/**
 * Catalog reads for `/admin`. Deliberately **uncached** (like `src/lib/cart.ts`):
 * admins must see live rows, including stock that `markOrderPaid` just
 * decremented. Only import from admin pages and actions, which call
 * `requireAdmin()` first. Storefront reads stay in `src/lib/products.ts`.
 */

/** Every product with its category name and stock rows, by name. */
export function listAdminProducts() {
  return db.query.products.findMany({
    columns: {
      id: true,
      slug: true,
      name: true,
      reference: true,
      priceCents: true,
      images: true,
      badge: true,
    },
    orderBy: [asc(products.name)],
    with: {
      category: { columns: { name: true } },
      stock: { columns: { size: true, quantity: true }, orderBy: [asc(productStock.position)] },
    },
  });
}

export type AdminProductSummary = Awaited<ReturnType<typeof listAdminProducts>>[number];

/** One product with its stock rows (in size order), or undefined. */
export function getAdminProduct(id: string) {
  return db.query.products.findFirst({
    where: eq(products.id, id),
    with: { stock: { orderBy: [asc(productStock.position)] } },
  });
}

export type AdminProduct = NonNullable<Awaited<ReturnType<typeof getAdminProduct>>>;

/** For the category select on product forms. */
export function listCategoryOptions() {
  return db
    .select({ id: categories.id, name: categories.name })
    .from(categories)
    .orderBy(asc(categories.position), asc(categories.name));
}

/** All categories in display order, with how many products each holds. */
export function listCategoriesWithCounts() {
  return db
    .select({ ...getTableColumns(categories), productCount: count(products.id) })
    .from(categories)
    .leftJoin(products, eq(products.categoryId, categories.id))
    .groupBy(categories.id)
    .orderBy(asc(categories.position), asc(categories.name));
}

export async function getCategoryWithCount(id: string) {
  const [row] = await db
    .select({ ...getTableColumns(categories), productCount: count(products.id) })
    .from(categories)
    .leftJoin(products, eq(products.categoryId, categories.id))
    .where(eq(categories.id, id))
    .groupBy(categories.id);
  return row;
}

/**
 * One page of stock lines (product × size), grouped by product name, plus the
 * total matching count. `q` matches product name or reference (LIKE-escaped).
 */
export async function listStockRows({ q, categoryId, lowOnly, page }: StockQuery) {
  const where = and(
    q
      ? or(
          ilike(products.name, `%${escapeLike(q)}%`),
          ilike(products.reference, `%${escapeLike(q)}%`),
        )
      : undefined,
    categoryId ? eq(products.categoryId, categoryId) : undefined,
    lowOnly ? lte(productStock.quantity, LOW_STOCK_THRESHOLD) : undefined,
  );
  const base = () =>
    db
      .select({
        id: productStock.id,
        size: productStock.size,
        quantity: productStock.quantity,
        updatedAt: productStock.updatedAt,
        productId: products.id,
        productName: products.name,
        productSlug: products.slug,
        reference: products.reference,
        category: categories.name,
      })
      .from(productStock)
      .innerJoin(products, eq(products.id, productStock.productId))
      .innerJoin(categories, eq(categories.id, products.categoryId))
      .where(where);

  const [rows, [{ total }]] = await Promise.all([
    base()
      .orderBy(asc(products.name), asc(products.id), asc(productStock.position))
      .limit(STOCK_PAGE_SIZE)
      .offset((page - 1) * STOCK_PAGE_SIZE),
    db
      .select({ total: count() })
      .from(productStock)
      .innerJoin(products, eq(products.id, productStock.productId))
      .where(where),
  ]);
  return { rows, total };
}

export type AdminStockRow = Awaited<ReturnType<typeof listStockRows>>["rows"][number];

/**
 * The Postgres error behind a failed query (Drizzle and the Neon driver wrap
 * it in `cause`): `code` such as 23505 (unique) or 23503 (foreign key), and
 * the violated `constraint` name.
 */
export function pgError(error: unknown): { code?: string; constraint?: string } | null {
  for (
    let e = error as { code?: unknown; constraint?: unknown; cause?: unknown } | undefined;
    e && typeof e === "object";
    e = e.cause as typeof e
  ) {
    if (typeof e.code === "string" && /^[0-9A-Z]{5}$/.test(e.code)) {
      return { code: e.code, constraint: typeof e.constraint === "string" ? e.constraint : undefined };
    }
  }
  return null;
}
