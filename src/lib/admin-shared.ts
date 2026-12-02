/**
 * Admin form types and validators, safe to import from Client Components.
 * The server actions in `src/app/admin/**` run these on untrusted FormData
 * (the source of truth); forms may reuse them for instant feedback only.
 */

import type { ProductImage } from "@/lib/catalog";

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Product images must be served by the one host `next/image` and the CSP allow. */
export const IMAGE_URL_PREFIX = "https://images.unsplash.com/photo-";
export const MAX_IMAGES = 6;
export const MAX_DETAILS = 12;
export const MAX_SIZES = 20;
export const MAX_QUANTITY = 100_000;
export const BADGES = ["New", "Limited"] as const;

/**
 * Result of an admin form action. `values` echoes the submitted fields so the
 * form keeps what was typed after React resets it.
 */
export type AdminFormState = {
  ok: boolean;
  message?: string;
  errors?: Record<string, string>;
  values?: Record<string, string>;
} | null;

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_RE.test(value);
}

export function slugify(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** "1,250.5" → 125050. Null for negative, non-numeric or sub-cent input. */
export function dollarsToCents(input: string): number | null {
  const clean = input.replace(/[$,\s]/g, "");
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(clean)) return null;
  const [whole, frac = ""] = clean.split(".");
  return Number(whole) * 100 + Number(frac.padEnd(2, "0"));
}

export function centsToDollars(cents: number) {
  return (cents / 100).toFixed(2).replace(/\.00$/, "");
}

/** An integer number of units, 0–MAX_QUANTITY, or null. */
export function parseQuantity(input: unknown): number | null {
  const text = typeof input === "string" ? input.trim() : typeof input === "number" ? String(input) : "";
  if (!/^\d{1,6}$/.test(text)) return null;
  const n = Number(text);
  return n <= MAX_QUANTITY ? n : null;
}

/** A signed, non-zero change in units ("+5", "-2", "5"), |delta| ≤ MAX_QUANTITY, or null. */
export function parseDelta(input: unknown): number | null {
  const text = typeof input === "string" ? input.trim() : "";
  if (!/^[+-]?\d{1,6}$/.test(text)) return null;
  const n = Number(text);
  return n !== 0 && Math.abs(n) <= MAX_QUANTITY ? n : null;
}

export type StockUpdate =
  | { intent: "set"; stockId: string; expected: number; quantity: number }
  | { intent: "adjust"; stockId: string; delta: number };

/**
 * A stock row form submission: `intent` "set" (absolute, compare-and-set
 * against `expected`) or "adjust" (relative `delta`, from the same `units` field).
 */
export function parseStockUpdate(
  formData: FormData,
): { ok: true; value: StockUpdate } | { ok: false; message: string } {
  const invalid = { ok: false as const, message: "Something went wrong. Reload and try again." };
  const stockId = formData.get("stockId");
  const intent = formData.get("intent");
  if (!isUuid(stockId)) return invalid;

  if (intent === "set") {
    const expected = parseQuantity(formData.get("expected"));
    if (expected === null) return invalid;
    const quantity = parseQuantity(formData.get("units"));
    if (quantity === null) {
      return { ok: false, message: `To set, enter a whole number from 0 to ${MAX_QUANTITY}.` };
    }
    return { ok: true, value: { intent, stockId, expected, quantity } };
  }
  if (intent === "adjust") {
    const delta = parseDelta(formData.get("units"));
    if (delta === null) {
      return { ok: false, message: "To add or remove, enter a whole number such as 5 or -2 (not 0)." };
    }
    return { ok: true, value: { intent, stockId, delta } };
  }
  return invalid;
}

export const STOCK_PAGE_SIZE = 50;

export type StockQuery = { q: string; categoryId?: string; lowOnly: boolean; page: number };

/** `/admin/stock` search params, normalised; anything invalid falls back to a default. */
export function parseStockQuery(params: Record<string, string | string[] | undefined>): StockQuery {
  const one = (key: string) => {
    const v = params[key];
    return typeof v === "string" ? v : undefined;
  };
  const q = (one("q") ?? "").trim().replace(/\s+/g, " ").slice(0, 100);
  const category = one("category");
  const pageText = one("page") ?? "";
  const page = /^\d{1,5}$/.test(pageText) ? Math.max(1, Number(pageText)) : 1;
  return { q, categoryId: isUuid(category) ? category : undefined, lowOnly: one("filter") === "low", page };
}

/** Escapes LIKE wildcards so a search for "50%" matches literally. */
export function escapeLike(text: string) {
  return text.replace(/[\\%_]/g, (c) => `\\${c}`);
}

/** A size label such as "M" or "38.5": 1–16 visible characters. */
export function parseSizeLabel(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const label = input.trim().replace(/\s+/g, " ");
  return label.length >= 1 && label.length <= 16 ? label : null;
}

/** Every string field of the form, for echoing back as `values`. */
export function formValues(formData: FormData): Record<string, string> {
  const values: Record<string, string> = {};
  for (const [key, value] of formData) {
    if (typeof value === "string" && !key.startsWith("$")) values[key] = value.slice(0, 5000);
  }
  return values;
}

function text(formData: FormData, key: string) {
  const v = formData.get(key);
  return typeof v === "string" ? v.trim() : "";
}

type Errors = Record<string, string>;

function required(errors: Errors, key: string, value: string, label: string, max: number) {
  if (!value) errors[key] = `${label} is required.`;
  else if (value.length > max) errors[key] = `${label} must be at most ${max} characters.`;
}

function optional(errors: Errors, key: string, value: string, label: string, max: number) {
  if (value.length > max) errors[key] = `${label} must be at most ${max} characters.`;
}

