import Link from "next/link";

import { formatPrice } from "@/lib/catalog";
import type { listOrdersForUser } from "@/lib/orders";
import { orderStatusLabel } from "@/lib/orders-shared";

/** Unpaid orders are only listed while a late payment could still arrive. */
export const PENDING_VISIBLE_MS = 3 * 24 * 60 * 60 * 1000;

type OrderSummary = Awaited<ReturnType<typeof listOrdersForUser>>[number];

const money = (cents: number) => formatPrice(cents / 100);
const date = new Intl.DateTimeFormat("en-US", { dateStyle: "medium" });

/**
 * Order rows linking to `/account/orders/[id]`: reference, date and item
 * count on the left, total and payment status on the right. Used by the
 * orders page and the account overview's "Recent orders".
 */
export function OrderList({ orders }: { orders: OrderSummary[] }) {
  return (
    <ul className="divide-y divide-line border-y border-line">
      {orders.map((o) => {
        const units = o.items.reduce((sum, i) => sum + i.quantity, 0);
        return (
          <li key={o.id}>
            <Link
              href={`/account/orders/${o.id}`}
              className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-5 transition-colors hover:bg-canvas"
            >
              <span className="flex flex-col gap-1">
                <span className="text-body">Order {o.id.slice(0, 8).toUpperCase()}</span>
                <span className="text-caption text-muted">
                  {date.format(o.createdAt)} · {units} {units === 1 ? "item" : "items"}
                </span>
              </span>
              <span className="flex flex-col items-end gap-1">
                <span className="text-body tabular-nums">{money(o.totalCents)}</span>
                <span
                  className={`eyebrow ${o.status === "paid" && !o.stockConflict ? "text-muted" : "text-danger"}`}
                >
                  {orderStatusLabel(o.status, o.stockConflict)}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
