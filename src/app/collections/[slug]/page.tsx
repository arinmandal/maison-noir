import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CollectionListing } from "@/components/collection-listing";
import { getCategory, getCategorySlugs } from "@/lib/products";

/**
 * Same rendering rules as `/products/[slug]`: the page is complete before it
 * is sent, so unknown categories get a real 404. `/collections/new` is its own
 * static route and takes precedence over this one.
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
  return (await getCategorySlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/collections/[slug]">): Promise<Metadata> {
  const category = await getCategory((await params).slug);
  if (!category) return {};
  return {
    title: `${category.name} | Maison Noir`,
    description: `The ${category.name} collection at Maison Noir: crafted to last, with complimentary shipping and returns.`,
  };
}

export default async function CategoryPage({ params }: PageProps<"/collections/[slug]">) {
  const category = await getCategory((await params).slug);
  if (!category) notFound();

  return (
    <CollectionListing
      eyebrow={category.eyebrow ?? "The collection"}
      title={category.name}
      products={category.products}
      emptyMessage={`The ${category.name} collection is being prepared. Please check back soon.`}
      emptyAction={{ href: "/collections/new", label: "Shop New Arrivals" }}
    />
  );
}
