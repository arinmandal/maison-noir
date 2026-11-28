import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ProductCard } from "@/components/product-card";
import { SearchIcon } from "@/components/icons";
import { SearchForm } from "@/components/search-form";
import { MAX_QUERY_LENGTH, searchProducts, type Product } from "@/lib/catalog";
import { getAllProducts } from "@/lib/products";

export const metadata: Metadata = {
  title: "Search | Maison Noir",
  description: "Search the Maison Noir collection of ready-to-wear, leather goods and accessories.",
  // Result pages are thin, query-dependent duplicates of the collection pages.
  robots: { index: false, follow: true },
};

/**
 * The heading is the static shell; the form and results read `searchParams`,
 * so they stream in behind a fallback that mirrors their layout. Matching runs
 * in memory over one cached catalog read (see `getAllProducts`).
 */
export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <main className="flex-1">
      <nav aria-label="Breadcrumb" className="container-page py-4 lg:py-6">
        <ol className="flex flex-wrap items-center gap-2 text-caption text-muted">
          <li>
            <Link href="/" className="link-muted">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-ink">
            Search
          </li>
        </ol>
      </nav>

      <div className="container-page pb-section">
        <header className="flex max-w-xl flex-col gap-4 pt-4 pb-6 lg:pt-8 lg:pb-8">
          <p className="eyebrow text-muted">Search</p>
          <h1 className="text-display">Find a piece</h1>
        </header>

        <Suspense fallback={<SearchFallback />}>
          <SearchResults searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function SearchResults({ searchParams }: Pick<PageProps<"/search">, "searchParams">) {
  const { q } = await searchParams;
  const query = (Array.isArray(q) ? q[0] : q)?.trim().slice(0, MAX_QUERY_LENGTH) ?? "";
  const catalog = await getAllProducts();
  const results = searchProducts(catalog, query);

  return (
    <>
      <div className="max-w-3xl">
        <SearchForm query={query} live autoFocus={!query} />
      </div>

      {!query ? (
        <Suggestions products={catalog} title="Browse by category" />
      ) : results.length > 0 ? (
        <section aria-labelledby="results-heading">
          <h2
            id="results-heading"
            className="border-b border-line pt-6 pb-6 text-caption text-muted lg:pt-8"
            aria-live="polite"
          >
            {results.length} {results.length === 1 ? "piece" : "pieces"} for{" "}
            <span className="text-ink">“{query}”</span>
          </h2>
          <ul className="grid-products pt-8 lg:pt-10">
            {results.map((p) => (
              <li key={p.slug}>
                <ProductCard product={p} />
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <div className="flex flex-col gap-2 pt-10 lg:pt-14" aria-live="polite">
          <h2 className="text-heading-2">
            No pieces match <span className="break-all">“{query}”</span>
          </h2>
          <p className="text-body text-muted">
            Check the spelling, try a broader term, or explore a category below.
          </p>
          <Suggestions products={catalog} title="Explore instead" />
        </div>
      )}
    </>
  );
}

/** Category chips drawn from the catalog, plus New Arrivals. */
function Suggestions({ products, title }: { products: Product[]; title: string }) {
  const categories = [
    ...new Map(products.map((p) => [p.categorySlug, p.category])).entries(),
  ].sort(([, a], [, b]) => a.localeCompare(b));

  return (
    <section aria-label={title} className="flex flex-col gap-5 pt-10 lg:pt-14">
      <p className="eyebrow text-muted">{title}</p>
      <ul className="flex flex-wrap gap-2">
        <li>
          <Link href="/collections/new" className="btn btn-secondary btn-sm">
            New Arrivals
          </Link>
        </li>
        {categories.map(([slug, name]) => (
          <li key={slug}>
            <Link href={`/collections/${slug}`} className="btn btn-secondary btn-sm">
              {name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Mirrors the form's layout so the page doesn't shift when results arrive. */
function SearchFallback() {
  return (
    <div className="max-w-3xl" aria-busy="true">
      <div className="flex h-14 items-center gap-3 border-b border-ink lg:h-16">
        <SearchIcon className="shrink-0" />
        <span className="text-heading-2 text-subtle">Search bags, shoes, colours…</span>
      </div>
    </div>
  );
}