function slugField(errors: Errors, formData: FormData, fallbackFrom: string) {
  const slug = text(formData, "slug").toLowerCase() || slugify(fallbackFrom);
  if (!slug) errors.slug = "Slug is required.";
  else if (slug.length > 80 || !SLUG_RE.test(slug)) {
    errors.slug = "Use lowercase letters, numbers and single hyphens.";
  }
  return slug;
}

function isImageUrl(url: string) {
  if (!url.startsWith(IMAGE_URL_PREFIX) || url.length > 500) return false;
  try {
    return new URL(url).hostname === "images.unsplash.com";
  } catch {
    return false;
  }
}

export type ProductInput = {
  name: string;
  slug: string;
  reference: string;
  color: string;
  description: string;
  priceCents: number;
  categoryId: string;
  badge: (typeof BADGES)[number] | null;
  details: string[];
  images: ProductImage[];
};

export type Parsed<T> = { ok: true; value: T } | { ok: false; errors: Errors };

/** Product fields shared by create and edit. */
export function parseProductInput(formData: FormData): Parsed<ProductInput> {
  const errors: Errors = {};
  const name = text(formData, "name");
  required(errors, "name", name, "Name", 120);
  const slug = slugField(errors, formData, name);
  const reference = text(formData, "reference").toUpperCase();
  required(errors, "reference", reference, "Reference", 40);
  const color = text(formData, "color");
  required(errors, "color", color, "Color", 60);
  const description = text(formData, "description");
  required(errors, "description", description, "Description", 2000);

  const priceCents = dollarsToCents(text(formData, "price"));
  if (priceCents === null) errors.price = "Enter a price in dollars, e.g. 1250 or 1250.50.";

  const categoryId = text(formData, "categoryId");
  if (!isUuid(categoryId)) errors.categoryId = "Choose a category.";

  const badgeRaw = text(formData, "badge");
  const badge = (BADGES as readonly string[]).includes(badgeRaw)
    ? (badgeRaw as ProductInput["badge"])
    : null;
  if (badgeRaw && !badge) errors.badge = "Choose a valid badge.";

  const details = text(formData, "details")
    .split("\n")
    .map((d) => d.trim())
    .filter(Boolean);
  if (details.length > MAX_DETAILS) errors.details = `At most ${MAX_DETAILS} details.`;
  else if (details.some((d) => d.length > 200)) errors.details = "Each detail must be at most 200 characters.";

  const images: ProductImage[] = [];
  for (let i = 0; i < MAX_IMAGES; i++) {
    const src = text(formData, `image${i}Src`);
    const alt = text(formData, `image${i}Alt`);
    if (!src && !alt) continue;
    if (!isImageUrl(src)) errors[`image${i}Src`] = `Use an ${IMAGE_URL_PREFIX}… URL.`;
    if (!alt) errors[`image${i}Alt`] = "Describe the image.";
    else if (alt.length > 200) errors[`image${i}Alt`] = "At most 200 characters.";
    images.push({ src, alt });
  }
  if (images.length === 0) errors.image0Src = "Add at least one image.";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      name,
      slug,
      reference,
      color,
      description,
      priceCents: priceCents!,
      categoryId,
      badge,
      details,
      images,
    },
  };
}

export type ProductSizing = { kind: "one"; stock: number } | { kind: "sized"; sizes: string[] };

/** Create-only: one-size with initial units, or a list of size labels (each starting at 0). */
export function parseSizing(formData: FormData): Parsed<ProductSizing> {
  if (text(formData, "sizing") === "sized") {
    const labels = text(formData, "sizes")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const sizes = labels.map(parseSizeLabel);
    if (sizes.length === 0) return { ok: false, errors: { sizes: "List at least one size." } };
    if (sizes.length > MAX_SIZES) return { ok: false, errors: { sizes: `At most ${MAX_SIZES} sizes.` } };
    if (sizes.some((s) => s === null)) {
      return { ok: false, errors: { sizes: "Each size must be 1–16 characters." } };
    }
    if (new Set(sizes).size !== sizes.length) {
      return { ok: false, errors: { sizes: "Sizes must be unique." } };
    }
    return { ok: true, value: { kind: "sized", sizes: sizes as string[] } };
  }
  const stock = parseQuantity(text(formData, "stock"));
  if (stock === null) {
    return { ok: false, errors: { stock: `Enter a whole number from 0 to ${MAX_QUANTITY}.` } };
  }
  return { ok: true, value: { kind: "one", stock } };
}

export type CategoryInput = {
  name: string;
  slug: string;
  eyebrow: string | null;
  imageUrl: string | null;
  featured: boolean;
  position: number;
};

export function parseCategoryInput(formData: FormData): Parsed<CategoryInput> {
  const errors: Errors = {};
  const name = text(formData, "name");
  required(errors, "name", name, "Name", 60);
  const slug = slugField(errors, formData, name);
  const eyebrow = text(formData, "eyebrow");
  optional(errors, "eyebrow", eyebrow, "Eyebrow", 60);
  const imageUrl = text(formData, "imageUrl");
  if (imageUrl && !isImageUrl(imageUrl)) errors.imageUrl = `Use an ${IMAGE_URL_PREFIX}… URL.`;
  const featured = formData.get("featured") === "on";
  if (featured && !imageUrl) errors.imageUrl = "Featured categories need an image for the home tile.";
  const positionText = text(formData, "position") || "0";
  const position = /^\d{1,4}$/.test(positionText) ? Number(positionText) : null;
  if (position === null) errors.position = "Enter a whole number from 0 to 9999.";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      name,
      slug,
      eyebrow: eyebrow || null,
      imageUrl: imageUrl || null,
      featured,
      position: position!,
    },
  };
}
