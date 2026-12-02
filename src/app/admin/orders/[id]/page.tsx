import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { isUuid } from "@/lib/admin-shared";
import { getOrderForAdmin } from "@/lib/orders";
import { requireAdmin } from "@/lib/session";

import { DetailList, Panel } from "../../../account/account-ui";
import { AdminHeader, money, orderRef, Skeleton } from "../../admin-ui";
import { adminStatusLabel } from "../order-status";

export const metadata: Metadata = {
  title: "Order | Admin | Maison Noir",
  robots: { index: false, follow: false },
};

const dateTime = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "long",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZoneName: "short",
});

/** Read-only view of any customer's order. Status is never changed here. */
export default function AdminOrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  return (
    <Suspense fallback={<Skeleton lines={12} />}>
      <AdminOrder params={params} />
    </Suspense>
  );
}

async function AdminOrder({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireAdmin(`/admin/orders/${id}`);
  if (!isUuid(id)) notFound();
  const order = await getOrderForAdmin(id);
  if (!order) notFound();

  const a = order.shippingAddress;
  const units = order.items.reduce((sum, i) => sum + i.quantity, 0);
  const mono = (value: string) => <span className="break-all tabular-nums">{value}</span>;

  return (
    <div className="flex flex-col gap-10">
      <AdminHeader
        title={`Order ${orderRef(order.id)}`}
        description={`Placed ${dateTime.format(order.createdAt)}`}
      >
        <Link href="/admin/orders" className="link-muted text-body-sm">
          Back to orders
        </Link>
      </AdminHeader>

      {order.stockConflict && (
        <Panel title="Needs attention">
          <p className="text-body text-muted">
            This order was paid, but stock ran out before it could be decremented, so stock was not
            changed. Restock and fulfil it, or refund the payment in the Razorpay dashboard.
          </p>
        </Panel>
      )}

      <section aria-labelledby="items-heading" className="flex flex-col gap-4">
        <h2 id="items-heading" className="eyebrow">
          {units} {units === 1 ? "item" : "items"}
        </h2>
        <ul className="divide-y divide-line border-y border-line">
          {order.items.map((item) => {
            const image = item.product?.images[0];
            return (
              <li key={item.id} className="flex gap-4 py-4">
                <div className="relative aspect-[4/5] w-14 shrink-0 overflow-hidden bg-canvas">
                  {image && <Image src={image.src} alt="" fill sizes="3.5rem" className="object-cover" />}
                </div>
                <div className="flex min-w-0 flex-1 flex-wrap items-start justify-between gap-x-6 gap-y-1">
                  <div className="flex flex-col gap-1">
                    <p className="text-body-sm">
                      {item.productId ? (
                        <Link href={`/admin/products/${item.productId}`} className="link-reveal">
                          {item.productName}
                        </Link>
                      ) : (
                        <>
                          {item.productName} <span className="text-muted">(deleted)</span>
                        </>
                      )}
                    </p>
                    <p className="text-caption text-muted tabular-nums">
                      {item.size ? `Size ${item.size} · ` : ""}Qty {item.quantity} ×{" "}
                      {money(item.unitPriceCents)}
                    </p>
                  </div>
                  <p className="text-body-sm tabular-nums">
                    {money(item.unitPriceCents * item.quantity)}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
        <dl className="ml-auto flex w-full max-w-sm flex-col gap-3 text-body-sm">
          <div className="flex justify-between">
            <dt className="text-muted">Subtotal</dt>
            <dd className="tabular-nums">{money(order.subtotalCents)}</dd>
          </div>
          <div className="flex items-baseline justify-between border-t border-line pt-3">
            <dt className="text-body">Total ({order.currency})</dt>
            <dd className="text-title tabular-nums">{money(order.totalCents)}</dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="details-heading" className="flex flex-col gap-2">
        <h2 id="details-heading" className="eyebrow">
          Order details
        </h2>
        <DetailList
          rows={[
            { label: "Status", value: adminStatusLabel(order.status, order.stockConflict) },
            { label: "Order id", value: mono(order.id) },
            {
              label: "Customer",
              value: (
                <>
                  {order.user.name}
                  <br />
                  <a href={`mailto:${order.user.email}`} className="link">
                    {order.user.email}
                  </a>
                </>
              ),
            },
            ...(order.paidAt ? [{ label: "Paid", value: dateTime.format(order.paidAt) }] : []),
            ...(order.razorpayOrderId
              ? [{ label: "Razorpay order", value: mono(order.razorpayOrderId) }]
              : []),
            ...(order.razorpayPaymentId
              ? [{ label: "Razorpay payment", value: mono(order.razorpayPaymentId) }]
              : []),
            ...(order.lastPaymentError
              ? [
                  {
                    label: "Last payment error",
                    value: <span className="text-danger">{order.lastPaymentError}</span>,
                  },
                ]
              : []),
            {
              label: "Ship to",
              value: (
                <>
                  {a.name}
                  <br />
                  {a.line1}
                  {a.line2 && (
                    <>
                      <br />
                      {a.line2}
                    </>
                  )}
                  <br />
                  {a.city}, {a.state} {a.postalCode}
                  <br />
                  <span className="text-muted">{a.phone}</span>
                </>
              ),
            },
          ]}
        />
      </section>
    </div>
  );
}
