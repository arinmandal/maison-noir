import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { formatPrice } from "@/lib/catalog";
import { listOrdersForUser } from "@/lib/orders";
import { orderStatusLabel } from "@/lib/orders-shared";
import { requireUser } from "@/lib/session";

import { PageHeader, Skeleton } from "../account-ui";

export const metadata: Metadata = {
  title: "Your orders | Maison Noir",
  robots: { index: false, follow: false },
};

const money = (cents: number) => formatPrice(cents / 100);
const date = new Intl.DateTimeFormat("en-US", { dateStyle: "medium" });
/** Unpaid orders are only listed while a late payment could still arrive. */
const PENDING_VISIBLE_MS = 3 * 24 * 60 * 60 * 1000;

export default function OrdersPage() {
  return (
    <div className="flex flex-col gap-10">
      <PageHeader title="Your orders" />
      <Suspense fallback={<Skeleton lines={4} />}>
        <OrderList />
      </Suspense>
    </div>
  );
}

async function OrderList() {
  const user = await requireUser("/account/orders");
  const orders = await listOrdersForUser(user.id, PENDING_VISIBLE_MS);

  if (orders.length === 0) {
    return (
      <div className="flex flex-col items-start gap-6">
        <p className="text-body text-muted">You haven&apos;t placed any orders yet.</p>
        <Link href="/collections/new" className="btn btn-primary">
          Discover new arrivals
        </Link>
      </div>
    );
  }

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
