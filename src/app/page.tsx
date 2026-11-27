import Image from "next/image";
import Link from "next/link";
import { ArrowRightIcon } from "@/components/icons";
import { ProductCard } from "@/components/product-card";
import { SectionHeading } from "@/components/section-heading";
import { featuredCollections, images, LEATHER_GOODS_SLUGS, NEW_ARRIVAL_SLUGS } from "@/lib/content";
import { getHomeCategories, getProductsBySlugs } from "@/lib/products";

export default function Home() {
  return (
    <main className="flex-1">
      <Hero />
      <CategoryTiles />
      <NewArrivals />
      <EditorialStory />
      <FeaturedCollections />
      <LeatherGoods />
      <GiftingCampaign />
      <Services />
    </main>
  );
}

function Hero() {
  return (
    <section className="relative h-[calc(100svh-var(--header-h))] max-h-[60rem] min-h-[34rem] overflow-hidden bg-canvas">
      <Image
        src={images.hero}
        alt="A model in a tailored navy wool coat walking down a city street"
        fill
        sizes="100vw"
        loading="eager"
        fetchPriority="high"
        className="object-cover object-[50%_30%]"
      />
      <div className="absolute inset-0 bg-linear-to-t from-black/55 via-black/10 to-transparent" />
      <div className="container-page relative flex h-full flex-col items-center justify-end pb-14 text-center text-paper lg:pb-20">
        <p className="eyebrow mb-4">Autumn–Winter 2026</p>
        <h1 className="text-display max-w-[16ch]">The Winter Collection</h1>
        <p className="mt-4 max-w-md text-body text-paper/85">
          Double-faced wool, sculpted shoulders and a palette drawn from city dusk.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link href="/collections/women" className="btn btn-inverse">
            Shop Women
          </Link>
          <Link
            href="/collections/men"
            className="btn border-paper text-paper hover:bg-paper hover:text-ink"
          >
            Shop Men
          </Link>
        </div>
      </div>
    </section>
  );
}

