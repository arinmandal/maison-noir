"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/admin/products", label: "Products" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/stock", label: "Stock" },
  { href: "/admin/orders", label: "Orders" },
] as const;

const itemClass =
  "eyebrow link-reveal inline-block py-4 text-muted transition-colors hover:text-ink aria-[current=page]:text-ink lg:py-0";

/**
 * Admin section navigation (tabs on small screens, sidebar from `lg`).
 * Static, no session read; dynamic routes can't know the pathname at
 * prerender, so the layout falls back to `AdminNavLinks` with no active item.
 */
export function AdminNav() {
  return <AdminNavLinks pathname={usePathname()} />;
}

export function AdminNavLinks({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Admin" className="lg:sticky lg:top-[calc(var(--header-h)+2rem)] lg:self-start">
      <ul className="flex items-center gap-6 overflow-x-auto border-b border-line lg:flex-col lg:items-start lg:gap-5 lg:overflow-visible lg:border-b-0">
        {items.map((item) => (
          <li key={item.href} className="shrink-0">
            <Link
              href={item.href}
              aria-current={
                pathname === item.href || pathname?.startsWith(`${item.href}/`) ? "page" : undefined
              }
              className={itemClass}
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
