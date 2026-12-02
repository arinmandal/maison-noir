"use client";

import { useActionState } from "react";

import type { AdminFormState } from "@/lib/admin-shared";

import { FormMessage } from "../../admin-ui";
import { StockRowForm } from "../../stock-row-form";
import { addSize, removeSize } from "../actions";

/**
 * Size structure for a sized product: add a size (starts at 0 units) or
 * remove one that has 0 units, and set or adjust each size's units (the same
 * `updateStock` action as `/admin/stock`).
 */
export function SizesPanel({
  productId,
  sizes,
}: {
  productId: string;
  sizes: { id: string; label: string; quantity: number }[];
}) {
  const [addState, addAction, adding] = useActionState<AdminFormState, FormData>(addSize, null);

  return (
    <div className="flex flex-col gap-6">
      <ul className="divide-y divide-line border-y border-line">
        {sizes.map((s) => (
          <li key={s.id} className="flex items-center justify-between gap-4 py-3 text-body-sm">
            <span className="flex flex-wrap items-center gap-4">
              <span className="w-16 text-body">{s.label}</span>
              <StockRowForm stockId={s.id} quantity={s.quantity} label={`size ${s.label}`} />
            </span>
            <RemoveSizeButton
              stockId={s.id}
              label={s.label}
              disabled={s.quantity > 0 || sizes.length <= 1}
            />
          </li>
        ))}
      </ul>

      <form action={addAction} className="flex flex-wrap items-end gap-4">
        <input type="hidden" name="productId" value={productId} />
        <div className="flex flex-col gap-2">
          <label htmlFor="new-size" className="eyebrow text-muted">
            New size
          </label>
          <input
            id="new-size"
            name="size"
            required
            maxLength={16}
            className="h-10 w-32 border border-line-strong bg-paper px-3 text-body outline-none focus:border-ink"
          />
        </div>
        <button type="submit" className="btn btn-secondary btn-sm" disabled={adding}>
          {adding ? "Adding…" : "Add size"}
        </button>
        <FormMessage state={addState} />
      </form>
      <p className="text-caption text-muted">
        New sizes start at 0 units (sold out). A size with 0 units shows as sold out on the
        storefront.
      </p>
    </div>
  );
}

/**
 * Own action state per row, so a refusal shows next to the size it concerns.
 * On success the row disappears, which is the confirmation.
 */
function RemoveSizeButton({
  stockId,
  label,
  disabled,
}: {
  stockId: string;
  label: string;
  disabled: boolean;
}) {
  const [state, action, pending] = useActionState<AdminFormState, FormData>(removeSize, null);
  return (
    <form action={action} className="flex items-center gap-3">
      <input type="hidden" name="stockId" value={stockId} />
      {state && !state.ok && (
        <span aria-live="polite" className="text-caption text-danger">
          {state.message}
        </span>
      )}
      <button
        type="submit"
        className="btn btn-ghost btn-sm"
        disabled={pending || disabled}
        title={disabled ? "Only a size with 0 units can be removed, and one size must remain" : undefined}
      >
        Remove<span className="sr-only"> size {label}</span>
      </button>
    </form>
  );
}
