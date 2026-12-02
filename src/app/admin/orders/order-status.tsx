import type { OrderStatus } from "@/lib/orders-shared";

/** Admin wording for an order's state (the customer-facing one is `orderStatusLabel`). */
export function adminStatusLabel(status: OrderStatus, stockConflict: boolean) {
  if (status === "paid") return stockConflict ? "Paid · stock conflict" : "Paid";
  if (status === "cancelled") return "Cancelled";
  return "Pending payment";
}

export function AdminOrderStatus({
  status,
  stockConflict,
}: {
  status: OrderStatus;
  stockConflict: boolean;
}) {
  const tone =
    status === "paid" && stockConflict
      ? "text-danger"
      : status === "paid"
        ? "text-success"
        : "text-muted";
  return <span className={`eyebrow ${tone}`}>{adminStatusLabel(status, stockConflict)}</span>;
}
