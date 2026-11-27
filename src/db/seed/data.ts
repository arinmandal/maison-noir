/**
 * Sample catalog loaded by `npm run db:seed`. Prices are whole dollars here and
 * stored as cents; stock is either per size (`sizes`) or for the whole product.
 */

import { detail, unsplash } from "@/lib/unsplash";

export type SeedCategory = {
  slug: string;
  name: string;
  eyebrow?: string;
  image?: string;
  /** Shown as a home page tile, in array order. */
  featured?: boolean;
};

export type SeedProduct = {
  slug: string;
  name: string;
  categorySlug: string;
  price: number;
  images: { src: string; alt: string }[];
  badge?: "New" | "Limited";
  color: string;
  reference: string;
  description: string;
  details: string[];
  sizes?: { label: string; stock: number }[];
  stock?: number;
};

export const seedCategories: SeedCategory[] = [
  { slug: "women", name: "Women", eyebrow: "Ready-to-wear", image: unsplash("1539109136881-3be0616acf4b"), featured: true },
  { slug: "men", name: "Men", eyebrow: "Ready-to-wear", image: unsplash("1617137968427-85924c800a22"), featured: true },
  { slug: "bags", name: "Handbags", eyebrow: "Leather goods", image: unsplash("1594223274512-ad4803739b7c"), featured: true },
  { slug: "shoes", name: "Shoes", eyebrow: "Women & men", image: unsplash("1543163521-1bf539c55dd2"), featured: true },
  { slug: "accessories", name: "Accessories" },
  { slug: "small-leather-goods", name: "Small leather goods" },
  { slug: "jewelry", name: "Jewelry" },
];

const BAG = "1594223274512-ad4803739b7c";
const WOVEN = "1598532163257-ae3c6b2524b6";
const JACKET = "1551028719-00167b16eac5";
const JACKET_WORN = "1521223890158-f9f7c3d5d504";
const PONCHO = "1434389677669-e08b4cac3105";
const PUMP = "1543163521-1bf539c55dd2";
const GLASSES = "1511499767150-a48a237f0083";
const CHAIN_BAG = "1566150905458-1bf1fc113f0d";
const BUCKET = "1524498250077-390f9e378fc0";
const WALLET = "1627123424574-724758594e93";
const HOOPS = "1617038260897-41a1f14a8ca0";

