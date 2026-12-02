"use server";

import { refresh, updateTag } from "next/cache";

import { parseStockUpdate, type AdminFormState } from "@/lib/admin-shared";
import { adjustStock, setStockIfUnchanged } from "@/lib/inventory";
import { requireAdmin } from "@/lib/session";

/**
 * Sets (`intent=set`) or adjusts (`intent=adjust`) one stock line. A public
 * POST endpoint: `requireAdmin()` runs before the input is even parsed, and
 * every value is re-validated here. The SQL lives in `src/lib/inventory.ts`:
 * "set" is compare-and-set against the quantity the admin saw, "adjust" is
 * relative and bounded, so neither can undo a concurrent sale.
 */
export async function updateStock(_prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  await requireAdmin("/admin/stock");

  const parsed = parseStockUpdate(formData);
  if (!parsed.ok) return { ok: false, message: parsed.message };
  const update = parsed.value;

  if (update.intent === "set" && update.quantity === update.expected) {
    return { ok: true, message: "No change." };
  }

  const result =
    update.intent === "set"
      ? await setStockIfUnchanged(update.stockId, update.expected, update.quantity)
      : await adjustStock(update.stockId, update.delta);

  if (!result.ok) {
    if (result.reason === "missing") return { ok: false, message: "This stock line no longer exists." };
    refresh(); // Show the live quantity.
    if (result.reason === "changed") {
      return {
        ok: false,
        message: `Changed to ${result.current} since you loaded this page. Check it and save again.`,
      };
    }
    return {
      ok: false,
      message:
        update.intent === "adjust" && update.delta < 0
          ? `Only ${result.current} in stock: can't remove ${-update.delta}.`
          : `That would exceed the maximum; ${result.current} in stock now.`,
    };
  }

  // Storefront reads are cached under "products": expire them now.
  updateTag("products");
  return { ok: true, message: `Saved: ${result.quantity} units.` };
}
