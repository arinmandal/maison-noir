import Link from "next/link";
import { Suspense } from "react";
import { AccountNav, AccountNavLinks } from "./account-nav";

/**
 * Account shell: breadcrumb and section navigation. It must not read the
 * session (that would hold `{children}` behind the request); each page calls
 * `requireUser()` itself inside `<Suspense>`.
 */
export default function AccountLayout({ children }: LayoutProps<"/account">) {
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
            Account
          </li>
        </ol>
      </nav>

      <div className="container-page pb-section">
        <div className="grid gap-8 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-16 lg:pt-4">
          <Suspense fallback={<AccountNavLinks pathname={null} />}>
            <AccountNav />
          </Suspense>
          <div className="min-w-0">{children}</div>
        </div>
      </div>
    </main>
  );
}