export const seedProducts: SeedProduct[] = [
  {
    slug: "atelier-top-handle",
    name: "Atelier Top Handle Bag",
    categorySlug: "bags",
    price: 2950,
    badge: "New",
    color: "Lagoon teal",
    reference: "MN-B0124",
    images: [
      { src: unsplash(BAG), alt: "Atelier Top Handle Bag in teal grained calfskin" },
      { src: detail(BAG, 0.72, 0.62, 2.6), alt: "Close-up of the grained leather and gold-tone handle ring" },
      { src: detail(BAG, 0.6, 0.55, 2), alt: "Close-up of the push-lock flap closure" },
    ],
    description:
      "A structured top handle bag cut from grained calfskin, with a push-lock flap and a detachable shoulder strap. Built on a rigid frame so it holds its architecture from the first wear to the hundredth.",
    details: [
      "Grained calfskin, lambskin lining",
      "Gold-finish push-lock and hardware",
      "Detachable, adjustable shoulder strap",
      "Interior flat pocket and card slot",
      "W 25 × H 20 × D 11 cm",
      "Made in Italy",
    ],
    stock: 8,
  },
  {
    slug: "riviera-woven-tote",
    name: "Riviera Woven Tote",
    categorySlug: "bags",
    price: 1850,
    badge: "New",
    color: "Cognac",
    reference: "MN-B0131",
    images: [
      { src: unsplash(WOVEN), alt: "Riviera Woven Tote in cognac leather with a gold chain strap" },
      { src: detail(WOVEN, 0.35, 0.77, 3), alt: "Close-up of the gold-tone chain across the woven leather" },
      { src: detail(WOVEN, 0.4, 0.86, 2.6), alt: "Close-up of the wide hand-woven leather bands" },
    ],
    description:
      "Soft nappa bands hand-woven into a slouchy, roomy tote and carried on a chunky gold-tone chain. Unlined and unstructured, so it relaxes into its shape with wear.",
    details: [
      "Hand-woven nappa calfskin",
      "Gold-tone chain shoulder strap",
      "Magnetic top closure",
      "W 42 × H 30 × D 12 cm",
      "Woven in Portugal, finished in Italy",
    ],
    stock: 2,
  },
  {
    slug: "biker-jacket",
    name: "Lambskin Biker Jacket",
    categorySlug: "women",
    price: 4200,
    color: "Noir",
    reference: "MN-R2210",
    images: [
      { src: unsplash(JACKET_WORN), alt: "Lambskin Biker Jacket in black, worn open over a black tee" },
      { src: detail(JACKET, 0.2, 0.35, 2.6), alt: "Close-up of the notched lapel and snap studs" },
      { src: detail(JACKET, 0.4, 0.8, 2.4), alt: "Close-up of the zipped hand pocket" },
    ],
    description:
      "Our signature biker in supple lambskin, cut close through the body with an asymmetric zip, snap lapels and a belted hem. Softens and shapes to the wearer with time.",
    details: [
      "100% lambskin, cupro lining",
      "Asymmetric front zip, zipped cuffs",
      "Three zipped pockets",
      "Fits true to size; take your usual size",
      "Specialist leather clean only",
    ],
    sizes: [
      { label: "XS", stock: 1 },
      { label: "S", stock: 4 },
      { label: "M", stock: 5 },
      { label: "L", stock: 0 },
      { label: "XL", stock: 2 },
    ],
  },
  {
    slug: "open-knit-poncho",
    name: "Open-Knit Cotton Poncho",
    categorySlug: "women",
    price: 980,
    badge: "Limited",
    color: "Ecru",
    reference: "MN-R2305",
    images: [
      { src: unsplash(PONCHO), alt: "Open-Knit Cotton Poncho in ecru on a wooden hanger" },
      { src: detail(PONCHO, 0.5, 0.45, 2.2), alt: "Close-up of the open hand-knit stitch" },
      { src: detail(PONCHO, 0.5, 0.88, 2.4), alt: "Close-up of the knotted fringe hem" },
    ],
    description:
      "Hand-knit in an airy open stitch from organic cotton, with a deep V neckline and knotted fringe. Made in a limited run of 150 pieces.",
    details: [
      "100% organic cotton",
      "Hand-knit, approximately 30 hours per piece",
      "Relaxed, one size",
      "Hand wash cold, dry flat",
    ],
    stock: 3,
  },
  {
    slug: "flora-pump",
    name: "Flora Satin Pump 100",
    categorySlug: "shoes",
    price: 1150,
    color: "Azure floral",
    reference: "MN-S0412",
    images: [
      { src: unsplash(PUMP), alt: "Flora Satin Pump with a 100 mm heel in a blue floral print" },
      { src: detail(PUMP, 0.62, 0.42, 2.2), alt: "Close-up of the printed satin upper" },
      { src: detail(PUMP, 0.42, 0.62, 2.4), alt: "Close-up of the slim 100 mm stiletto heel" },
    ],
    description:
      "A pointed pump in printed silk satin, set on a slim 100 mm stiletto. The floral print is engineered so each pair is placed by hand and no two are quite the same.",
    details: [
      "Printed silk satin upper, leather lining",
      "Leather sole, 100 mm heel",
      "Fits small; we recommend half a size up",
      "Made in Italy",
    ],
    sizes: [
      { label: "36", stock: 0 },
      { label: "36.5", stock: 2 },
      { label: "37", stock: 6 },
      { label: "37.5", stock: 4 },
      { label: "38", stock: 3 },
      { label: "39", stock: 0 },
      { label: "40", stock: 1 },
    ],
  },
  {
    slug: "round-sunglasses",
    name: "Rond Metal Sunglasses",
    categorySlug: "accessories",
    price: 520,
    color: "Gold / green",
    reference: "MN-A0907",
    images: [
      { src: unsplash(GLASSES), alt: "Rond Metal Sunglasses with gold frames and green lenses" },
      { src: detail(GLASSES, 0.38, 0.52, 3), alt: "Close-up of the green mineral glass lens" },
      { src: detail(GLASSES, 0.62, 0.5, 2.6), alt: "Close-up of the bridge and thin gold temples" },
    ],
    description:
      "Perfectly round frames in light gold-tone titanium with green mineral glass lenses. A slim keyhole bridge keeps them sitting low and close.",
    details: [
      "Titanium frame, mineral glass lenses",
      "100% UVA/UVB protection, category 3",
      "Lens 49 mm, bridge 21 mm, temple 145 mm",
      "Supplied with leather case and cloth",
    ],
    stock: 14,
  },
  {
    slug: "envelope-chain-bag",
    name: "Envelope Chain Bag",
    categorySlug: "bags",
    price: 2400,
    color: "Blush",
    reference: "MN-B0140",
    images: [
      { src: unsplash(CHAIN_BAG), alt: "Envelope Chain Bag in blush leather with a chevron inlay" },
      { src: detail(CHAIN_BAG, 0.45, 0.35, 2.2), alt: "Close-up of the chevron leather inlay" },
      { src: detail(CHAIN_BAG, 0.88, 0.55, 2.6), alt: "Close-up of the silver-tone chain strap" },
    ],
    description:
      "An envelope flap bag in smooth calfskin with an inlaid chevron in butter and ivory, carried on a fine sliding chain that can be worn long or doubled.",
    details: [
      "Smooth calfskin with leather inlay",
      "Silver-tone sliding chain strap",
      "Magnetic flap closure, one interior pocket",
      "W 22 × H 14 × D 6 cm",
      "Made in Italy",
    ],
    stock: 6,
  },
  {
    slug: "jardin-bucket-bag",
    name: "Jardin Bucket Bag",
    categorySlug: "bags",
    price: 3100,
    badge: "Limited",
    color: "Forest / tan",
    reference: "MN-B0152",
    images: [
      { src: unsplash(BUCKET), alt: "Jardin Bucket Bag in forest green leather with a striped strap, worn on the shoulder" },
      { src: detail(BUCKET, 0.25, 0.5, 2.2), alt: "Close-up of the forest green body and tan leather trim" },
      { src: detail(BUCKET, 0.2, 0.25, 2.6), alt: "Close-up of the striped webbing shoulder strap" },
    ],
    description:
      "A soft bucket bag in forest green calfskin trimmed in natural vachetta, with a top handle and a detachable striped webbing strap. Made in a limited run for the garden season.",
    details: [
      "Calfskin with vachetta trims",
      "Detachable striped webbing strap",
      "Drawstring closure, interior pouch",
      "W 24 × H 26 × D 16 cm",
      "Limited edition of 200",
    ],
    stock: 0,
  },
  {
    slug: "bifold-wallet",
    name: "Grained Bifold Wallet",
    categorySlug: "small-leather-goods",
    price: 640,
    color: "Cognac",
    reference: "MN-L0320",
    images: [
      { src: unsplash(WALLET), alt: "Grained Bifold Wallet in cognac leather" },
      { src: detail(WALLET, 0.5, 0.5, 2.2), alt: "Close-up of the grained cognac leather" },
      { src: detail(WALLET, 0.6, 0.3, 3.4), alt: "Close-up of the folded edge and patina" },
    ],
    description:
      "A slim bifold in vegetable-tanned grained leather that deepens to a rich patina. Six card slots and a full-length note compartment, nothing more.",
    details: [
      "Vegetable-tanned grained calfskin",
      "Six card slots, two flat pockets, note compartment",
      "W 11 × H 9 cm closed",
      "Made in Spain",
    ],
    stock: 20,
  },
  {
    slug: "chain-hoops",
    name: "Maille Chain Hoops",
    categorySlug: "jewelry",
    price: 890,
    color: "Gold",
    reference: "MN-J0118",
    images: [
      { src: unsplash(HOOPS), alt: "Maille Chain Hoops in gold resting on a stone" },
      { src: detail(HOOPS, 0.62, 0.4, 2.2), alt: "Close-up of the chunky curb-link hoop" },
      { src: detail(HOOPS, 0.4, 0.72, 2.4), alt: "Close-up of the second hoop and hinged closure" },
    ],
    description:
      "Chunky curb-link hoops in 18k gold vermeil, light enough to wear all day and finished with a discreet hinged closure.",
    details: [
      "18k gold vermeil on sterling silver",
      "Diameter 2.4 cm",
      "Hinged closure",
      "Sold as a pair",
    ],
    stock: 9,
  },
];
