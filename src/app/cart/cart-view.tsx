"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useTransition } from "react";
import { notifyCartChange } from "@/components/cart-count";
import type { Cart, CartActionState, CartLine } from "@/lib/cart-shared";
import { formatPrice } from "@/lib/catalog";
import { removeFromCart, setCartQuantity } from "./actions";

const money = (cents: number) => formatPrice(cents / 100);

/**
 * Bag lines and summary. Every change goes through a server action that
 * re-checks live stock; the action sets the cookie, which re-renders this
 * page with fresh data. The stepper limits are a convenience only.
 */
export function CartView({ cart }: { cart: Cart }) {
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

  return (
    <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:gap-16">
      <ul className="border-t border-line lg:col-span-8" aria-label="Items in your bag">
        {cart.lines.map((line) => (
          <CartLineItem key={line.key} line={line} />
        ))}
      </ul>

      <aside aria-labelledby="summary-heading" className="lg:col-span-4">
        <div className="flex flex-col gap-5 bg-canvas p-6 lg:sticky lg:top-[calc(var(--header-h)+2rem)]">
          <h2 id="summary-heading" className="text-title">
            Order summary
          </h2>
          <dl className="flex flex-col gap-3 text-body-sm">
            <div className="flex justify-between">
              <dt className="text-muted">
                Subtotal ({cart.itemCount} {cart.itemCount === 1 ? "item" : "items"})
              </dt>
              <dd className="tabular-nums">{money(cart.subtotalCents)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Shipping</dt>
              <dd>Complimentary</dd>
            </div>
          </dl>
          <p className="text-caption text-muted">Sign in at checkout to add your shipping address and pay securely.</p>
          {cart.itemCount > 0 ? (
            <Link href="/checkout" className="btn btn-primary btn-lg btn-block">
              Checkout
            </Link>
          ) : (
            <button type="button" className="btn btn-primary btn-lg btn-block" disabled>
              Checkout
            </button>
          )}
          <Link href="/collections/new" className="link-muted self-center text-body-sm">
            Continue shopping
          </Link>
        </div>
      </aside>
    </div>
  );
}

function CartLineItem({ line }: { line: CartLine }) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<CartActionState | null>(null);
  const unavailable = line.notice === "unavailable";

  function run(action: () => Promise<CartActionState>) {
    setMessage(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) setMessage(result);
      notifyCartChange();
    });
  }

  const notice = unavailable
    ? "No longer available. Remove it from your bag."
    : line.notice === "reduced"
      ? `Quantity reduced to ${line.quantity} (limited stock).`
      : null;

  return (
    <li className="flex gap-4 border-b border-line py-6 sm:gap-6" aria-busy={pending}>
      <Link
        href={`/products/${line.slug}`}
        className="relative aspect-[4/5] w-24 shrink-0 overflow-hidden bg-canvas sm:w-32"
        tabIndex={-1}
        aria-hidden="true"
      >
        {line.image && (
          <Image
            src={line.image.src}
            alt=""
            fill
            sizes="8rem"
            className={`object-cover ${unavailable ? "opacity-50" : ""}`}
          />
        )}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-1">
            <h2 className="text-body-sm">
              <Link href={`/products/${line.slug}`} className="link-reveal">
                {line.name}
              </Link>
            </h2>
            <p className="text-caption text-muted">
              {line.color}
              {line.size && ` · Size ${line.size}`}
            </p>
            <p className="text-caption text-muted tabular-nums">{money(line.unitPriceCents)} each</p>
          </div>
          <p className={`text-body-sm tabular-nums ${unavailable ? "text-subtle line-through" : ""}`}>
            {money(line.lineTotalCents || line.unitPriceCents)}
          </p>
        </div>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
          {unavailable ? (
            <span />
          ) : (
            <QuantityStepper
              name={line.name}
              quantity={line.quantity}
              max={line.maxQuantity}
              disabled={pending}
              onChange={(q) => run(() => setCartQuantity(line.key, q))}
            />
          )}
          <button
            type="button"
            className="link-muted text-caption"
            disabled={pending}
            onClick={() => run(() => removeFromCart(line.key))}
            aria-label={`Remove ${line.name}${line.size ? `, size ${line.size}` : ""} from your bag`}
          >
            Remove
          </button>
        </div>

        <p
          role="status"
          className={`min-h-4 text-caption ${message || unavailable ? "text-danger" : "text-muted"}`}
        >
          {message?.message ?? notice}
        </p>
      </div>
    </li>
  );
}

function QuantityStepper({
  name,
  quantity,
  max,
  disabled,
  onChange,
}: {
  name: string;
  quantity: number;
  max: number;
  disabled: boolean;
  onChange: (quantity: number) => void;
}) {
  const btn =
    "flex size-9 items-center justify-center text-body-sm transition-colors duration-200 ease-luxe hover:bg-sand disabled:cursor-not-allowed disabled:text-subtle disabled:hover:bg-transparent";
  return (
    <div className="flex items-center border border-line-strong" role="group" aria-label={`Quantity of ${name}`}>
      <button
        type="button"
        className={btn}
        disabled={disabled || quantity <= 1}
        onClick={() => onChange(quantity - 1)}
        aria-label="Decrease quantity"
      >
        −
      </button>
      <span className="w-8 text-center text-body-sm tabular-nums" aria-live="polite">
        {quantity}
      </span>
      <button
        type="button"
        className={btn}
        disabled={disabled || quantity >= max}
        onClick={() => onChange(quantity + 1)}
        aria-label={quantity >= max ? `Increase quantity (maximum ${max})` : "Increase quantity"}
      >
        +
      </button>
    </div>
  );
}
