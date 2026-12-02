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
  { slug: "gifts", name: "Gifts", eyebrow: "The art of gifting" },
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
const WRAP_COAT = "1539533018447-63fcce2678e3";
const JUMPSUIT = "1495385794356-15371f348c31";
const WRAP_DRESS = "1496747611176-843222e1e57c";
const GOWN = "1595777457583-95e059d581b8";
const BARDOT = "1566174053879-31528523f8ae";
const TARTAN_COAT = "1485968579580-b6d095142e6e";
const CARGO = "1594633312681-425c7b97ccd1";
const MINI_DRESS = "1515372039744-b8f02a3ae446";
const CHECK_SUIT = "1594938298603-c8148c4dae35";
const NAVY_SUIT = "1507679799987-c73779587ccf";
const BLAZER = "1617127365659-c47fa864d8bc";
const BOMBER = "1591047139829-d91aecb6caea";
const TRUCKER = "1611312449408-fcece27cdbb7";
const DRESS_SHIRT = "1598033129183-c4f50c736f10";
const OXFORD = "1620012253295-c15cc3e65df4";
const JEANS = "1624378439575-d8705ad7ae80";
const CANDLE = "1602874801007-bd458bb1b8b6";
const OIL = "1608571423902-eed4a5ad8108";
const TIE = "1589756823695-278bc923f962";
const PENDANT = "1599643478518-a784e5dc4c8f";
const PEARLS = "1515562141207-7a88fb7ce338";
const BRACELET = "1611591437281-460bfbe1220a";
const WATCH = "1524592094714-0f0654e20314";
const EARRINGS = "1535632066927-ab7c9ab60908";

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

  // Women
  {
    slug: "belted-wrap-coat",
    name: "Belted Cashmere Wrap Coat",
    categorySlug: "women",
    price: 3400,
    badge: "New",
    color: "Camel",
    reference: "MN-R2318",
    images: [
      { src: unsplash(WRAP_COAT), alt: "Belted Cashmere Wrap Coat in camel, worn tied at the waist" },
      { src: detail(WRAP_COAT, 0.5, 0.3, 2.4), alt: "Close-up of the wide notched lapel" },
      { src: detail(WRAP_COAT, 0.5, 0.5, 2.6), alt: "Close-up of the self-tie belt" },
    ],
    description:
      "A double-faced cashmere coat with dropped shoulders and a self-tie belt, finished by hand so there are no seams on the inside. Light enough to layer, warm enough to wear alone.",
    details: [
      "100% double-faced cashmere, unlined",
      "Hand-finished seams",
      "Self-tie belt, two patch pockets",
      "Relaxed fit; take your usual size",
      "Specialist dry clean only",
    ],
    sizes: [
      { label: "XS", stock: 2 },
      { label: "S", stock: 3 },
      { label: "M", stock: 4 },
      { label: "L", stock: 2 },
      { label: "XL", stock: 1 },
    ],
  },
  {
    slug: "satin-halter-jumpsuit",
    name: "Satin Halter Jumpsuit",
    categorySlug: "women",
    price: 1650,
    color: "Peacock",
    reference: "MN-R2322",
    images: [
      { src: unsplash(JUMPSUIT), alt: "Satin Halter Jumpsuit in peacock blue with a plunging neckline" },
      { src: detail(JUMPSUIT, 0.5, 0.35, 2.4), alt: "Close-up of the crossover halter neckline" },
      { src: detail(JUMPSUIT, 0.5, 0.55, 2.6), alt: "Close-up of the wide satin waistband" },
    ],
    description:
      "Fluid silk satin cut into a plunging halter with a wide waistband and full-length palazzo leg. Fastens at the nape with a concealed hook so the back stays clean.",
    details: [
      "100% silk satin, silk crepe de chine lining",
      "Concealed side zip and nape hook",
      "Wide-leg, full length",
      "Fits true to size",
      "Dry clean only",
    ],
    sizes: [
      { label: "XS", stock: 1 },
      { label: "S", stock: 3 },
      { label: "M", stock: 3 },
      { label: "L", stock: 1 },
      { label: "XL", stock: 0 },
    ],
  },
  {
    slug: "riviera-silk-wrap-dress",
    name: "Riviera Silk Wrap Dress",
    categorySlug: "women",
    price: 1890,
    color: "Ivory floral",
    reference: "MN-R2327",
    images: [
      { src: unsplash(WRAP_DRESS), alt: "Riviera Silk Wrap Dress in an ivory and rose floral print, by the sea" },
      { src: detail(WRAP_DRESS, 0.5, 0.4, 2.4), alt: "Close-up of the hand-painted rose print" },
      { src: detail(WRAP_DRESS, 0.6, 0.75, 2.2), alt: "Close-up of the flowing bias-cut skirt" },
    ],
    description:
      "A midi wrap dress in silk twill printed with roses painted in our studio. Cut on the bias so the skirt moves with every step, with flutter sleeves and a long tie.",
    details: [
      "100% silk twill",
      "Wrap front with internal tie",
      "Flutter sleeves, midi length",
      "Fits true to size",
      "Made in Italy",
    ],
    sizes: [
      { label: "XS", stock: 2 },
      { label: "S", stock: 5 },
      { label: "M", stock: 4 },
      { label: "L", stock: 3 },
      { label: "XL", stock: 1 },
    ],
  },
  {
    slug: "cascade-silk-gown",
    name: "Cascade Silk Gown",
    categorySlug: "women",
    price: 3800,
    badge: "Limited",
    color: "Carmine",
    reference: "MN-R2331",
    images: [
      { src: unsplash(GOWN), alt: "Cascade Silk Gown in carmine red, the skirt swirling as it moves" },
      { src: detail(GOWN, 0.55, 0.35, 2.6), alt: "Close-up of the halter bodice and draped neckline" },
      { src: detail(GOWN, 0.6, 0.75, 2), alt: "Close-up of the full circle skirt in motion" },
    ],
    description:
      "An evening gown in silk georgette with a halter bodice and a full circle skirt of nearly eight metres of fabric. Made to order in a limited run of 80 pieces.",
    details: [
      "100% silk georgette, silk satin lining",
      "Halter neck with button fastening",
      "Floor length, full circle skirt",
      "Limited edition of 80",
      "Specialist dry clean only",
    ],
    sizes: [
      { label: "XS", stock: 0 },
      { label: "S", stock: 2 },
      { label: "M", stock: 1 },
      { label: "L", stock: 1 },
    ],
  },
  {
    slug: "bardot-crepe-dress",
    name: "Bardot Crepe Dress",
    categorySlug: "women",
    price: 1450,
    color: "Plum",
    reference: "MN-R2336",
    images: [
      { src: unsplash(BARDOT), alt: "Bardot Crepe Dress in plum with an off-the-shoulder neckline" },
      { src: detail(BARDOT, 0.5, 0.45, 2.4), alt: "Close-up of the folded off-the-shoulder neckline" },
      { src: detail(BARDOT, 0.5, 0.7, 2.2), alt: "Close-up of the sculpted crepe bodice" },
    ],
    description:
      "A sculpted dress in heavy stretch crepe with a folded Bardot neckline and an internal corset that holds it in place. Fitted through the body to a column skirt.",
    details: [
      "Viscose stretch crepe, silk lining",
      "Internal boned corset",
      "Concealed back zip",
      "Fitted; if between sizes, size up",
      "Dry clean only",
    ],
    sizes: [
      { label: "XS", stock: 3 },
      { label: "S", stock: 4 },
      { label: "M", stock: 2 },
      { label: "L", stock: 2 },
      { label: "XL", stock: 0 },
    ],
  },
  {
    slug: "tartan-wool-overcoat",
    name: "Tartan Wool Overcoat",
    categorySlug: "women",
    price: 2650,
    color: "Bottle green tartan",
    reference: "MN-R2340",
    images: [
      { src: unsplash(TARTAN_COAT), alt: "Tartan Wool Overcoat in bottle green and navy, worn open on the street" },
      { src: detail(TARTAN_COAT, 0.45, 0.45, 2.6), alt: "Close-up of the woven tartan" },
      { src: detail(TARTAN_COAT, 0.4, 0.3, 2.4), alt: "Close-up of the peak lapel" },
    ],
    description:
      "An oversized overcoat in Scottish virgin wool tartan, with peak lapels and a single concealed button. The check is matched at every seam by hand.",
    details: [
      "100% virgin wool, woven in Scotland",
      "Viscose twill lining",
      "Concealed button front, two flap pockets",
      "Oversized; consider a size down",
      "Dry clean only",
    ],
    sizes: [
      { label: "XS", stock: 1 },
      { label: "S", stock: 2 },
      { label: "M", stock: 3 },
      { label: "L", stock: 2 },
      { label: "XL", stock: 1 },
    ],
  },
  {
    slug: "silk-cargo-trouser",
    name: "Silk Cargo Trouser",
    categorySlug: "women",
    price: 890,
    color: "Blush",
    reference: "MN-R2344",
    images: [
      { src: unsplash(CARGO), alt: "Silk Cargo Trouser in blush with cuffed ankles" },
      { src: detail(CARGO, 0.5, 0.25, 2.4), alt: "Close-up of the flap utility pocket" },
      { src: detail(CARGO, 0.5, 0.8, 2.6), alt: "Close-up of the elasticated ankle cuff" },
    ],
    description:
      "A utility trouser reworked in washed silk crepe, with flap pockets, a soft drawstring waist and gathered ankle cuffs. Easy to dress up or down.",
    details: [
      "100% washed silk crepe",
      "Drawstring waist, gathered cuffs",
      "Two flap pockets, two side pockets",
      "Relaxed fit",
      "Hand wash cold",
    ],
    sizes: [
      { label: "XS", stock: 4 },
      { label: "S", stock: 6 },
      { label: "M", stock: 5 },
      { label: "L", stock: 3 },
      { label: "XL", stock: 2 },
    ],
  },
  {
    slug: "broderie-bardot-mini",
    name: "Broderie Bardot Mini Dress",
    categorySlug: "women",
    price: 760,
    badge: "New",
    color: "Blanc",
    reference: "MN-R2349",
    images: [
      { src: unsplash(MINI_DRESS), alt: "Broderie Bardot Mini Dress in white cotton, worn on a staircase" },
      { src: detail(MINI_DRESS, 0.5, 0.35, 3), alt: "Close-up of the ruffled off-the-shoulder neckline" },
      { src: detail(MINI_DRESS, 0.5, 0.5, 3), alt: "Close-up of the broderie anglaise skirt" },
    ],
    description:
      "A summer mini in cotton broderie anglaise, with a ruffled off-the-shoulder neckline and a tiered skirt. Fully lined, so it is never sheer.",
    details: [
      "100% cotton broderie anglaise, cotton voile lining",
      "Elasticated neckline",
      "Mini length, tiered skirt",
      "Fits true to size",
      "Machine wash cold, delicate cycle",
    ],
    sizes: [
      { label: "XS", stock: 3 },
      { label: "S", stock: 5 },
      { label: "M", stock: 5 },
      { label: "L", stock: 2 },
      { label: "XL", stock: 1 },
    ],
  },

  // Men
  {
    slug: "windowpane-three-piece-suit",
    name: "Windowpane Three-Piece Suit",
    categorySlug: "men",
    price: 4200,
    badge: "New",
    color: "Ink blue check",
    reference: "MN-R4102",
    images: [
      { src: unsplash(CHECK_SUIT), alt: "Windowpane Three-Piece Suit in ink blue check, with waistcoat and tie" },
      { src: detail(CHECK_SUIT, 0.5, 0.4, 2.6), alt: "Close-up of the windowpane check and waistcoat buttons" },
      { src: detail(CHECK_SUIT, 0.7, 0.3, 2.6), alt: "Close-up of the notched lapel and pocket square" },
    ],
    description:
      "A three-piece suit in a soft wool flannel woven with a fine windowpane, cut with a natural shoulder and a five-button waistcoat. Half-canvassed so the chest drapes rather than sits.",
    details: [
      "100% wool flannel, woven in Biella",
      "Half-canvas construction, Bemberg lining",
      "Jacket, waistcoat and flat-front trouser",
      "Fits true to size; trousers left unhemmed",
      "Made in Italy",
    ],
    sizes: [
      { label: "46", stock: 1 },
      { label: "48", stock: 3 },
      { label: "50", stock: 3 },
      { label: "52", stock: 2 },
      { label: "54", stock: 0 },
    ],
  },
  {
    slug: "sartorial-two-button-suit",
    name: "Sartorial Two-Button Suit",
    categorySlug: "men",
    price: 3650,
    color: "Midnight navy",
    reference: "MN-R4108",
    images: [
      { src: unsplash(NAVY_SUIT), alt: "Sartorial Two-Button Suit in midnight navy, worn with a striped tie" },
      { src: detail(NAVY_SUIT, 0.5, 0.35, 2.4), alt: "Close-up of the lapel roll and tie knot" },
      { src: detail(NAVY_SUIT, 0.5, 0.65, 2.4), alt: "Close-up of the horn buttons and shirt cuff" },
    ],
    description:
      "Our foundation suit in Super 130s wool, with a soft roll to the lapel and horn buttons. Fully canvassed and finished with hand-sewn buttonholes.",
    details: [
      "Super 130s wool, Bemberg lining",
      "Full-canvas construction",
      "Real horn buttons, working cuffs",
      "Fits true to size; trousers left unhemmed",
      "Made in Italy",
    ],
    sizes: [
      { label: "46", stock: 2 },
      { label: "48", stock: 4 },
      { label: "50", stock: 5 },
      { label: "52", stock: 3 },
      { label: "54", stock: 1 },
    ],
  },
  {
    slug: "nero-tailored-blazer",
    name: "Nero Tailored Blazer",
    categorySlug: "men",
    price: 2450,
    color: "Noir",
    reference: "MN-R4113",
    images: [
      { src: unsplash(BLAZER), alt: "Nero Tailored Blazer in black, worn over a black shirt" },
      { src: detail(BLAZER, 0.45, 0.45, 2.6), alt: "Close-up of the peak lapel and single button" },
      { src: detail(BLAZER, 0.6, 0.7, 2.4), alt: "Close-up of the jetted pocket" },
    ],
    description:
      "A single-breasted blazer in a dense wool and mohair blend with sharp peak lapels. The slight sheen catches the light after dark; the cut stays clean by day.",
    details: [
      "Wool and mohair blend, cupro lining",
      "Single button, peak lapels",
      "Jetted pockets, double vent",
      "Slim fit; take your usual size",
      "Dry clean only",
    ],
    sizes: [
      { label: "46", stock: 2 },
      { label: "48", stock: 3 },
      { label: "50", stock: 4 },
      { label: "52", stock: 2 },
      { label: "54", stock: 1 },
    ],
  },
  {
    slug: "silk-blend-bomber",
    name: "Silk-Blend Bomber Jacket",
    categorySlug: "men",
    price: 1750,
    badge: "New",
    color: "Terracotta",
    reference: "MN-R4120",
    images: [
      { src: unsplash(BOMBER), alt: "Silk-Blend Bomber Jacket in terracotta on a hanger" },
      { src: detail(BOMBER, 0.5, 0.3, 2.4), alt: "Close-up of the ribbed collar and zip pull" },
      { src: detail(BOMBER, 0.5, 0.85, 2.4), alt: "Close-up of the ribbed hem" },
    ],
    description:
      "A lightweight bomber in a silk and cotton blend with ribbed collar, cuffs and hem. Water-repellent finish, lined in cupro so it slides easily over knitwear.",
    details: [
      "Silk and cotton blend, cupro lining",
      "Water-repellent finish",
      "Two-way front zip, welt pockets",
      "Fits true to size",
      "Dry clean only",
    ],
    sizes: [
      { label: "S", stock: 3 },
      { label: "M", stock: 5 },
      { label: "L", stock: 4 },
      { label: "XL", stock: 2 },
      { label: "XXL", stock: 0 },
    ],
  },
  {
    slug: "selvedge-trucker-jacket",
    name: "Selvedge Denim Trucker Jacket",
    categorySlug: "men",
    price: 980,
    color: "Rinsed indigo",
    reference: "MN-R4126",
    images: [
      { src: unsplash(TRUCKER), alt: "Selvedge Denim Trucker Jacket in rinsed indigo with a corduroy collar" },
      { src: detail(TRUCKER, 0.5, 0.25, 2.6), alt: "Close-up of the corduroy collar" },
      { src: detail(TRUCKER, 0.4, 0.5, 2.4), alt: "Close-up of the flap chest pocket and shank buttons" },
    ],
    description:
      "A trucker jacket in 14 oz Japanese selvedge denim, with a cotton corduroy collar and copper shank buttons. Rinsed once so it fades to your own wear.",
    details: [
      "14 oz Japanese selvedge cotton denim",
      "Corduroy collar, copper shank buttons",
      "Two flap chest pockets, two hand pockets",
      "Fits true to size",
      "Wash inside out, cold, sparingly",
    ],
    sizes: [
      { label: "S", stock: 4 },
      { label: "M", stock: 6 },
      { label: "L", stock: 5 },
      { label: "XL", stock: 3 },
      { label: "XXL", stock: 1 },
    ],
  },
  {
    slug: "twill-dress-shirt",
    name: "Twill Dress Shirt",
    categorySlug: "men",
    price: 560,
    color: "White",
    reference: "MN-R4131",
    images: [
      { src: unsplash(DRESS_SHIRT), alt: "Twill Dress Shirt in white, worn with a dotted silk tie" },
      { src: detail(DRESS_SHIRT, 0.5, 0.2, 2.4), alt: "Close-up of the spread collar" },
      { src: detail(DRESS_SHIRT, 0.5, 0.5, 2.6), alt: "Close-up of the fine twill weave" },
    ],
    description:
      "A dress shirt in two-ply Egyptian cotton twill with a spread collar and mother-of-pearl buttons. Twenty-two stitches to the inch on every seam.",
    details: [
      "Two-ply Egyptian cotton twill",
      "Spread collar, removable stays",
      "Mother-of-pearl buttons, barrel cuffs",
      "Sized by collar; regular fit",
      "Machine wash 40°C",
    ],
    sizes: [
      { label: "15", stock: 3 },
      { label: "15.5", stock: 6 },
      { label: "16", stock: 7 },
      { label: "16.5", stock: 4 },
      { label: "17", stock: 2 },
    ],
  },
  {
    slug: "oxford-cotton-shirt",
    name: "Oxford Cotton Shirt",
    categorySlug: "men",
    price: 520,
    color: "Sky blue",
    reference: "MN-R4135",
    images: [
      { src: unsplash(OXFORD), alt: "Oxford Cotton Shirt in sky blue, worn tucked with a navy tie" },
      { src: detail(OXFORD, 0.5, 0.3, 2.6), alt: "Close-up of the button-down collar" },
      { src: detail(OXFORD, 0.55, 0.55, 2.6), alt: "Close-up of the rolled cuff" },
    ],
    description:
      "A button-down in a soft pinpoint oxford that softens wash after wash. Cut a little slimmer than tradition, with a curved back yoke for ease across the shoulders.",
    details: [
      "100% cotton pinpoint oxford",
      "Button-down collar, single-button cuffs",
      "Split back yoke",
      "Sized by collar; slim fit",
      "Machine wash 40°C",
    ],
    sizes: [
      { label: "15", stock: 4 },
      { label: "15.5", stock: 7 },
      { label: "16", stock: 8 },
      { label: "16.5", stock: 5 },
      { label: "17", stock: 0 },
    ],
  },
  {
    slug: "raw-selvedge-jean",
    name: "Raw Selvedge Straight Jean",
    categorySlug: "men",
    price: 620,
    color: "Raw indigo",
    reference: "MN-R4140",
    images: [
      { src: unsplash(JEANS), alt: "Raw Selvedge Straight Jean in dark indigo, laid flat" },
      { src: detail(JEANS, 0.5, 0.15, 2.6), alt: "Close-up of the waistband and button fly" },
      { src: detail(JEANS, 0.5, 0.85, 2.4), alt: "Close-up of the hem and selvedge outseam" },
    ],
    description:
      "An unwashed straight-leg jean in 15 oz selvedge denim woven on vintage shuttle looms. Stiff on day one, entirely yours by month six.",
    details: [
      "15 oz raw selvedge cotton denim",
      "Button fly, copper rivets",
      "Mid rise, straight leg",
      "Expect up to 3% shrinkage at first wash",
      "Made in Japan",
    ],
    sizes: [
      { label: "30", stock: 3 },
      { label: "31", stock: 4 },
      { label: "32", stock: 6 },
      { label: "34", stock: 4 },
      { label: "36", stock: 2 },
    ],
  },

  // Gifts
  {
    slug: "feu-de-bois-candle",
    name: "Feu de Bois Three-Wick Candle",
    categorySlug: "gifts",
    price: 520,
    color: "Smoked glass",
    reference: "MN-G0104",
    images: [
      { src: unsplash(CANDLE), alt: "Feu de Bois Three-Wick Candle lit in a smoked glass vessel" },
      { src: detail(CANDLE, 0.45, 0.6, 2.6), alt: "Close-up of the flame and smoked glass" },
      { src: detail(CANDLE, 0.5, 0.85, 2.2), alt: "Close-up of the candle resting on fur" },
    ],
    description:
      "A large three-wick candle that smells of woodsmoke, cedar and a little leather, poured by hand into mouth-blown smoked glass. Around 120 hours of burn.",
    details: [
      "Rapeseed and beeswax blend, cotton wicks",
      "Notes of birch tar, cedar and leather",
      "1.5 kg; approximately 120 hours",
      "Gift boxed",
      "Poured in France",
    ],
    stock: 24,
  },
  {
    slug: "huile-noire-body-oil",
    name: "Huile Noire Body Oil",
    categorySlug: "gifts",
    price: 540,
    badge: "New",
    color: "Amber glass",
    reference: "MN-G0109",
    images: [
      { src: unsplash(OIL), alt: "Huile Noire Body Oil in an amber glass dropper bottle on a wooden pedestal" },
      { src: detail(OIL, 0.5, 0.45, 3), alt: "Close-up of the amber glass bottle and dropper" },
      { src: detail(OIL, 0.5, 0.7, 2.6), alt: "Close-up of the turned wooden pedestal" },
    ],
    description:
      "A dry body oil of camellia, jojoba and black vanilla absolute that sinks in in seconds and leaves a soft, warm trail. In a refillable amber glass bottle.",
    details: [
      "Camellia, jojoba and squalane base",
      "Black vanilla and oud accord",
      "100 ml, refillable",
      "Gift boxed",
      "Made in France",
    ],
    stock: 30,
  },
  {
    slug: "jacquard-silk-tie",
    name: "Jacquard Silk Tie",
    categorySlug: "gifts",
    price: 520,
    color: "Lilac / taupe",
    reference: "MN-G0113",
    images: [
      { src: unsplash(TIE), alt: "Jacquard Silk Tie in lilac and taupe, rolled on a wooden surface" },
      { src: detail(TIE, 0.5, 0.4, 2.6), alt: "Close-up of the woven jacquard pattern" },
      { src: detail(TIE, 0.5, 0.75, 2.6), alt: "Close-up of the hand-rolled tip" },
    ],
    description:
      "A seven-fold tie in silk jacquard, folded from a single square of silk with no lining. Hand-rolled edges and a bar tack, made by one artisan from start to finish.",
    details: [
      "100% silk jacquard, unlined",
      "Seven-fold construction",
      "Width 8 cm, length 150 cm",
      "Presented in a keepsake box",
      "Made in Como, Italy",
    ],
    stock: 15,
  },
  {
    slug: "croissant-pendant",
    name: "Croissant de Lune Pendant",
    categorySlug: "gifts",
    price: 1280,
    color: "Gold",
    reference: "MN-G0118",
    images: [
      { src: unsplash(PENDANT), alt: "Croissant de Lune Pendant in gold, layered with a gemstone necklace" },
      { src: detail(PENDANT, 0.5, 0.75, 2.6), alt: "Close-up of the crescent set with white sapphires" },
      { src: detail(PENDANT, 0.55, 0.3, 2.6), alt: "Close-up of the fine trace chain" },
    ],
    description:
      "An upturned crescent moon in 18k gold vermeil, studded with white sapphires and hung on a fine trace chain. Meant to be layered, or worn on its own every day.",
    details: [
      "18k gold vermeil on sterling silver",
      "White sapphires",
      "Chain 45 cm with extender to 50 cm",
      "Presented in a leather jewelry box",
    ],
    stock: 11,
  },
  {
    slug: "perle-rope-necklace",
    name: "Perle Rope Necklace",
    categorySlug: "gifts",
    price: 1950,
    color: "Ivory pearl",
    reference: "MN-G0122",
    images: [
      { src: unsplash(PEARLS), alt: "Perle Rope Necklace of ivory pearls in an open gift box" },
      { src: detail(PEARLS, 0.4, 0.4, 2.6), alt: "Close-up of the hand-knotted freshwater pearls" },
      { src: detail(PEARLS, 0.6, 0.7, 3), alt: "Close-up of the pavé clasp" },
    ],
    description:
      "A single strand of freshwater pearls, hand-knotted on silk so no two pearls touch, closed with a pavé clasp in sterling silver. Each strand is matched by eye for lustre.",
    details: [
      "7–7.5 mm freshwater pearls",
      "Hand-knotted on silk thread",
      "Sterling silver pavé clasp",
      "Length 45 cm",
      "Presented in a leather jewelry box",
    ],
    stock: 6,
  },
  {
    slug: "entrelacs-pave-bracelet",
    name: "Entrelacs Pavé Bracelet",
    categorySlug: "gifts",
    price: 2950,
    badge: "Limited",
    color: "Rose gold",
    reference: "MN-G0127",
    images: [
      { src: unsplash(BRACELET), alt: "Entrelacs Pavé Bracelet in rose gold on a blush background" },
      { src: detail(BRACELET, 0.5, 0.5, 2.6), alt: "Close-up of the interlaced pavé links" },
      { src: detail(BRACELET, 0.3, 0.5, 3), alt: "Close-up of the hand-set stones" },
    ],
    description:
      "Interlaced links of 18k rose gold vermeil, each one set by hand with white topaz. A limited run for the gifting season.",
    details: [
      "18k rose gold vermeil on sterling silver",
      "Hand-set white topaz",
      "Length 17 cm, box clasp with safety catch",
      "Limited edition of 120",
      "Presented in a leather jewelry box",
    ],
    stock: 4,
  },
  {
    slug: "cadran-leather-watch",
    name: "Cadran Leather Strap Watch",
    categorySlug: "gifts",
    price: 2400,
    color: "Rose gold / taupe",
    reference: "MN-G0131",
    images: [
      { src: unsplash(WATCH), alt: "Cadran Leather Strap Watch with a white dial and taupe leather strap" },
      { src: detail(WATCH, 0.5, 0.5, 2.6), alt: "Close-up of the minimalist white dial" },
      { src: detail(WATCH, 0.5, 0.25, 2.6), alt: "Close-up of the taupe calfskin strap" },
    ],
    description:
      "A slim, quiet watch with a 38 mm rose gold-tone case, a white lacquered dial and a Swiss automatic movement. On a calfskin strap that changes without tools.",
    details: [
      "Swiss automatic movement, 42-hour reserve",
      "38 mm stainless steel case, rose gold PVD",
      "Sapphire crystal, 50 m water resistance",
      "Quick-release calfskin strap",
      "Two-year warranty",
    ],
    stock: 7,
  },
  {
    slug: "saphir-drop-earrings",
    name: "Saphir Drop Earrings",
    categorySlug: "gifts",
    price: 3600,
    color: "Sapphire / silver",
    reference: "MN-G0136",
    images: [
      { src: unsplash(EARRINGS), alt: "Saphir Drop Earrings with blue stones in a silver pavé frame, on a leaf" },
      { src: detail(EARRINGS, 0.5, 0.4, 2.6), alt: "Close-up of the oval blue stone and pavé halo" },
      { src: detail(EARRINGS, 0.5, 0.15, 2.6), alt: "Close-up of the baguette-set drop" },
    ],
    description:
      "Statement drops in sterling silver, each one framing an oval lab-grown sapphire in a halo of baguette and round-cut stones. Made for an occasion, kept for a lifetime.",
    details: [
      "Rhodium-plated sterling silver",
      "Lab-grown sapphires, white topaz",
      "Drop 4.5 cm",
      "Post and butterfly backs",
      "Sold as a pair, presented in a leather jewelry box",
    ],
    stock: 3,
  },
];
