import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { ProductCard } from "@/components/product-card";
import { ProductGallery } from "@/components/product-gallery";
import { ProductPurchase } from "@/components/product-purchase";
import { SectionHeading } from "@/components/section-heading";
import { formatPrice } from "@/lib/catalog";
import { getProduct, getProductSlugs, getRelatedProducts } from "@/lib/products";

/**
 * The whole page renders at build time (or on first visit for unlisted slugs),
 * so the response is complete before it is sent and `notFound()` returns a
 * real 404 instead of a streamed 200. Catalog reads in `@/lib/products` are
 * `use cache` with the `hours` profile, which meets the 5 min+ expiry rule;
 * an uncached read here (or anything request-specific) fails the build.
 */
export const ensureStatic = "navigation";

/**
 * `params` is awaited at the top (not inside Suspense) on purpose, so unknown
 * slugs get a real 404. That ties the App Shell to the URL, which Partial
 * Prefetching's instant-navigation check flags; every known slug is
 * prerendered by `generateStaticParams`, so opt this segment out of it.
 */
export const instant = false;

export async function generateStaticParams() {
  return (await getProductSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/products/[slug]">): Promise<Metadata> {
  const product = await getProduct((await params).slug);
  if (!product) return {};
  return {
    title: `${product.name} | Maison Noir`,
    description: product.description,
    openGraph: { images: [{ url: product.images[0].src, alt: product.images[0].alt }] },
  };
}

export default async function ProductPage({ params }: PageProps<"/products/[slug]">) {
  const product = await getProduct((await params).slug);
  if (!product) notFound();

  const related = await getRelatedProducts({ id: product.id, categoryId: product.categoryId });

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
          <li>
            <Link href={`/collections/${product.categorySlug}`} className="link-muted">
              {product.category}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-ink">
            {product.name}
          </li>
        </ol>
      </nav>

      <div className="container-page grid gap-x-10 lg:grid-cols-12 xl:gap-x-16">
        <div className="-mx-gutter lg:col-span-7 lg:mx-0">
          <ProductGallery images={product.images} name={product.name} />
        </div>

        <div className="pt-8 pb-section lg:col-span-5 lg:pt-0">
          <div className="flex flex-col gap-8 lg:sticky lg:top-[calc(var(--header-h)+2rem)] lg:max-w-md">
            <header className="flex flex-col gap-3">
              <Link
                href={`/collections/${product.categorySlug}`}
                className="eyebrow link-muted self-start"
              >
                {product.category}
              </Link>
              <h1 className="text-heading-1">{product.name}</h1>
              <p className="text-title font-normal">{formatPrice(product.price)}</p>
              <p className="text-caption text-muted">
                {product.color} · Ref. {product.reference}
              </p>
            </header>

            <ProductPurchase product={product} />

            <p className="text-body text-muted">{product.description}</p>

            <div className="border-t border-line">
              <Disclosure title="Details & care" defaultOpen>
                <ul className="flex list-disc flex-col gap-1.5 pl-4 marker:text-subtle">
                  {product.details.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              </Disclosure>
              <Disclosure title="Delivery & returns">
                <p>
                  Complimentary express delivery in 2–3 business days, with signature on
                  arrival. Return or exchange any unworn piece within 30 days, collected from
                  your door.
                </p>
              </Disclosure>
              <Disclosure title="Gifting">
                <p>
                  Every order arrives in our signature black box, ribboned by hand. Add a
                  handwritten card at checkout.
                </p>
              </Disclosure>
            </div>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="section border-t border-line" aria-labelledby="related-heading">
          <div className="container-page">
            <SectionHeading
              id="related-heading"
              eyebrow="Continue exploring"
              title="You May Also Like"
              href={`/collections/${product.categorySlug}`}
              cta={`All ${product.category}`}
            />
            <ul className="grid-products">
              {related.map((p) => (
                <li key={p.slug}>
                  <ProductCard product={p} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </main>
  );
}

function Disclosure({
  title,
  defaultOpen = false,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  return (
    <details className="group border-b border-line" open={defaultOpen}>
      <summary className="flex cursor-pointer list-none items-center justify-between py-5 text-body-sm [&::-webkit-details-marker]:hidden">
        {title}
        <span aria-hidden="true" className="relative size-3">
          <span className="absolute top-1/2 left-0 h-px w-3 bg-ink" />
          <span className="absolute top-1/2 left-0 h-px w-3 rotate-90 bg-ink transition-transform duration-300 ease-luxe group-open:rotate-0" />
        </span>
      </summary>
      <div className="pb-6 text-body-sm text-muted">{children}</div>
    </details>
  );
}
