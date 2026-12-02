"use server";

import { randomUUID } from "node:crypto";

import { and, eq, isNotNull, sql } from "drizzle-orm";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";

import { db } from "@/db";
import { products, productStock } from "@/db/schema";
import { pgError } from "@/lib/admin-catalog";
import {
  formValues,
  isUuid,
  MAX_SIZES,
  parseProductInput,
  parseSizeLabel,
  parseSizing,
  type AdminFormState,
} from "@/lib/admin-shared";
import { requireAdmin } from "@/lib/session";

/**
 * Product writes. Server actions are public POST endpoints: each one calls
 * `requireAdmin()` before reading its input, and re-validates everything.
 * Writes end with `updateTag("products")`, so the storefront's cached
 * catalog reads expire at once (read-your-own-writes).
 */

const INVALID: AdminFormState = { ok: false, message: "Something went wrong. Reload and try again." };

/** Turns a unique violation on slug or reference into a field error. */
function uniqueError(error: unknown, values: Record<string, string>): AdminFormState | null {
  const pg = pgError(error);
  if (pg?.code !== "23505") return null;
  const field = pg.constraint?.includes("reference") ? "reference" : "slug";
  return {
    ok: false,
    message: "Please fix the highlighted fields.",
    errors: { [field]: `Another product already uses this ${field}.` },
    values,
  };
}

function foreignKeyError(error: unknown, values: Record<string, string>): AdminFormState | null {
  if (pgError(error)?.code !== "23503") return null;
  return { ok: false, errors: { categoryId: "That category no longer exists." }, values };
}

export async function createProduct(_prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  await requireAdmin("/admin/products/new");

  const values = formValues(formData);
  const input = parseProductInput(formData);
  const sizing = parseSizing(formData);
  if (!input.ok || !sizing.ok) {
    return {
      ok: false,
      message: "Please fix the highlighted fields.",
      errors: { ...(input.ok ? {} : input.errors), ...(sizing.ok ? {} : sizing.errors) },
      values,
    };
  }

  const id = randomUUID();
  const stockRows =
    sizing.value.kind === "one"
      ? [{ productId: id, size: null, quantity: sizing.value.stock, position: 0 }]
      : sizing.value.sizes.map((size, position) => ({ productId: id, size, quantity: 0, position }));

  try {
    // One batch = one transaction: never a product without stock rows.
    await db.batch([
      db.insert(products).values({ id, ...input.value }),
      db.insert(productStock).values(stockRows),
    ]);
  } catch (error) {
    const handled = uniqueError(error, values) ?? foreignKeyError(error, values);
    if (handled) return handled;
    throw error;
  }

  updateTag("products");
  redirect(`/admin/products/${id}?created=1`);
}

export async function updateProduct(_prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  await requireAdmin("/admin/products");

  const id = formData.get("id");
  if (!isUuid(id)) return INVALID;

  const values = formValues(formData);
  const input = parseProductInput(formData);
  if (!input.ok) {
    return { ok: false, message: "Please fix the highlighted fields.", errors: input.errors, values };
  }

  let updated;
  try {
    updated = await db
      .update(products)
      .set(input.value)
      .where(eq(products.id, id))
      .returning({ id: products.id });
  } catch (error) {
    const handled = uniqueError(error, values) ?? foreignKeyError(error, values);
    if (handled) return handled;
    throw error;
  }
  if (updated.length === 0) return { ok: false, message: "This product no longer exists." };

  updateTag("products");
  return { ok: true, message: "Product saved.", values };
}

/** Adds a size (0 units) after the existing ones. Sized products only. */
export async function addSize(_prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  await requireAdmin("/admin/products");

  const productId = formData.get("productId");
  if (!isUuid(productId)) return INVALID;
  const label = parseSizeLabel(formData.get("size"));
  if (!label) return { ok: false, message: "A size must be 1–16 characters." };

  const rows = await db
    .select({ size: productStock.size, position: productStock.position })
    .from(productStock)
    .where(eq(productStock.productId, productId));
  if (rows.length === 0) return { ok: false, message: "This product no longer exists." };
  if (rows.some((r) => r.size === null)) {
    return { ok: false, message: "One-size products can't have sizes." };
  }
  if (rows.length >= MAX_SIZES) return { ok: false, message: `At most ${MAX_SIZES} sizes.` };

  try {
    await db.insert(productStock).values({
      productId,
      size: label,
      quantity: 0,
      position: Math.max(...rows.map((r) => r.position)) + 1,
    });
  } catch (error) {
    if (pgError(error)?.code === "23505") return { ok: false, message: `Size ${label} already exists.` };
    throw error;
  }

  updateTag("products");
  return { ok: true, message: `Size ${label} added with 0 units.` };
}

/**
 * Removes a size, only while it has 0 units and isn't the product's last
 * size: one statement, so a concurrent restock or removal can't slip in.
 * (A pending order for a removed size is flagged `stock_conflict` if paid.)
 */
export async function removeSize(_prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  await requireAdmin("/admin/products");

  const stockId = formData.get("stockId");
  if (!isUuid(stockId)) return INVALID;

  const deleted = await db
    .delete(productStock)
    .where(
      and(
        eq(productStock.id, stockId),
        eq(productStock.quantity, 0),
        isNotNull(productStock.size),
        // Explicit names: the outer `product_stock` is the row being deleted.
        sql`(SELECT count(*) FROM product_stock s WHERE s.product_id = product_stock.product_id) > 1`,
      ),
    )
    .returning({ size: productStock.size });

  if (deleted.length === 0) {
    return {
      ok: false,
      message: "Only a size with 0 units can be removed, and a product keeps at least one size.",
    };
  }

  updateTag("products");
  return { ok: true, message: `Size ${deleted[0].size} removed.` };
}
