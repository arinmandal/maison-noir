"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignOutButton } from "@/components/sign-out-button";

/** Order history slots in here later. */
const items = [
  { href: "/account", label: "Overview" },
  { href: "/account/details", label: "Account details" },
] as const;

const itemClass =
  "eyebrow link-reveal inline-block py-4 text-muted transition-colors hover:text-ink aria-[current=page]:text-ink lg:py-0";

/**
 * Account section navigation: a row of tabs on small screens, a sidebar from
 * `lg`. Static (no session read), so it is part of the prerendered shell.
 */
export function AccountNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Account" className="lg:sticky lg:top-[calc(var(--header-h)+2rem)] lg:self-start">
      <ul className="flex items-center gap-6 overflow-x-auto border-b border-line lg:flex-col lg:items-start lg:gap-5 lg:overflow-visible lg:border-b-0">
        {items.map((item) => (
          <li key={item.href} className="shrink-0">
            <Link
              href={item.href}
              aria-current={pathname === item.href ? "page" : undefined}
              className={itemClass}
            >
              {item.label}
            </Link>
          </li>
        ))}
        <li className="ml-auto shrink-0 lg:ml-0 lg:w-full lg:border-t lg:border-line lg:pt-5">
          <SignOutButton className={`${itemClass} cursor-pointer disabled:opacity-60`} />
        </li>
      </ul>
    </nav>
  );
}
