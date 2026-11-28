import type { Metadata } from "next";
import { CollectionListing } from "@/components/collection-listing";
import { getNewArrivals } from "@/lib/products";

export const metadata: Metadata = {
  title: "New Arrivals | Maison Noir",
  description:
    "The latest ready-to-wear, leather goods and accessories, newly arrived at Maison Noir.",
};

export default async function NewArrivalsPage() {
  return (
    <CollectionListing
      eyebrow="Just arrived"
      title="New Arrivals"
      description="The latest pieces from the atelier, from sculpted leather to seasonal ready-to-wear, added to the collection as they arrive."
      products={await getNewArrivals()}
      emptyMessage="New pieces are on their way. Please check back soon."
      emptyAction={{ href: "/", label: "Return to the Maison" }}
    />
  );
}
