import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { listOrdersForAdmin } from "@/lib/orders";
import type { OrderStatus } from "@/lib/orders-shared";
import { requireAdmin } from "@/lib/session";

import { AdminHeader, AdminTable, money, orderRef, shortDate, Skeleton, Td } from "../admin-ui";
import { AdminOrderStatus } from "./order-status";

export const metadata: Metadata = {
  title: "Orders | Admin | Maison Noir",
  robots: { index: false, follow: false },
};

const LIMIT = 100;
const FILTERS: { key: string; status?: OrderStatus; attention?: boolean; label: string }[] = [
  { key: "all", label: "All" },
  { key: "paid", status: "paid", label: "Paid" },
  { key: "pending", status: "pending", label: "Pending" },
  { key: "cancelled", status: "cancelled", label: "Cancelled" },
  // Paid, but stock had run out: restock and fulfil, or refund in Razorpay.
  { key: "attention", attention: true, label: "Needs attention" },
];

const filterHref = (f: (typeof FILTERS)[number]) =>
  f.attention ? "/admin/orders?attention=1" : f.status ? `/admin/orders?status=${f.status}` : "/admin/orders";

export default function AdminOrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  return (
    <div className="flex flex-col gap-10">
      <AdminHeader title="Orders" description={`The latest ${LIMIT} orders, newest first.`} />
      <Suspense fallback={<Skeleton lines={10} />}>
        <OrdersTable searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function OrdersTable({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin("/admin/orders");
  const params = await searchParams;
  const attention = params.attention === "1";
  const status = attention ? undefined : FILTERS.find((f) => f.status && f.status === params.status)?.status;
  const active = attention ? "attention" : (status ?? "all");
  const orders = await listOrdersForAdmin({ status, stockConflict: attention, limit: LIMIT });

  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="Order status filter" className="flex flex-wrap gap-6">
        {FILTERS.map((f) => (
          <Link
            key={f.key}
            href={filterHref(f)}
            aria-current={f.key === active ? "page" : undefined}
            className="eyebrow link-reveal text-muted aria-[current=page]:text-ink"
          >
            {f.label}
          </Link>
        ))}
      </nav>

      {orders.length === 0 ? (
        <p className="text-body text-muted">
          {attention ? "No paid orders are waiting on stock." : "No orders."}
        </p>
      ) : (
        <AdminTable head={["Order", "Date", "Customer", "Items", "Total", "Status"]}>
          {orders.map((o) => {
            const units = o.items.reduce((sum, i) => sum + i.quantity, 0);
            return (
              <tr key={o.id}>
                <Td className="whitespace-nowrap">
                  <Link href={`/admin/orders/${o.id}`} className="link-muted text-ink tabular-nums">
                    {orderRef(o.id)}
                  </Link>
                </Td>
                <Td className="whitespace-nowrap text-muted">{shortDate.format(o.createdAt)}</Td>
                <Td className="max-w-[16rem] truncate">{o.user.email}</Td>
                <Td className="tabular-nums">{units}</Td>
                <Td className="whitespace-nowrap tabular-nums">{money(o.totalCents)}</Td>
                <Td className="whitespace-nowrap">
                  <AdminOrderStatus status={o.status} stockConflict={o.stockConflict} />
                </Td>
              </tr>
            );
          })}
        </AdminTable>
      )}
    </div>
  );
}
