"use server";

import { eq } from "drizzle-orm";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";

import { db } from "@/db";
import { categories } from "@/db/schema";
import { pgError } from "@/lib/admin-catalog";
import { formValues, isUuid, parseCategoryInput, type AdminFormState } from "@/lib/admin-shared";
import { requireAdmin } from "@/lib/session";

/**
 * Category writes. Public POST endpoints: `requireAdmin()` comes first,
 * input is re-validated, and every write ends with `updateTag("products")`
 * (collections, home tiles and product pages all read categories).
 */

const INVALID: AdminFormState = { ok: false, message: "Something went wrong. Reload and try again." };

function slugTaken(error: unknown, values: Record<string, string>): AdminFormState | null {
  if (pgError(error)?.code !== "23505") return null;
  return {
    ok: false,
    message: "Please fix the highlighted fields.",
    errors: { slug: "Another category already uses this slug." },
    values,
  };
}

export async function createCategory(_prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  await requireAdmin("/admin/categories");

  const values = formValues(formData);
  const input = parseCategoryInput(formData);
  if (!input.ok) {
    return { ok: false, message: "Please fix the highlighted fields.", errors: input.errors, values };
  }

  try {
    await db.insert(categories).values(input.value);
  } catch (error) {
    const handled = slugTaken(error, values);
    if (handled) return handled;
    throw error;
  }

  updateTag("products");
  // No `values`: the form resets, ready for the next category.
  return { ok: true, message: `${input.value.name} created.` };
}

export async function updateCategory(_prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  await requireAdmin("/admin/categories");

  const id = formData.get("id");
  if (!isUuid(id)) return INVALID;

  const values = formValues(formData);
  const input = parseCategoryInput(formData);
  if (!input.ok) {
    return { ok: false, message: "Please fix the highlighted fields.", errors: input.errors, values };
  }

  let updated;
  try {
    updated = await db
      .update(categories)
      .set(input.value)
      .where(eq(categories.id, id))
      .returning({ id: categories.id });
  } catch (error) {
    const handled = slugTaken(error, values);
    if (handled) return handled;
    throw error;
  }
  if (updated.length === 0) return { ok: false, message: "This category no longer exists." };

  updateTag("products");
  return { ok: true, message: "Category saved.", values };
}

/**
 * Deletes an empty category. The `products.category_id` foreign key is
 * `ON DELETE RESTRICT`, so the database refuses if any product still uses it.
 */
export async function deleteCategory(_prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  await requireAdmin("/admin/categories");

  const id = formData.get("id");
  if (!isUuid(id)) return INVALID;

  try {
    await db.delete(categories).where(eq(categories.id, id));
  } catch (error) {
    if (pgError(error)?.code === "23503") {
      return { ok: false, message: "Move or remove its products first." };
    }
    throw error;
  }

  updateTag("products");
  redirect("/admin/categories");
}
