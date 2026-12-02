"use client";

import { useActionState } from "react";

import { Field } from "@/components/auth-form";
import { IMAGE_URL_PREFIX, type AdminFormState } from "@/lib/admin-shared";

import { FormMessage } from "../admin-ui";
import { createCategory, deleteCategory, updateCategory } from "./actions";

export type CategoryFormDefaults = {
  id: string;
  name: string;
  slug: string;
  eyebrow: string | null;
  imageUrl: string | null;
  featured: boolean;
  position: number;
};

/** Create (no `category`) or edit form for a category. */
export function CategoryForm({ category }: { category?: CategoryFormDefaults }) {
  const [state, action, pending] = useActionState<AdminFormState, FormData>(
    category ? updateCategory : createCategory,
    null,
  );
  const v = state?.values;
  const e = state?.errors ?? {};
  const val = (key: string, fallback: string) => v?.[key] ?? fallback;
  const idPrefix = category ? "category" : "new-category";

  return (
    <form action={action} noValidate aria-busy={pending} className="flex flex-col gap-6">
      {category && <input type="hidden" name="id" value={category.id} />}
      <fieldset disabled={pending} className="grid gap-6 md:grid-cols-2">
        <legend className="sr-only">Category details</legend>
        <Field id={`${idPrefix}-name`} name="name" label="Name" defaultValue={val("name", category?.name ?? "")} error={e.name} maxLength={60} />
        <Field
          id={`${idPrefix}-slug`}
          name="slug"
          label="Slug"
          required={false}
          defaultValue={val("slug", category?.slug ?? "")}
          error={e.slug}
          hint={category ? "Changes the collection URL; old links will 404." : "Leave empty to generate it from the name."}
          maxLength={80}
        />
        <Field
          id={`${idPrefix}-eyebrow`}
          name="eyebrow"
          label="Eyebrow"
          required={false}
          defaultValue={val("eyebrow", category?.eyebrow ?? "")}
          error={e.eyebrow}
          hint="Short kicker above the name, e.g. “Leather goods”."
          maxLength={60}
        />
        <Field
          id={`${idPrefix}-position`}
          name="position"
          label="Position"
          inputMode="numeric"
          defaultValue={val("position", String(category?.position ?? 0))}
          error={e.position}
          hint="Lower numbers come first."
        />
        <div className="md:col-span-2">
          <Field
            id={`${idPrefix}-imageUrl`}
            name="imageUrl"
            label="Tile image URL"
            type="url"
            required={false}
            defaultValue={val("imageUrl", category?.imageUrl ?? "")}
            error={e.imageUrl}
            hint={`Needed to feature it on the home page. Starts with ${IMAGE_URL_PREFIX}`}
          />
        </div>
        <label className="flex items-center gap-3 text-body md:col-span-2">
          <input
            type="checkbox"
            name="featured"
            defaultChecked={v ? v.featured === "on" : (category?.featured ?? false)}
            className="size-4 accent-ink"
          />
          Feature as a home page tile
        </label>
      </fieldset>
      <div className="flex flex-wrap items-center gap-6">
        <button type="submit" className="btn btn-primary btn-sm" disabled={pending}>
          {pending ? "Saving…" : category ? "Save category" : "Create category"}
        </button>
        <FormMessage state={state} />
      </div>
    </form>
  );
}

/** Only rendered for categories with no products; the DB enforces it anyway. */
export function DeleteCategoryForm({ id }: { id: string }) {
  const [state, action, pending] = useActionState<AdminFormState, FormData>(deleteCategory, null);
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!confirm("Delete this category? This can't be undone.")) event.preventDefault();
      }}
      className="flex flex-wrap items-center gap-4"
    >
      <input type="hidden" name="id" value={id} />
      <button type="submit" className="btn btn-secondary btn-sm text-danger" disabled={pending}>
        {pending ? "Deleting…" : "Delete category"}
      </button>
      <FormMessage state={state} />
    </form>
  );
}
