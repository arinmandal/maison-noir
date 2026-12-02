import Link from "next/link";
import { Suspense } from "react";
import { AdminNav, AdminNavLinks } from "./admin-nav";

/**
 * Admin shell: breadcrumb and section navigation. It must not read the
 * session (layouts and pages render in parallel, so a check here protects
 * nothing); every admin page calls `requireAdmin()` itself inside `<Suspense>`.
 */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <main className="flex-1">
      <nav aria-label="Breadcrumb" className="container-page py-4 lg:py-6">
        <ol className="flex flex-wrap items-center gap-2 text-caption text-muted">
          <li>
            <Link href="/" className="link-muted">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-ink">
            Admin
          </li>
        </ol>
      </nav>

      <div className="container-page pb-section">
        <div className="grid gap-8 lg:grid-cols-[11rem_minmax(0,1fr)] lg:gap-16 lg:pt-4">
          <Suspense fallback={<AdminNavLinks pathname={null} />}>
            <AdminNav />
          </Suspense>
          <div className="min-w-0">{children}</div>
        </div>
      </div>
    </main>
  );
}
