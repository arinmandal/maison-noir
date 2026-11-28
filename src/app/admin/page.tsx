import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import { Suspense } from "react";
import { db } from "@/db";
import { user } from "@/db/schema";
import { requireAdmin } from "@/lib/session";
import { RefreshCatalogForm } from "./refresh-catalog-form";

export const metadata: Metadata = {
  title: "Admin | Maison Noir",
  robots: { index: false, follow: false },
};

/**
 * Admin home. Every admin page, server action and route handler must call
 * `requireAdmin()` itself: layout-level checks alone don't protect pages,
 * because layouts and pages render in parallel.
 */
export default function AdminPage() {
  return (
    <main className="section flex-1">
      <div className="container-content">
        <Suspense fallback={<div className="min-h-48" />}>
          <AdminDashboard />
        </Suspense>
      </div>
    </main>
  );
}

async function AdminDashboard() {
  const admin = await requireAdmin();
  const customers = await db.$count(user, eq(user.role, "customer"));

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-col gap-4">
        <p className="eyebrow text-muted">Admin</p>
        <h1 className="text-display">Maison dashboard</h1>
        <p className="text-body text-muted">Signed in as {admin.email}</p>
      </header>
      <dl className="grid max-w-md grid-cols-1 border-y border-line">
        <div className="flex items-baseline justify-between py-4">
          <dt className="eyebrow text-muted">Customers</dt>
          <dd className="text-heading-2">{customers}</dd>
        </div>
      </dl>
      <RefreshCatalogForm />
    </div>
  );
}
