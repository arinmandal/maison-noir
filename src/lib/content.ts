/**
 * Editorial content for the storefront: campaign imagery, featured collections
 * and the hand-picked product rails. The catalog itself (products, categories,
 * stock) lives in the database; see `src/lib/products.ts`.
 */

import type { Collection } from "@/lib/catalog";
import { unsplash } from "@/lib/unsplash";

/** Client Services phone line, shown wherever a customer may need a person. */
export const CLIENT_SERVICES = { label: "+1 (800) 555-0199", href: "tel:+18005550199" };

export const images = {
  hero: unsplash("1485968579580-b6d095142e6e"),
  quietSeason: unsplash("1558769132-cb1aea458c5e"),
  tailoring: unsplash("1507679799987-c73779587ccf"),
  gifting: unsplash("1490481651871-ab68de25d43d"),
};

/** Editorial tiles; each `slug` must be a real category (`/collections/[slug]`). */
export const featuredCollections: Collection[] = [
  { slug: "men", title: "The Art of Tailoring", eyebrow: "Men's collection", image: images.tailoring },
  { slug: "bags", title: "Leather, Reimagined", eyebrow: "The leather edit", image: unsplash("1520975954732-35dd22299614") },
];

/** Product slugs for the home page rails, in display order. */
export const NEW_ARRIVAL_SLUGS = [
  "atelier-top-handle",
  "riviera-woven-tote",
  "biker-jacket",
  "open-knit-poncho",
  "flora-pump",
  "round-sunglasses",
];

export const LEATHER_GOODS_SLUGS = [
  "envelope-chain-bag",
  "jardin-bucket-bag",
  "bifold-wallet",
  "chain-hoops",
];
