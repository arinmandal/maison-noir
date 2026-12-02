import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { listCategoryOptions } from "@/lib/admin-catalog";
import { requireAdmin } from "@/lib/session";

import { AdminHeader, Skeleton } from "../../admin-ui";
import { ProductForm } from "../product-form";

export const metadata: Metadata = {
  title: "New product | Admin | Maison Noir",
  robots: { index: false, follow: false },
};

export default function NewProductPage() {
  return (
    <div className="flex flex-col gap-10">
      <AdminHeader title="New product">
        <Link href="/admin/products" className="link-muted text-body-sm">
          Back to products
        </Link>
      </AdminHeader>
      <Suspense fallback={<Skeleton lines={10} />}>
        <NewProduct />
      </Suspense>
    </div>
  );
}

async function NewProduct() {
  await requireAdmin("/admin/products/new");
  const categories = await listCategoryOptions();
  if (categories.length === 0) {
    return (
      <p className="text-body text-muted">
        Create a{" "}
        <Link href="/admin/categories" className="link">
          category
        </Link>{" "}
        first.
      </p>
    );
  }
  return <ProductForm categories={categories} />;
}
