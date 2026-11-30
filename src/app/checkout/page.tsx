import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { getCart } from "@/lib/cart";
import { requireUser } from "@/lib/session";

import { CheckoutForm } from "./checkout-form";

export const metadata: Metadata = {
  title: "Checkout | Maison Noir",
  robots: { index: false, follow: false },
};

/**
 * Static shell; the session gate and the live bag (price + stock, uncached)
 * stream in behind `<Suspense>`. `src/proxy.ts` only pre-filters signed-out
 * visitors; `requireUser` is the real check, and `startCheckout` re-validates
 * everything again when the customer presses Pay.
 */
export default function CheckoutPage() {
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
          <li>
            <Link href="/cart" className="link-muted">
              Shopping bag
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-ink">
            Checkout
          </li>
        </ol>
      </nav>

      <div className="container-page pb-section">
        <h1 className="text-heading-1 lg:pt-4">Checkout</h1>
        <Suspense fallback={<CheckoutSkeleton />}>
          <CheckoutContents />
        </Suspense>
      </div>
    </main>
  );
}

async function CheckoutContents() {
  const user = await requireUser("/checkout");
  const cart = await getCart();

  if (cart.lines.length === 0) {
    return (
      <div className="mt-8 flex flex-col items-start gap-6 border-t border-line pt-10">
        <p className="text-body text-muted">Your shopping bag is empty.</p>
        <Link href="/collections/new" className="btn btn-primary">
          Discover new arrivals
        </Link>
      </div>
    );
  }

  if (cart.lines.some((l) => l.notice)) {
    return (
      <div className="mt-8 flex flex-col items-start gap-6 border-t border-line pt-10">
        <p className="text-body text-muted">
          Availability changed for something in your bag. Please review it before checking out.
        </p>
        <Link href="/cart" className="btn btn-primary">
          Review your bag
        </Link>
      </div>
    );
  }

  return <CheckoutForm cart={cart} customerName={user.name} customerEmail={user.email} />;
}

/** Same grid as the form: fields on the left, summary card on the right. */
function CheckoutSkeleton() {
  return (
    <div aria-hidden="true" className="mt-8 grid gap-10 lg:grid-cols-12 lg:gap-16">
      <div className="flex flex-col gap-6 border-t border-line pt-8 lg:col-span-7">
        <div className="h-6 w-40 bg-canvas" />
        <div className="h-4 w-2/3 bg-canvas" />
        <div className="mt-2 h-6 w-48 bg-canvas" />
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex flex-col gap-2">
            <div className="h-3 w-24 bg-canvas" />
            <div className="h-12 bg-canvas" />
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-5 bg-canvas p-6 lg:col-span-5">
        <div className="h-6 w-40 bg-sand" />
        {[0, 1].map((i) => (
          <div key={i} className="flex gap-4">
            <div className="aspect-[4/5] w-16 bg-sand" />
            <div className="flex flex-1 flex-col gap-2">
              <div className="h-4 w-2/3 bg-sand" />
              <div className="h-3 w-1/3 bg-sand" />
            </div>
          </div>
        ))}
        <div className="h-12 bg-sand" />
      </div>
    </div>
  );
}
