import "server-only";

import { and, eq, sql } from "drizzle-orm";

import { db } from "@/db";
import { productStock } from "@/db/schema";
import { MAX_QUANTITY } from "@/lib/admin-shared";

/**
 * Stock writes for the admin. Each is ONE SQL statement (the neon-http driver
 * has no interactive transactions), so it is atomic and safe next to
 * `markOrderPaid`, which decrements stock concurrently.
 *
 * These don't check the caller's role or touch the cache: the server action
 * calls `requireAdmin()` first and `updateTag("products")` after a success.
 */

export type StockWriteResult =
  | { ok: true; quantity: number }
  | { ok: false; reason: "missing" }
  | { ok: false; reason: "changed" | "out_of_range"; current: number };

async function currentQuantity(stockId: string) {
  const row = await db.query.productStock.findFirst({
    where: eq(productStock.id, stockId),
    columns: { quantity: true },
  });
  return row?.quantity;
}

async function failure(stockId: string, reason: "changed" | "out_of_range"): Promise<StockWriteResult> {
  const current = await currentQuantity(stockId);
  return current === undefined ? { ok: false, reason: "missing" } : { ok: false, reason, current };
}

/**
 * Sets an absolute quantity, only if the row still holds `expected` (what the
 * admin was looking at). A sale confirmed meanwhile makes this fail with
 * `changed` instead of being silently overwritten.
 */
export async function setStockIfUnchanged(
  stockId: string,
  expected: number,
  quantity: number,
): Promise<StockWriteResult> {
  const [row] = await db
    .update(productStock)
    .set({ quantity })
    .where(and(eq(productStock.id, stockId), eq(productStock.quantity, expected)))
    .returning({ quantity: productStock.quantity });
  return row ? { ok: true, quantity: row.quantity } : failure(stockId, "changed");
}

/**
 * Adds `delta` (negative to remove) relative to the current quantity, so it
 * composes with concurrent sales. Refused (`out_of_range`) if the result
 * would fall outside 0..MAX_QUANTITY; the `quantity >= 0` check constraint
 * is the backstop.
 */
export async function adjustStock(stockId: string, delta: number): Promise<StockWriteResult> {
  const [row] = await db
    .update(productStock)
    .set({ quantity: sql`${productStock.quantity} + ${delta}` })
    .where(
      and(
        eq(productStock.id, stockId),
        sql`${productStock.quantity} + ${delta} BETWEEN 0 AND ${MAX_QUANTITY}`,
      ),
    )
    .returning({ quantity: productStock.quantity });
  return row ? { ok: true, quantity: row.quantity } : failure(stockId, "out_of_range");
}
