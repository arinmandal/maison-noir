"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useCartCount } from "@/components/cart-count";
import { BagIcon, CloseIcon, MenuIcon, SearchIcon, UserIcon } from "@/components/icons";
import { SearchForm } from "@/components/search-form";
import { CLIENT_SERVICES } from "@/lib/content";

const nav = [
  { href: "/collections/new", label: "New In" },
  { href: "/collections/women", label: "Women" },
  { href: "/collections/men", label: "Men" },
  { href: "/collections/bags", label: "Handbags" },
  { href: "/collections/gifts", label: "Gifts" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const cartCount = useCartCount();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    if (!searchOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSearchOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [searchOpen]);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper">
      <div className="container-page grid h-header grid-cols-[1fr_auto_1fr] items-center">
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="btn-icon -ml-2.5 lg:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => {
              setSearchOpen(false);
              setOpen((v) => !v);
            }}
          >
            {open ? <CloseIcon /> : <MenuIcon />}
          </button>
          <nav aria-label="Primary" className="hidden lg:block">
            <ul className="flex items-center gap-7">
              {nav.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="eyebrow link-reveal">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <Link
          href="/"
          className="text-title tracking-[0.35em] uppercase lg:text-heading-2 lg:tracking-[0.4em]"
          aria-label="Maison Noir, home"
        >
          Maison Noir
        </Link>

        <div className="-mr-2.5 flex items-center justify-end">
          <button
            type="button"
            className="btn-icon"
            aria-label={searchOpen ? "Close search" : "Search"}
            aria-expanded={searchOpen}
            aria-controls="site-search"
            onClick={() => {
              setOpen(false);
              setSearchOpen((v) => !v);
            }}
          >
            {searchOpen ? <CloseIcon /> : <SearchIcon />}
          </button>
          <Link href="/account" className="btn-icon hidden sm:inline-flex" aria-label="Account">
            <UserIcon />
          </Link>
          <Link
            href="/cart"
            className="btn-icon relative"
            aria-label={`Shopping bag, ${cartCount} ${cartCount === 1 ? "item" : "items"}`}
          >
            <BagIcon />
            {cartCount > 0 && (
              <span
                aria-hidden="true"
                className="absolute top-1.5 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-ink px-1 text-[0.625rem] leading-none text-paper tabular-nums"
              >
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            )}
          </Link>
        </div>
      </div>

      {searchOpen && (
        <>
          <div
            id="site-search"
            className="absolute inset-x-0 top-full z-10 border-t border-line bg-paper"
          >
            <div className="container-page pt-4 pb-8 lg:pt-6 lg:pb-12">
              <SearchForm autoFocus onSubmit={() => setSearchOpen(false)} />
            </div>
          </div>
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-full h-[calc(100dvh-var(--header-h))] bg-ink/20"
            onClick={() => setSearchOpen(false)}
          />
        </>
      )}

      {open && (
        <nav
          id="mobile-nav"
          aria-label="Mobile"
          className="absolute inset-x-0 top-full h-[calc(100dvh-var(--header-h))] overflow-y-auto border-t border-line bg-paper lg:hidden"
        >
          <ul className="container-page py-6">
            {nav.map((item) => (
              <li key={item.href} className="border-b border-line">
                <Link
                  href={item.href}
                  className="block py-5 text-heading-2"
                  onClick={() => setOpen(false)}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="container-page flex flex-col gap-3 pb-10">
            <Link href="/account" className="btn btn-secondary btn-block" onClick={() => setOpen(false)}>
              Account
            </Link>
            <a href={CLIENT_SERVICES.href} className="link-muted text-body-sm">
              Client services: {CLIENT_SERVICES.label}
            </a>
          </div>
        </nav>
      )}
    </header>
  );
}
