"use client";

import { useActionState } from "react";

import type { AdminFormState } from "@/lib/admin-shared";

import { updateStock } from "./stock/actions";

/**
 * Inline stock editor for one stock line, used on `/admin/stock` and the
 * product edit page. One `units` field, two submit buttons:
 *  - Set: the line becomes exactly that many units. `expected` carries the
 *    quantity shown, so the server refuses if it changed meanwhile.
 *  - Add: adds the signed number (e.g. 5 or -2) to whatever is in stock now.
 * The field starts empty (so "Add" can't accidentally double the stock) and
 * is keyed by the quantity, so it clears whenever the live value changes,
 * while the result message (form state) survives the refresh.
 */
export function StockRowForm({
  stockId,
  quantity,
  label,
}: {
  stockId: string;
  quantity: number;
  label: string;
}) {
  const [state, action, pending] = useActionState<AdminFormState, FormData>(updateStock, null);
  const inputId = `units-${stockId}`;

  return (
    <form action={action} className="flex flex-wrap items-center gap-3">
      <input type="hidden" name="stockId" value={stockId} />
      <input type="hidden" name="expected" value={quantity} />
      <span className={`w-20 tabular-nums ${quantity === 0 ? "text-danger" : ""}`}>
        {quantity} {quantity === 1 ? "unit" : "units"}
      </span>
      <label htmlFor={inputId} className="sr-only">
        Units for {label}: a number to set, or a signed change to add
      </label>
      <input
        key={quantity}
        id={inputId}
        name="units"
        inputMode="numeric"
        autoComplete="off"
        placeholder={String(quantity)}
        maxLength={7}
        disabled={pending}
        className="h-10 w-24 border border-line-strong bg-paper px-3 text-body tabular-nums outline-none focus:border-ink disabled:bg-canvas"
      />
      <button
        type="submit"
        name="intent"
        value="set"
        className="btn btn-secondary btn-sm"
        disabled={pending}
        title="Make the stock exactly this number"
      >
        Set
      </button>
      <button
        type="submit"
        name="intent"
        value="adjust"
        className="btn btn-ghost btn-sm"
        disabled={pending}
        title="Add this number (use a minus sign to remove)"
      >
        Add
      </button>
      <span
        aria-live="polite"
        className={`text-caption ${state?.ok ? "text-success" : "text-danger"}`}
      >
        {pending ? "Saving…" : state?.message}
      </span>
    </form>
  );
}
