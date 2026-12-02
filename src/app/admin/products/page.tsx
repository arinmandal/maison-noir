import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";

import { StockBadge } from "@/components/stock-badge";
import { listAdminProducts } from "@/lib/admin-catalog";
import { stockStatus } from "@/lib/catalog";
import { requireAdmin } from "@/lib/session";

import { AdminHeader, AdminTable, money, Skeleton, Td } from "../admin-ui";
import { RefreshCatalogForm } from "../refresh-catalog-form";

export const metadata: Metadata = {
  title: "Products | Admin | Maison Noir",
  robots: { index: false, follow: false },
};

/**
 * Every admin page calls `requireAdmin()` itself, inside `<Suspense>`:
 * the layout can't protect it (layouts and pages render in parallel).
 */
export default function AdminProductsPage() {
  return (
    <div className="flex flex-col gap-10">
      <AdminHeader title="Products">
        <Link href="/admin/products/new" className="btn btn-primary btn-sm">
          New product
        </Link>
      </AdminHeader>
      <Suspense fallback={<Skeleton lines={8} />}>
        <ProductsTable />
      </Suspense>
    </div>
  );
}

async function ProductsTable() {
  await requireAdmin("/admin/products");
  const rows = await listAdminProducts();

  return (
    <div className="flex flex-col gap-8">
      {rows.length === 0 ? (
        <p className="text-body text-muted">No products yet.</p>
      ) : (
        <AdminTable head={["", "Product", "Reference", "Category", "Price", "Stock", ""]}>
          {rows.map((p) => {
            const units = p.stock.reduce((sum, s) => sum + s.quantity, 0);
            const sizeCount = p.stock.filter((s) => s.size !== null).length;
            return (
              <tr key={p.id}>
                <Td className="w-14">
                  {p.images[0] && (
                    <Image
                      src={p.images[0].src}
                      alt=""
                      width={40}
                      height={50}
                      className="h-[50px] w-10 bg-canvas object-cover"
                    />
                  )}
                </Td>
                <Td>
                  <Link href={`/admin/products/${p.id}`} className="link-muted text-ink">
                    {p.name}
                  </Link>
                  {p.badge && <span className="eyebrow ml-2 text-muted">{p.badge}</span>}
                </Td>
                <Td className="whitespace-nowrap text-muted">{p.reference}</Td>
                <Td className="whitespace-nowrap">{p.category.name}</Td>
                <Td className="whitespace-nowrap tabular-nums">{money(p.priceCents)}</Td>
                <Td className="whitespace-nowrap">
                  <StockBadge status={stockStatus(units)} units={units} />
                  <span className="text-caption text-muted">
                    {units} units{sizeCount > 0 ? ` · ${sizeCount} sizes` : ""}
                  </span>
                </Td>
                <Td className="whitespace-nowrap text-right">
                  <Link href={`/admin/products/${p.id}`} className="link">
                    Edit
                  </Link>
                </Td>
              </tr>
            );
          })}
        </AdminTable>
      )}
      <div className="flex flex-col gap-3 border-t border-line pt-8">
        <p className="text-body-sm text-muted">
          Edits made here refresh the storefront immediately. Use this only after changing rows
          outside the app (seed, Drizzle Studio).
        </p>
        <RefreshCatalogForm />
      </div>
    </div>
  );
}
