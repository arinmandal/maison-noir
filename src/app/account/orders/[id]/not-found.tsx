import Link from "next/link";

import { PageHeader } from "../../account-ui";

/**
 * Shown for a malformed id, an unknown id and another customer's order alike,
 * so the response never reveals whether an order id exists.
 */
export default function OrderNotFound() {
  return (
    <div className="flex flex-col gap-10">
      <PageHeader title="Order not found">
        <p className="text-body text-muted">
          We couldn&apos;t find this order in your account. Check the link, or find it in your
          order history.
        </p>
      </PageHeader>
      <Link href="/account/orders" className="btn btn-primary self-start">
        View your orders
      </Link>
    </div>
  );
}