async function CategoryTiles() {
  const categories = await getHomeCategories();
  return (
    <section className="section container-page" aria-labelledby="categories-heading">
      <h2 id="categories-heading" className="sr-only">
        Shop by category
      </h2>
      <ul className="grid grid-cols-2 gap-x-grid gap-y-8 lg:grid-cols-4">
        {categories.map((c) => (
          <li key={c.slug} className="group relative">
            <div className="relative aspect-[3/4] overflow-hidden bg-canvas">
              <Image
                src={c.image}
                alt=""
                fill
                sizes="(min-width: 64rem) 25vw, 50vw"
                className="object-cover transition-transform duration-700 ease-luxe group-hover:scale-[1.03]"
              />
            </div>
            <div className="mt-4 flex flex-col items-center gap-1 text-center">
              <p className="text-caption text-muted">{c.eyebrow}</p>
              <Link
                href={`/collections/${c.slug}`}
                className="text-title font-normal after:absolute after:inset-0"
              >
                <span className="link-reveal">{c.title}</span>
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

async function NewArrivals() {
  const newArrivals = await getProductsBySlugs(NEW_ARRIVAL_SLUGS);
  return (
    <section className="section border-t border-line" aria-labelledby="new-heading">
      <div className="container-page">
        <SectionHeading
          id="new-heading"
          eyebrow="Just arrived"
          title="New This Season"
          href="/collections/new"
          cta="View all"
        />
      </div>
      {/* Rail bleeds off the right edge on small screens, aligns to the grid on desktop. */}
      <div className="container-page pr-0 lg:pr-gutter">
        <ul className="rail pr-gutter lg:pr-0">
          {newArrivals.map((p) => (
            <li key={p.slug}>
              <ProductCard product={p} sizes="(min-width: 64rem) 25vw, (min-width: 48rem) 40vw, 72vw" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function EditorialStory() {
  return (
    <section className="bg-canvas" aria-labelledby="story-heading">
      <div className="grid lg:grid-cols-2">
        <div className="relative aspect-[4/5] lg:aspect-auto lg:min-h-[44rem]">
          <Image
            src={images.quietSeason}
            alt="Cream and camel knitwear hanging on a rail beside dried pampas grass"
            fill
            sizes="(min-width: 64rem) 50vw, 100vw"
            className="object-cover"
          />
        </div>
        <div className="flex items-center px-gutter py-section lg:px-[8%]">
          <div className="flex max-w-md flex-col gap-6">
            <p className="eyebrow text-accent">The Edit</p>
            <h2 id="story-heading" className="text-display">
              The Quiet Season
            </h2>
            <p className="text-body text-muted">
              Cashmere spun in Biella, alpaca brushed by hand, undyed wool left to speak for
              itself. A capsule of knitwear in the colours of oat, stone and chestnut, made
              to be worn for decades rather than seasons.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link href="/collections/knitwear" className="btn btn-primary">
                Discover the Edit
              </Link>
              <Link href="/stories/quiet-season" className="btn btn-ghost">
                Read the story
                <ArrowRightIcon width={16} height={16} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function FeaturedCollections() {
  return (
    <section className="section container-page" aria-labelledby="featured-heading">
      <h2 id="featured-heading" className="sr-only">
        Featured collections
      </h2>
      <ul className="grid gap-grid md:grid-cols-2">
        {featuredCollections.map((c) => (
          <li key={c.slug} className="group relative aspect-[4/5] overflow-hidden bg-canvas">
            <Image
              src={c.image}
              alt=""
              fill
              sizes="(min-width: 48rem) 50vw, 100vw"
              className="object-cover transition-transform duration-1000 ease-luxe group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-linear-to-t from-black/50 via-transparent to-transparent" />
            <div className="absolute inset-x-0 bottom-0 flex flex-col items-start gap-3 p-6 text-paper lg:p-10">
              <p className="eyebrow">{c.eyebrow}</p>
              <h3 className="text-heading-1">{c.title}</h3>
              <Link
                href={`/collections/${c.slug}`}
                className="eyebrow link-reveal mt-1 after:absolute after:inset-0"
              >
                Explore
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

async function LeatherGoods() {
  const leatherGoods = await getProductsBySlugs(LEATHER_GOODS_SLUGS);
  return (
    <section className="section border-t border-line" aria-labelledby="leather-heading">
      <div className="container-page">
        <SectionHeading
          id="leather-heading"
          eyebrow="Savoir-faire"
          title="Leather Goods & Jewelry"
          href="/collections/bags"
          cta="Shop all"
        />
        <ul className="grid-products">
          {leatherGoods.map((p) => (
            <li key={p.slug}>
              <ProductCard product={p} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function GiftingCampaign() {
  return (
    <section className="relative" aria-labelledby="gifting-heading">
      <div className="media-hero lg:aspect-[21/9]!">
        <Image
          src={images.gifting}
          alt="A rail of ivory, sand and chocolate garments on wooden hangers"
          fill
          sizes="100vw"
          className="object-cover"
        />
      </div>
      <div className="absolute inset-0 bg-black/45" />
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 px-gutter text-center text-paper">
        <p className="eyebrow">Holiday 2026</p>
        <h2 id="gifting-heading" className="text-display max-w-[14ch]">
          The Art of Gifting
        </h2>
        <p className="max-w-sm text-body text-paper/85">
          Thoughtful pieces, wrapped by hand in our signature black box.
        </p>
        <Link href="/collections/gifts" className="btn btn-inverse mt-2">
          Discover Gifts
        </Link>
      </div>
    </section>
  );
}

const services = [
  {
    title: "Complimentary Shipping",
    body: "Free express delivery on every order, with signature on arrival.",
  },
  {
    title: "Returns Within 30 Days",
    body: "Return or exchange any unworn piece, collected from your door.",
  },
  {
    title: "Signature Gift Wrapping",
    body: "Every order arrives in our black box, ribboned and ready to give.",
  },
  {
    title: "Client Advisors",
    body: "Book a private appointment or speak to an advisor, seven days a week.",
  },
];

function Services() {
  return (
    <section className="section container-page" aria-labelledby="services-heading">
      <h2 id="services-heading" className="eyebrow mb-10 text-center text-muted">
        The Maison Noir Experience
      </h2>
      <ul className="grid border-t border-line sm:grid-cols-2 lg:grid-cols-4 lg:border-t-0">
        {services.map((s) => (
          <li
            key={s.title}
            className="flex flex-col gap-2 border-b border-line py-6 sm:px-6 sm:odd:pl-0 lg:border-b-0 lg:border-l lg:px-8 lg:py-2 lg:odd:pl-8 lg:first:border-l-0 lg:first:pl-0"
          >
            <h3 className="text-title">{s.title}</h3>
            <p className="text-body-sm text-muted">{s.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
