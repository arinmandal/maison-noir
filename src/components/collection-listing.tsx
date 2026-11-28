import Link from "next/link";
import { ProductCard } from "@/components/product-card";
import type { Product } from "@/lib/catalog";

/** Breadcrumb, heading and product grid shared by the `/collections/*` pages. */
export function CollectionListing({
  eyebrow,
  title,
  description,
  products,
  emptyMessage,
  emptyAction,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  products: Product[];
  emptyMessage: string;
  /** Where to send visitors when the collection is empty. */
  emptyAction: { href: string; label: string };
}) {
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
            {title}
          </li>
        </ol>
      </nav>

      <div className="container-page pb-section">
        <header className="flex flex-col gap-6 border-b border-line pt-4 pb-8 sm:flex-row sm:items-end sm:justify-between lg:pt-8 lg:pb-10">
          <div className="flex max-w-xl flex-col gap-4">
            <p className="eyebrow text-muted">{eyebrow}</p>
            <h1 className="text-display">{title}</h1>
            {description && <p className="text-body text-muted">{description}</p>}
          </div>
          {products.length > 0 && (
            <p className="shrink-0 text-caption text-muted">
              {products.length} {products.length === 1 ? "piece" : "pieces"}
            </p>
          )}
        </header>

        {products.length > 0 ? (
          <ul className="grid-products pt-8 lg:pt-10">
            {products.map((p) => (
              <li key={p.slug}>
                <ProductCard product={p} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-center gap-5 py-section text-center">
            <p className="text-body text-muted">{emptyMessage}</p>
            <Link href={emptyAction.href} className="btn btn-primary">
              {emptyAction.label}
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
