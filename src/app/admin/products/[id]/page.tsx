import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { getAdminProduct, listCategoryOptions } from "@/lib/admin-catalog";
import { isUuid } from "@/lib/admin-shared";
import { requireAdmin } from "@/lib/session";

import { AdminHeader, Skeleton } from "../../admin-ui";
import { ProductForm } from "../product-form";
import { StockRowForm } from "../../stock-row-form";
import { SizesPanel } from "./sizes-panel";

export const metadata: Metadata = {
  title: "Edit product | Admin | Maison Noir",
  robots: { index: false, follow: false },
};

export default function EditProductPage({ params, searchParams }: PageProps<"/admin/products/[id]">) {
  return (
    <Suspense fallback={<Skeleton lines={12} />}>
      <EditProduct params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function EditProduct({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  await requireAdmin(`/admin/products/${id}`);
  if (!isUuid(id)) notFound();

  const [product, categories] = await Promise.all([getAdminProduct(id), listCategoryOptions()]);
  if (!product) notFound();
  const created = (await searchParams).created === "1";
  const sized = product.stock.some((s) => s.size !== null);

  return (
    <div className="flex flex-col gap-10">
      <AdminHeader
        title={product.name}
        description={created ? "Product created. It is live on the storefront." : product.reference}
      >
        <Link href={`/products/${product.slug}`} className="btn btn-secondary btn-sm">
          View in store
        </Link>
        <Link href="/admin/products" className="link-muted text-body-sm">
          Back to products
        </Link>
      </AdminHeader>

      <ProductForm product={product} categories={categories} />

      <section className="flex flex-col gap-5 border-t border-line pt-10">
        <div className="flex flex-col gap-2">
          <h2 className="text-heading-2">Availability</h2>
          <p className="text-body-sm text-muted">
            Units on hand{sized ? " per size" : ""}. At 0 the storefront shows it as sold out and
            it can&apos;t be added to the bag. Paid orders decrement these automatically.
          </p>
        </div>
        {sized ? (
          <SizesPanel
            productId={product.id}
            sizes={product.stock.map((s) => ({ id: s.id, label: s.size!, quantity: s.quantity }))}
          />
        ) : (
          product.stock[0] && (
            <div className="flex flex-wrap items-center gap-4 border-y border-line py-3">
              <span className="text-body text-muted">One size</span>
              <StockRowForm stockId={product.stock[0].id} quantity={product.stock[0].quantity} label={product.name} />
            </div>
          )
        )}
      </section>
    </div>
  );
}
