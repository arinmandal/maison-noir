import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { getCategoryWithCount } from "@/lib/admin-catalog";
import { isUuid } from "@/lib/admin-shared";
import { requireAdmin } from "@/lib/session";

import { AdminHeader, Skeleton } from "../../admin-ui";
import { CategoryForm, DeleteCategoryForm } from "../category-form";

export const metadata: Metadata = {
  title: "Edit category | Admin | Maison Noir",
  robots: { index: false, follow: false },
};

export default function EditCategoryPage({ params }: PageProps<"/admin/categories/[id]">) {
  return (
    <Suspense fallback={<Skeleton lines={8} />}>
      <EditCategory params={params} />
    </Suspense>
  );
}

async function EditCategory({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireAdmin(`/admin/categories/${id}`);
  if (!isUuid(id)) notFound();
  const category = await getCategoryWithCount(id);
  if (!category) notFound();

  return (
    <div className="flex flex-col gap-10">
      <AdminHeader
        title={category.name}
        description={`${category.productCount} ${category.productCount === 1 ? "product" : "products"}`}
      >
        <Link href={`/collections/${category.slug}`} className="btn btn-secondary btn-sm">
          View in store
        </Link>
        <Link href="/admin/categories" className="link-muted text-body-sm">
          Back to categories
        </Link>
      </AdminHeader>

      <CategoryForm category={category} />

      <section className="flex flex-col gap-4 border-t border-line pt-10">
        <h2 className="text-heading-2">Delete</h2>
        {category.productCount === 0 ? (
          <DeleteCategoryForm id={category.id} />
        ) : (
          <p className="text-body text-muted">
            A category can only be deleted once no products use it. Move its products to another
            category first.
          </p>
        )}
      </section>
    </div>
  );
}
