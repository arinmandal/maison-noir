import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { listCategoriesWithCounts } from "@/lib/admin-catalog";
import { requireAdmin } from "@/lib/session";

import { AdminHeader, AdminTable, Skeleton, Td } from "../admin-ui";
import { CategoryForm } from "./category-form";

export const metadata: Metadata = {
  title: "Categories | Admin | Maison Noir",
  robots: { index: false, follow: false },
};

export default function AdminCategoriesPage() {
  return (
    <div className="flex flex-col gap-10">
      <AdminHeader title="Categories" description="Each category is a collection page on the storefront." />
      <Suspense fallback={<Skeleton lines={8} />}>
        <Categories />
      </Suspense>
    </div>
  );
}

async function Categories() {
  await requireAdmin("/admin/categories");
  const rows = await listCategoriesWithCounts();

  return (
    <div className="flex flex-col gap-12">
      {rows.length === 0 ? (
        <p className="text-body text-muted">No categories yet.</p>
      ) : (
        <AdminTable head={["Position", "Category", "Slug", "Home tile", "Products", ""]}>
          {rows.map((c) => (
            <tr key={c.id}>
              <Td className="w-20 tabular-nums text-muted">{c.position}</Td>
              <Td>
                <Link href={`/admin/categories/${c.id}`} className="link-muted text-ink">
                  {c.name}
                </Link>
                {c.eyebrow && <span className="block text-caption text-muted">{c.eyebrow}</span>}
              </Td>
              <Td className="text-muted">/collections/{c.slug}</Td>
              <Td>{c.featured ? "Featured" : <span className="text-muted">No</span>}</Td>
              <Td className="tabular-nums">{c.productCount}</Td>
              <Td className="text-right">
                <Link href={`/admin/categories/${c.id}`} className="link">
                  Edit
                </Link>
              </Td>
            </tr>
          ))}
        </AdminTable>
      )}

      <section className="flex flex-col gap-6 border-t border-line pt-10">
        <h2 className="text-heading-2">New category</h2>
        <CategoryForm />
      </section>
    </div>
  );
}
