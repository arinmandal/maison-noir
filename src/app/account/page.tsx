import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRightIcon } from "@/components/icons";
import { listOrdersForUser } from "@/lib/orders";
import { requireUser } from "@/lib/session";
import { CLIENT_SERVICES, PageHeader, Panel, Skeleton } from "./account-ui";
import { OrderList, PENDING_VISIBLE_MS } from "./orders/order-list";

/** How many orders the overview shows before "View all orders". */
const RECENT_ORDERS = 3;

export const metadata: Metadata = {
  title: "Your account | Maison Noir",
  robots: { index: false, follow: false },
};

/**
 * Static heading and Client Services panel; the greeting and details stream in
 * behind Suspense. `requireUser()` is the real gate (`src/proxy.ts` only pre-filters).
 */
export default function AccountOverviewPage() {
  return (
    <div className="flex flex-col gap-10">
      <PageHeader title="Your account">
        <Suspense fallback={<div aria-hidden="true" className="h-6 w-64 max-w-full bg-canvas" />}>
          <Greeting />
        </Suspense>
      </PageHeader>

      <section aria-labelledby="recent-orders-heading" className="flex flex-col gap-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="recent-orders-heading" className="eyebrow">
            Recent orders
          </h2>
          <Link
            href="/account/orders"
            className="eyebrow link-reveal inline-flex items-center gap-2 text-muted hover:text-ink"
          >
            View all orders
            <ArrowRightIcon width={16} height={16} />
          </Link>
        </div>
        <Suspense fallback={<Skeleton lines={3} className="py-5" />}>
          <RecentOrders />
        </Suspense>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <Suspense
          fallback={
            <Panel title="Account details">
              <Skeleton lines={2} />
            </Panel>
          }
        >
          <DetailsPanel />
        </Suspense>
        <Panel title="Client Services">
          <p className="text-body text-muted">
            Questions about a piece, an order or your account? Our advisors are here to help.
          </p>
          <a href={CLIENT_SERVICES.href} className="link self-start whitespace-nowrap text-body">
            {CLIENT_SERVICES.label}
          </a>
        </Panel>
      </div>

      <Link href="/collections/new" className="btn btn-secondary self-start">
        Continue shopping
      </Link>
    </div>
  );
}

async function Greeting() {
  const user = await requireUser("/account");
  const firstName = user.name.trim().split(/\s+/)[0];
  return <p className="text-body text-muted">Welcome back, {firstName}.</p>;
}

async function RecentOrders() {
  const user = await requireUser("/account");
  const orders = await listOrdersForUser(user.id, PENDING_VISIBLE_MS, RECENT_ORDERS);
  if (orders.length === 0) {
    return (
      <p className="border-y border-line py-5 text-body text-muted">
        You haven&apos;t placed any orders yet.
      </p>
    );
  }
  return <OrderList orders={orders} />;
}

async function DetailsPanel() {
  const user = await requireUser("/account");
  return (
    <Panel title="Account details">
      <div className="flex flex-col gap-1">
        <p className="text-body">{user.name}</p>
        <p className="text-body break-words text-muted">{user.email}</p>
      </div>
      <Link
        href="/account/details"
        className="eyebrow link-reveal inline-flex items-center gap-2 self-start"
      >
        View details
        <ArrowRightIcon width={16} height={16} />
      </Link>
    </Panel>
  );
}
