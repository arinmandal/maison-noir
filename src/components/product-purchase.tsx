"use client";

import { useState, useTransition } from "react";
import { addToCart } from "@/app/cart/actions";
import { notifyCartChange } from "@/components/cart-count";
import { HeartIcon } from "@/components/icons";
import { StockBadge } from "@/components/stock-badge";
import { stockStatus, unitsInStock, type Product } from "@/lib/catalog";
import { CLIENT_SERVICES } from "@/lib/content";

/**
 * Size selection, availability and the add-to-bag action. Availability follows
 * the selected size when there is one, otherwise the product as a whole
 * (`stockStatus`: in stock / only N left at or below LOW_STOCK_THRESHOLD /
 * sold out). Sizes that are running low carry an accent dot; sold-out sizes
 * are struck through and can't be chosen.
 * Adding goes through the `addToCart` server action, which re-checks live
 * stock; its message is shown in place.
 */
export function ProductPurchase({ product }: { product: Product }) {
  const [size, setSize] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const units = unitsInStock(product, size ?? undefined);
  const status = stockStatus(units);
  const soldOut = stockStatus(unitsInStock(product)) === "out_of_stock";
  const anySizeLow = product.sizes?.some((s) => stockStatus(s.stock) === "low_stock") ?? false;

  function selectSize(label: string) {
    setSize(label);
    setMessage(null);
  }

  function addToBag() {
    if (product.sizes && !size) {
      setMessage({ tone: "error", text: "Please select a size." });
      return;
    }
    setMessage(null);
    startTransition(async () => {
      const result = await addToCart(product.id, size, 1);
      setMessage({ tone: result.ok ? "success" : "error", text: result.message });
      if (result.ok) notifyCartChange();
    });
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Live region: picking a size changes the availability line; announce it. */}
      <div aria-live="polite" aria-atomic="true">
        <StockBadge status={status} units={units} />
      </div>

      {product.sizes && (
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 flex w-full items-baseline justify-between text-body-sm">
            <span>
              Size{size && <span className="text-muted">: {size}</span>}
            </span>
            {anySizeLow && !soldOut && (
              <span className="flex items-center gap-1.5 text-caption text-muted">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
                Only a few left
              </span>
            )}
          </legend>
          <div className="flex flex-wrap gap-2">
            {product.sizes.map((s) => {
              const sizeStatus = stockStatus(s.stock);
              const unavailable = sizeStatus === "out_of_stock";
              const low = sizeStatus === "low_stock";
              return (
                <label
                  key={s.label}
                  className={`relative flex h-11 min-w-14 items-center justify-center border px-3 text-body-sm transition-colors duration-200 ease-luxe has-[:focus-visible]:outline has-[:focus-visible]:outline-1 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink ${
                    unavailable
                      ? "cursor-not-allowed border-line text-subtle line-through"
                      : size === s.label
                        ? "cursor-pointer border-ink bg-ink text-paper"
                        : "cursor-pointer border-line-strong hover:border-ink"
                  }`}
                >
                  <input
                    type="radio"
                    name="size"
                    value={s.label}
                    checked={size === s.label}
                    disabled={unavailable}
                    onChange={() => selectSize(s.label)}
                    className="sr-only"
                  />
                  {s.label}
                  {unavailable && <span className="sr-only"> (sold out)</span>}
                  {low && (
                    <>
                      <span
                        aria-hidden="true"
                        className="absolute top-1 right-1 size-1.5 rounded-full bg-accent"
                      />
                      <span className="sr-only"> (only {s.stock} left)</span>
                    </>
                  )}
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      <div className="flex gap-2">
        {soldOut ? (
          <button type="button" className="btn btn-primary btn-lg flex-1" disabled>
            Sold out
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-primary btn-lg flex-1"
            onClick={addToBag}
            disabled={pending}
            aria-busy={pending}
          >
            {pending ? "Adding…" : "Add to bag"}
          </button>
        )}
        <button
          type="button"
          className="btn btn-secondary btn-lg w-14 shrink-0 px-0!"
          aria-label={`Add ${product.name} to wishlist`}
        >
          <HeartIcon />
        </button>
      </div>

      <p
        role="status"
        className={`-mt-3 min-h-5 text-body-sm ${message?.tone === "error" ? "text-danger" : "text-success"}`}
      >
        {message?.text}
      </p>

      {soldOut && (
        <p className="-mt-6 text-body-sm text-muted">
          This piece is currently unavailable. To hear if it returns, call Client Services on{" "}
          <a href={CLIENT_SERVICES.href} className="link whitespace-nowrap text-ink">
            {CLIENT_SERVICES.label}
          </a>
          .
        </p>
      )}
    </div>
  );
}
