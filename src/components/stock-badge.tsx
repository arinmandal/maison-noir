import type { StockStatus } from "@/lib/catalog";

const tone: Record<StockStatus, string> = {
  in_stock: "bg-success",
  low_stock: "bg-accent",
  out_of_stock: "bg-danger",
};

/** Availability line: a small colored dot plus a plain-language label. */
export function StockBadge({
  status,
  units,
  className = "",
}: {
  status: StockStatus;
  units: number;
  className?: string;
}) {
  const label =
    status === "out_of_stock"
      ? "Sold out"
      : status === "low_stock"
        ? `Only ${units} left`
        : "In stock";

  return (
    <p className={`flex items-center gap-2 text-body-sm ${className}`}>
      <span aria-hidden="true" className={`size-1.5 rounded-full ${tone[status]}`} />
      {label}
    </p>
  );
}
