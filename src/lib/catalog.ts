/**
 * Catalog types and pure helpers, safe to import from Client Components.
 * Data comes from the database through `src/lib/products.ts` (server only).
 */

export type ProductImage = { src: string; alt: string };

export type ProductSize = { label: string; stock: number };

export type Product = {
  id: string;
  slug: string;
  name: string;
  /** Category name, e.g. "Handbags". */
  category: string;
  /** Collection the category links to (`/collections/[slug]`). */
  categorySlug: string;
  categoryId: string;
  /** Whole currency units (stored as cents). */
  price: number;
  /** First image is the primary one used on cards. */
  images: ProductImage[];
  badge?: "New" | "Limited";
  color: string;
  reference: string;
  description: string;
  details: string[];
  /** Sized products track stock per size; one-size products use `stock`. */
  sizes?: ProductSize[];
  stock?: number;
};

export type Collection = {
  slug: string;
  title: string;
  eyebrow: string;
  image: string;
};

/** A category with its products, for `/collections/[slug]`. */
export type Category = {
  slug: string;
  name: string;
  eyebrow?: string;
  products: Product[];
};

export type StockStatus = "in_stock" | "low_stock" | "out_of_stock";

/** At or below this many units a product shows a low-stock notice. */
export const LOW_STOCK_THRESHOLD = 3;

/** Units available, for the whole product or one size. */
export function unitsInStock(product: Product, size?: string) {
  if (product.sizes) {
    const sizes = size ? product.sizes.filter((s) => s.label === size) : product.sizes;
    return sizes.reduce((sum, s) => sum + s.stock, 0);
  }
  return product.stock ?? 0;
}

export function stockStatus(units: number): StockStatus {
  if (units <= 0) return "out_of_stock";
  if (units <= LOW_STOCK_THRESHOLD) return "low_stock";
  return "in_stock";
}

const priceFormat = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export function formatPrice(amount: number) {
  return priceFormat.format(amount);
}

/** Longest query the search page acts on; longer input is truncated. */
export const MAX_QUERY_LENGTH = 100;

/** Lowercase, strip accents and collapse whitespace, so "Épaule" matches "epaule". */
function normalize(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** Drop a trailing plural "s" so "jackets" matches "jacket". */
function stem(term: string) {
  return term.length > 3 && term.endsWith("s") && !term.endsWith("ss") ? term.slice(0, -1) : term;
}

/**
 * Products matching every term of `query`, best matches first: terms found in
 * the name rank above category/colour matches, which rank above matches in the
 * description and details. An empty query matches nothing.
 */
export function searchProducts(products: Product[], query: string): Product[] {
  const terms = normalize(query).split(" ").filter(Boolean).map(stem);
  if (terms.length === 0) return [];

  const scored = products.flatMap((product, index) => {
    const name = normalize(product.name);
    const meta = normalize(`${product.category} ${product.color} ${product.reference}`);
    const body = normalize(`${product.description} ${product.details.join(" ")}`);

    let score = 0;
    for (const term of terms) {
      if (name.includes(term)) score += 3;
      else if (meta.includes(term)) score += 2;
      else if (body.includes(term)) score += 1;
      else return [];
    }
    return [{ product, score, index }];
  });

  return scored.sort((a, b) => b.score - a.score || a.index - b.index).map((s) => s.product);
}
