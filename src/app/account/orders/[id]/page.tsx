import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import { formatPrice } from "@/lib/catalog";
import { getOrderForUser } from "@/lib/orders";
import { orderStatusLabel } from "@/lib/orders-shared";
import { requireUser } from "@/lib/session";

import { CLIENT_SERVICES, DetailList, PageHeader, Panel, Skeleton } from "../../account-ui";
import { RefreshButton } from "../refresh-button";

export const metadata: Metadata = {
  title: "Order | Maison Noir",
  robots: { index: false, follow: false },
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const money = (cents: number) => formatPrice(cents / 100);
// Rendered on the server, so label the zone rather than imply the customer's local time.
const dateTime = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "long",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZoneName: "short",
});

type Order = NonNullable<Awaited<ReturnType<typeof getOrderForUser>>>;

/**
 * Order confirmation and status. Everything shown comes from the order as
 * stored: rendering this page never changes it. An order is "paid" only once
 * the server verified the payment (Checkout signature + Razorpay API, the
 * signed `order.paid` webhook, or `checkOrderPayment` asking Razorpay's API).
 * Arriving from checkout (`?confirming=1`) with the order still pending shows
 * "Confirming" and polls `checkOrderPayment` until the order is paid.
 */
export default function OrderPage({ params, searchParams }: PageProps<"/account/orders/[id]">) {
  return (
    <Suspense fallback={<OrderSkeleton />}>
      <OrderContents params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function OrderContents({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  // Set by the checkout after a verified payment; only then is a pending
  // order expected to flip to paid within moments, so only then do we poll.
  const justPaid = (await searchParams).confirming === "1";
  const user = await requireUser(`/account/orders/${id}`);
  if (!UUID.test(id)) notFound();
  // Scoped to the signed-in user: someone else's order id is a 404.
  const order = await getOrderForUser(id, user.id);
  if (!order) notFound();

  const view = describe(order, justPaid);
  const reference = order.id.slice(0, 8).toUpperCase();
  const itemCount = order.items.reduce((sum, i) => sum + i.quantity, 0);
  const a = order.shippingAddress;

  return (
    <div className="flex flex-col gap-10">
      <PageHeader title={view.title}>
        <p className="text-body text-muted">
          Order {reference} · Placed {dateTime.format(order.createdAt)}
        </p>
      </PageHeader>

      {/* Persistent live region: when polling re-renders the order as paid, the change is announced. */}
      <div aria-live="polite" aria-atomic="true">
        <Panel title={view.panelTitle}>{view.panel}</Panel>
      </div>

      <section aria-labelledby="items-heading" className="flex flex-col gap-4">
        <h2 id="items-heading" className="eyebrow">
          {itemCount} {itemCount === 1 ? "item" : "items"}
        </h2>
        <ul className="divide-y divide-line border-y border-line">
          {order.items.map((item) => (
            <OrderLine key={item.id} item={item} />
          ))}
        </ul>
        <dl className="ml-auto flex w-full max-w-sm flex-col gap-3 text-body-sm">
          <div className="flex justify-between">
            <dt className="text-muted">Subtotal</dt>
            <dd className="tabular-nums">{money(order.subtotalCents)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Shipping</dt>
            <dd>Complimentary</dd>
          </div>
          <div className="flex items-baseline justify-between border-t border-line pt-3">
            <dt className="text-body">{order.status === "paid" ? "Total paid" : "Total"}</dt>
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
            { label: "Status", value: view.statusLabel },
            { label: "Order number", value: reference },
            ...(order.paidAt ? [{ label: "Paid", value: dateTime.format(order.paidAt) }] : []),
            ...(order.razorpayPaymentId
              ? [
                  {
                    label: "Payment reference",
                    value: <span className="break-all tabular-nums">{order.razorpayPaymentId}</span>,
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

      <div className="flex flex-wrap gap-3">
        {view.primaryAction}
        <Link href="/account/orders" className="btn btn-secondary">
          All orders
        </Link>
      </div>
    </div>
  );
}

/** Heading, message and next step for each state the stored order can be in. */
function describe(
  order: Order,
  justPaid: boolean,
): {
  title: string;
  panelTitle: string;
  panel: ReactNode;
  statusLabel: string;
  primaryAction: ReactNode;
} {
  const continueShopping = (
    <Link href="/collections/new" className="btn btn-primary">
      Continue shopping
    </Link>
  );
  const returnToBag = (
    <Link href="/cart" className="btn btn-primary">
      Return to your bag
    </Link>
  );
  const contact = (
    <a href={CLIENT_SERVICES.href} className="link whitespace-nowrap">
      {CLIENT_SERVICES.label}
    </a>
  );

  if (order.status === "paid" && order.stockConflict) {
    return {
      title: "Thank you for your order",
      panelTitle: "One piece needs attention",
      panel: (
        <p className="text-body text-muted">
          We received your payment of {money(order.totalCents)}, but a piece in this order sold out
          moments before it was confirmed. Client Services will contact you to arrange an
          alternative or a full refund. You can also reach us on {contact}.
        </p>
      ),
      statusLabel: orderStatusLabel(order.status, true),
      primaryAction: continueShopping,
    };
  }
  if (order.status === "paid") {
    return {
      title: "Thank you for your order",
      panelTitle: "Payment received",
      panel: (
        <p className="text-body text-muted">
          We received your payment of {money(order.totalCents)} and your order is confirmed.
          Questions? Client Services is on {contact}.
        </p>
      ),
      statusLabel: orderStatusLabel(order.status),
      primaryAction: continueShopping,
    };
  }
  if (order.status === "cancelled") {
    return {
      title: "Order cancelled",
      panelTitle: "No payment taken",
      panel: (
        <p className="text-body text-muted">
          This checkout couldn&apos;t be started, so no payment was taken. The pieces you chose are
          still in your bag.
        </p>
      ),
      statusLabel: orderStatusLabel(order.status),
      primaryAction: returnToBag,
    };
  }
  if (justPaid) {
    return {
      title: "Confirming your payment",
      panelTitle: "Almost there",
      panel: (
        <>
          <p className="text-body text-muted">
            Razorpay has your payment and we&apos;re waiting for its final confirmation. This
            usually takes a few seconds, and you won&apos;t be charged twice. You can leave this
            page: the order will update on its own.
          </p>
          <RefreshButton orderId={order.id} />
        </>
      ),
      statusLabel: "Confirming payment",
      primaryAction: null,
    };
  }
  return {
    title: "Payment not completed",
    panelTitle: "Not charged",
    panel: (
      <>
        <p className="text-body text-muted">
          We haven&apos;t received a payment for this order, so you haven&apos;t been charged. If
          you paid moments ago, it will appear here shortly.
        </p>
        {order.lastPaymentError && (
          <p className="text-body-sm text-danger">Last attempt: {order.lastPaymentError}</p>
        )}
      </>
    ),
    statusLabel: orderStatusLabel(order.status),
    primaryAction: returnToBag,
  };
}

function OrderLine({ item }: { item: Order["items"][number] }) {
  const image = item.product?.images[0];
  return (
    <li className="flex gap-4 py-5 sm:gap-6">
      <div className="relative aspect-[4/5] w-16 shrink-0 overflow-hidden bg-canvas sm:w-20">
        {image && <Image src={image.src} alt="" fill sizes="5rem" className="object-cover" />}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-body-sm">
            {item.product ? (
              <Link href={`/products/${item.productSlug}`} className="link-reveal">
                {item.productName}
              </Link>
            ) : (
              item.productName
            )}
          </p>
          <p className="text-caption text-muted tabular-nums">
            {item.size && `Size ${item.size} · `}Qty {item.quantity}
            {item.quantity > 1 && ` × ${money(item.unitPriceCents)}`}
          </p>
        </div>
        <p className="text-body-sm tabular-nums">{money(item.unitPriceCents * item.quantity)}</p>
      </div>
    </li>
  );
}

/** Same shape as the page: header, status panel, item rows, totals. */
function OrderSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-10">
      <div className="flex flex-col gap-4 border-b border-line pb-8 lg:pb-10">
        <div className="h-12 w-3/4 max-w-md bg-canvas" />
        <div className="h-5 w-64 max-w-full bg-canvas" />
      </div>
      <div className="h-36 border border-line bg-canvas" />
      <div className="flex flex-col divide-y divide-line border-y border-line">
        {[0, 1].map((i) => (
          <div key={i} className="flex gap-4 py-5">
            <div className="aspect-[4/5] w-16 bg-canvas sm:w-20" />
            <div className="flex flex-1 flex-col gap-2">
              <div className="h-4 w-1/2 bg-canvas" />
              <div className="h-3 w-1/4 bg-canvas" />
            </div>
          </div>
        ))}
      </div>
      <Skeleton lines={3} />
    </div>
  );
}
