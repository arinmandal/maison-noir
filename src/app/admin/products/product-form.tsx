"use client";

import { useActionState, useState } from "react";

import { Field } from "@/components/auth-form";
import {
  BADGES,
  centsToDollars,
  IMAGE_URL_PREFIX,
  MAX_IMAGES,
  type AdminFormState,
} from "@/lib/admin-shared";
import type { ProductImage } from "@/lib/catalog";

import { FormMessage, SelectField, TextAreaField } from "../admin-ui";
import { createProduct, updateProduct } from "./actions";

export type ProductFormDefaults = {
  id: string;
  name: string;
  slug: string;
  reference: string;
  color: string;
  description: string;
  priceCents: number;
  categoryId: string;
  badge: string | null;
  details: string[];
  images: ProductImage[];
};

/**
 * Create and edit form for a product's fields. On create it also asks how
 * stock is tracked (one size, or a list of sizes); afterwards sizes are
 * managed in the Sizes panel and units on `/admin/stock`.
 */
export function ProductForm({
  product,
  categories,
}: {
  product?: ProductFormDefaults;
  categories: { id: string; name: string }[];
}) {
  const isEdit = Boolean(product);
  const [state, action, pending] = useActionState<AdminFormState, FormData>(
    isEdit ? updateProduct : createProduct,
    null,
  );
  const [sizing, setSizing] = useState(state?.values?.sizing ?? "one");

  const v = state?.values;
  const e = state?.errors ?? {};
  const val = (key: string, fallback: string) => v?.[key] ?? fallback;

  return (
    <form action={action} noValidate aria-busy={pending} className="flex flex-col gap-8">
      {product && <input type="hidden" name="id" value={product.id} />}
      <fieldset disabled={pending} className="flex flex-col gap-8">
        <legend className="sr-only">Product details</legend>

        <div className="grid gap-6 md:grid-cols-2">
          <Field id="name" name="name" label="Name" defaultValue={val("name", product?.name ?? "")} error={e.name} maxLength={120} />
          <Field
            id="slug"
            name="slug"
            label="Slug"
            required={false}
            defaultValue={val("slug", product?.slug ?? "")}
            error={e.slug}
            hint={isEdit ? "Changing it changes the product URL; old links will 404." : "Leave empty to generate it from the name."}
            maxLength={80}
          />
          <Field id="reference" name="reference" label="Reference" defaultValue={val("reference", product?.reference ?? "")} error={e.reference} maxLength={40} />
          <Field id="color" name="color" label="Color" defaultValue={val("color", product?.color ?? "")} error={e.color} maxLength={60} />
          <Field
            id="price"
            name="price"
            label="Price (USD)"
            inputMode="decimal"
            defaultValue={val("price", product ? centsToDollars(product.priceCents) : "")}
            error={e.price}
          />
          <SelectField
            id="categoryId"
            name="categoryId"
            label="Category"
            defaultValue={val("categoryId", product?.categoryId ?? "")}
            error={e.categoryId}
          >
            <option value="" disabled>
              Choose a category
            </option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </SelectField>
          <SelectField id="badge" name="badge" label="Badge" defaultValue={val("badge", product?.badge ?? "")} error={e.badge}>
            <option value="">None</option>
            {BADGES.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </SelectField>
        </div>

        <TextAreaField
          id="description"
          name="description"
          label="Description"
          rows={5}
          maxLength={2000}
          defaultValue={val("description", product?.description ?? "")}
          error={e.description}
        />
        <TextAreaField
          id="details"
          name="details"
          label="Details"
          hint="One per line, e.g. “Calfskin leather”."
          rows={5}
          defaultValue={val("details", product?.details.join("\n") ?? "")}
          error={e.details}
        />

        <fieldset className="flex flex-col gap-4">
          <legend className="eyebrow mb-2">Images</legend>
          <p className="text-caption text-muted">
            The first image is used on product cards. URLs must start with {IMAGE_URL_PREFIX}
          </p>
          {Array.from({ length: MAX_IMAGES }, (_, i) => (
            <div key={i} className="grid gap-4 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
              <Field
                id={`image${i}Src`}
                name={`image${i}Src`}
                label={`Image ${i + 1} URL`}
                required={i === 0}
                type="url"
                defaultValue={val(`image${i}Src`, product?.images[i]?.src ?? "")}
                error={e[`image${i}Src`]}
              />
              <Field
                id={`image${i}Alt`}
                name={`image${i}Alt`}
                label={`Image ${i + 1} alt text`}
                required={i === 0}
                defaultValue={val(`image${i}Alt`, product?.images[i]?.alt ?? "")}
                error={e[`image${i}Alt`]}
                maxLength={200}
              />
            </div>
          ))}
        </fieldset>

        {!isEdit && (
          <fieldset className="flex flex-col gap-4">
            <legend className="eyebrow mb-2">Stock</legend>
            <div className="flex flex-wrap gap-6 text-body">
              {[
                { value: "one", label: "One size" },
                { value: "sized", label: "Sizes" },
              ].map((o) => (
                <label key={o.value} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="sizing"
                    value={o.value}
                    checked={sizing === o.value}
                    onChange={() => setSizing(o.value)}
                    className="accent-ink"
                  />
                  {o.label}
                </label>
              ))}
            </div>
            {sizing === "one" ? (
              <Field
                id="stock"
                name="stock"
                label="Units in stock"
                inputMode="numeric"
                defaultValue={val("stock", "0")}
                error={e.stock}
              />
            ) : (
              <Field
                id="sizes"
                name="sizes"
                label="Sizes"
                hint="Comma-separated, in display order, e.g. XS, S, M, L. Each starts at 0 units: set stock on the Stock page."
                defaultValue={val("sizes", "")}
                error={e.sizes}
              />
            )}
          </fieldset>
        )}
      </fieldset>

      <div className="flex flex-wrap items-center gap-6">
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? "Saving…" : isEdit ? "Save product" : "Create product"}
        </button>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
