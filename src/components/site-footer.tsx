import Link from "next/link";

const columns = [
  {
    title: "Client Services",
    links: ["Contact us", "Track an order", "Shipping", "Returns & exchanges", "Care guide"],
  },
  {
    title: "The Maison",
    links: ["Our story", "Savoir-faire", "Sustainability", "Careers", "Press"],
  },
  {
    title: "Shop",
    links: ["Women", "Men", "Handbags", "Shoes", "Gifts"],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-canvas">
      <div className="container-page section grid gap-12 lg:grid-cols-[1.2fr_2fr]">
        <form className="flex max-w-narrow flex-col gap-4" action="#">
          <h2 className="eyebrow">Newsletter</h2>
          <p className="text-body-sm text-muted">
            Be the first to hear about new collections, private sales and stories from the
            atelier.
          </p>
          <div className="flex border-b border-ink">
            <label htmlFor="newsletter-email" className="sr-only">
              Email address
            </label>
            <input
              id="newsletter-email"
              type="email"
              required
              placeholder="Email address"
              autoComplete="email"
              className="min-w-0 flex-1 bg-transparent py-3 text-body-sm outline-none placeholder:text-subtle"
            />
            <button type="submit" className="eyebrow link-reveal self-center">
              Subscribe
            </button>
          </div>
          <p className="text-caption text-subtle">
            By subscribing you agree to our{" "}
            <Link href="/privacy" className="link">
              privacy policy
            </Link>
            .
          </p>
        </form>

        <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
          {columns.map((col) => (
            <nav key={col.title} aria-label={col.title} className="flex flex-col gap-4">
              <h2 className="eyebrow">{col.title}</h2>
              <ul className="flex flex-col gap-2.5">
                {col.links.map((label) => (
                  <li key={label}>
                    <Link href="#" className="link-muted text-body-sm">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>

      <div className="container-page flex flex-col gap-4 border-t border-line py-6 text-caption text-muted sm:flex-row sm:items-center sm:justify-between">
        <p className="tracking-[0.35em] text-ink uppercase">Maison Noir</p>
        <ul className="flex flex-wrap gap-x-6 gap-y-2">
          <li>
            <Link href="#" className="link-muted">
              Ship to: United States
            </Link>
          </li>
          <li>
            <Link href="/legal" className="link-muted">
              Legal notice
            </Link>
          </li>
          <li>
            <Link href="/privacy" className="link-muted">
              Privacy
            </Link>
          </li>
          <li>
            <Link href="/accessibility" className="link-muted">
              Accessibility
            </Link>
          </li>
        </ul>
      </div>
    </footer>
  );
}
