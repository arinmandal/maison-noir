import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getCart } from "@/lib/cart";
import { CartView } from "./cart-view";

export const metadata: Metadata = {
  title: "Shopping Bag | Maison Noir",
  robots: { index: false },
};

/**
 * The shell is static; the bag reads the cart cookie and live stock, so it
 * renders per request inside `<Suspense>`. No sign-in needed (guest cart).
 */
export default function CartPage() {
  return (
    <main className="flex-1">
      <nav aria-label="Breadcrumb" className="container-page py-4 lg:py-6">
        <ol className="flex flex-wrap items-center gap-2 text-caption text-muted">
          <li>
            <Link href="/" className="link-muted">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-ink">
            Shopping bag
          </li>
        </ol>
      </nav>

      <div className="container-page pb-section">
        <h1 className="text-heading-1 lg:pt-4">Shopping Bag</h1>
        <Suspense fallback={<CartSkeleton />}>
          <CartContents />
        </Suspense>
      </div>
    </main>
  );
}

async function CartContents() {
  return <CartView cart={await getCart()} />;
}

function CartSkeleton() {
  return (
    <div aria-hidden="true" className="mt-8 grid gap-10 lg:grid-cols-12 lg:gap-16">
      <div className="flex flex-col border-t border-line lg:col-span-8">
        {[0, 1].map((i) => (
          <div key={i} className="flex gap-4 border-b border-line py-6 sm:gap-6">
            <div className="aspect-[4/5] w-24 shrink-0 bg-canvas sm:w-32" />
            <div className="flex flex-1 flex-col gap-2">
              <div className="h-4 w-1/2 bg-canvas" />
              <div className="h-3 w-1/3 bg-canvas" />
            </div>
          </div>
        ))}
      </div>
      <div className="h-48 bg-canvas lg:col-span-4" />
    </div>
  );
}
