import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { listOrdersForUser } from "@/lib/orders";
import { requireUser } from "@/lib/session";

import { PageHeader, Skeleton } from "../account-ui";
import { OrderList, PENDING_VISIBLE_MS } from "./order-list";

export const metadata: Metadata = {
  title: "Your orders | Maison Noir",
  robots: { index: false, follow: false },
};

export default function OrdersPage() {
  return (
    <div className="flex flex-col gap-10">
      <PageHeader title="Your orders" />
      <Suspense fallback={<Skeleton lines={4} />}>
        <Orders />
      </Suspense>
    </div>
  );
}

async function Orders() {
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

  return <OrderList orders={orders} />;
}
