import Link from "next/link";

import { NewsletterForm } from "@/components/newsletter-form";
import { CLIENT_SERVICES } from "@/lib/content";

/** Footer entries; ones without `href` have no page yet and render as plain text. */
type FooterLink = { label: string; href?: string };

const columns: { title: string; links: FooterLink[] }[] = [
  {
    title: "Client Services",
    links: [
      { label: "Contact us", href: CLIENT_SERVICES.href },
      { label: "Track an order", href: "/account/orders" },
      { label: "Shipping" },
      { label: "Returns & exchanges" },
      { label: "Care guide" },
    ],
  },
  {
    title: "The Maison",
    links: [
      { label: "Our story" },
      { label: "Savoir-faire" },
      { label: "Sustainability" },
      { label: "Careers" },
      { label: "Press" },
    ],
  },
  {
    title: "Shop",
    links: [
      { label: "Women", href: "/collections/women" },
      { label: "Men", href: "/collections/men" },
      { label: "Handbags", href: "/collections/bags" },
      { label: "Shoes", href: "/collections/shoes" },
      { label: "Gifts", href: "/collections/gifts" },
    ],
  },
];

function FooterLinkItem({ link, className }: { link: FooterLink; className: string }) {
  if (!link.href) return <span className={className}>{link.label}</span>;
  // `tel:` links aren't routes: a plain anchor, not next/link.
  if (!link.href.startsWith("/")) {
    return (
      <a href={link.href} className={`link-muted ${className}`}>
        {link.label}
      </a>
    );
  }
  return (
    <Link href={link.href} className={`link-muted ${className}`}>
      {link.label}
    </Link>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-canvas">
      <div className="container-page section grid gap-12 lg:grid-cols-[1.2fr_2fr]">
        <NewsletterForm />

        <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
          {columns.map((col) => (
            <nav key={col.title} aria-label={col.title} className="flex flex-col gap-4">
              <h2 className="eyebrow">{col.title}</h2>
              <ul className="flex flex-col gap-2.5">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <FooterLinkItem
                      link={link}
                      className={`text-body-sm ${link.href ? "" : "text-muted"}`}
                    />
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
          <li>Ship to: United States</li>
          <li>Legal notice</li>
          <li>Privacy</li>
          <li>Accessibility</li>
        </ul>
      </div>
    </footer>
  );
}
