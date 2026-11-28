"use server";

import { revalidateTag } from "next/cache";
import { requireAdmin } from "@/lib/session";

export type AdminActionState = { message: string } | null;

/**
 * Marks every cached catalog read stale so the next visit refetches from the DB
 * (e.g. after editing products or stock in Drizzle Studio).
 * Server actions are public POST endpoints: every admin action calls
 * `requireAdmin()` first and never trusts that the caller saw the admin page.
 */
export async function refreshCatalog(): Promise<AdminActionState> {
  await requireAdmin();
  revalidateTag("products", "max");
  return { message: "Catalog cache refreshed." };
}
