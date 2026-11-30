import "server-only";

import { inArray } from "drizzle-orm";
import { cookies } from "next/headers";

import { db } from "@/db";
import { products } from "@/db/schema";
import {
  CART_COOKIE,
  MAX_LINE_QTY,
  MAX_LINES,
  lineKey,
  type Cart,
  type CartLine,
} from "@/lib/cart-shared";

/**
 * Guest cart kept in a cookie (ids, sizes and quantities only). Price and
 * stock are read live from the DB on every render and every action.
 *
 * These reads are deliberately NOT `"use cache"`: unlike catalog pages, the
 * cart must reflect current price and stock. Only call them from request-time
 * code (the `/cart` page inside `<Suspense>`, and cart server actions), never
 * from a route with `ensureStatic = "navigation"`.
 */

export type StoredLine = { p: string; s: string | null; q: number };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isProductId(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}

/** Parses the cookie defensively: bad entries are dropped, duplicates merged. */
export async function readCartCookie(): Promise<StoredLine[]> {
  const raw = (await cookies()).get(CART_COOKIE)?.value;
  if (!raw) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];

  const merged = new Map<string, StoredLine>();
  for (const entry of parsed) {
    if (!entry || typeof entry !== "object") continue;
    const { p, s, q } = entry as Record<string, unknown>;
    if (!isProductId(p)) continue;
    if (s !== null && (typeof s !== "string" || s.length === 0 || s.length > 32)) continue;
    if (!Number.isInteger(q) || (q as number) < 1) continue;
    const key = lineKey(p, s);
    const prev = merged.get(key);
    merged.set(key, { p, s, q: Math.min((prev?.q ?? 0) + (q as number), MAX_LINE_QTY) });
  }
  return [...merged.values()].slice(0, MAX_LINES);
}

export async function writeCartCookie(lines: StoredLine[]) {
  const store = await cookies();
  if (lines.length === 0) {
    store.delete(CART_COOKIE);
    return;
  }
  store.set(CART_COOKIE, JSON.stringify(lines), {
    // Readable by the browser on purpose: the header count is computed
    // client-side so static product pages never read cookies on the server.
    // The value holds no secrets and the server re-validates all of it.
    httpOnly: false,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export type LiveProduct = {
  id: string;
  slug: string;
  name: string;
  color: string;
  priceCents: number;
  image: { src: string; alt: string } | null;
  sized: boolean;
  /** Units per size label; one-size products use the key `""`. */
  stock: Map<string, number>;
};

/** Uncached: current price and stock for the given product ids. */
export async function loadLiveProducts(ids: string[]): Promise<Map<string, LiveProduct>> {
  const unique = [...new Set(ids)];
  if (unique.length === 0) return new Map();
  const rows = await db.query.products.findMany({
    where: inArray(products.id, unique),
    with: { stock: true },
  });
  return new Map(
    rows.map((r) => [
      r.id,
      {
        id: r.id,
        slug: r.slug,
        name: r.name,
        color: r.color,
        priceCents: r.priceCents,
        image: r.images[0] ?? null,
        sized: r.stock.some((s) => s.size !== null),
        stock: new Map(r.stock.map((s) => [s.size ?? "", s.quantity])),
      },
    ]),
  );
}

/**
 * Units of this product/size the customer may hold, or null if the size
 * doesn't belong to the product (unknown size, or a size on a one-size piece).
 */
export function availableFor(product: LiveProduct, size: string | null): number | null {
  if (product.sized !== (size !== null)) return null;
  const units = product.stock.get(size ?? "");
  return units === undefined ? null : Math.max(0, units);
}

export function maxFor(available: number) {
  return Math.min(available, MAX_LINE_QTY);
}

/**
 * Drops lines that no longer exist or are sold out and clamps the rest to
 * current stock. Actions run this before every write, so a stale cookie is
 * corrected on the next change.
 */
export function normalize(lines: StoredLine[], live: Map<string, LiveProduct>): StoredLine[] {
  return lines.flatMap((l) => {
    const product = live.get(l.p);
    const available = product ? availableFor(product, l.s) : null;
    if (!available) return [];
    return [{ ...l, q: Math.min(l.q, maxFor(available)) }];
  });
}

export function itemCount(lines: StoredLine[]) {
  return lines.reduce((sum, l) => sum + l.q, 0);
}

/** The cart as shown on `/cart`, with live prices and stock-clamped quantities. */
export async function getCart(): Promise<Cart> {
  const stored = await readCartCookie();
  const live = await loadLiveProducts(stored.map((l) => l.p));

  const lines: CartLine[] = stored.flatMap((l) => {
    const product = live.get(l.p);
    // Deleted products, or sizes that no longer exist, simply disappear.
    if (!product) return [];
    const available = availableFor(product, l.s);
    if (available === null) return [];

    const max = maxFor(available);
    const quantity = Math.min(l.q, max);
    return [
      {
        key: lineKey(l.p, l.s),
        productId: product.id,
        slug: product.slug,
        name: product.name,
        color: product.color,
        image: product.image,
        size: l.s,
        unitPriceCents: product.priceCents,
        quantity,
        maxQuantity: max,
        lineTotalCents: product.priceCents * quantity,
        notice: max === 0 ? "unavailable" : quantity < l.q ? "reduced" : undefined,
      },
    ];
  });

  const available = lines.filter((l) => l.notice !== "unavailable");
  return {
    lines,
    subtotalCents: available.reduce((sum, l) => sum + l.lineTotalCents, 0),
    itemCount: available.reduce((sum, l) => sum + l.quantity, 0),
  };
}
