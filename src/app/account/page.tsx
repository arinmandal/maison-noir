import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRightIcon } from "@/components/icons";
import { requireUser } from "@/lib/session";
import { CLIENT_SERVICES, PageHeader, Panel, Skeleton } from "./account-ui";

export const metadata: Metadata = {
  title: "Your account | Maison Noir",
  robots: { index: false, follow: false },
};

/**
 * Static heading and Client Services panel; the greeting and details stream in
 * behind Suspense. `requireUser()` is the real gate (`src/proxy.ts` only pre-filters).
 */
export default function AccountOverviewPage() {
  return (
    <div className="flex flex-col gap-10">
      <PageHeader title="Your account">
        <Suspense fallback={<div aria-hidden="true" className="h-6 w-64 max-w-full bg-canvas" />}>
          <Greeting />
        </Suspense>
      </PageHeader>

      <div className="grid gap-6 md:grid-cols-2">
        <Suspense
          fallback={
            <Panel title="Account details">
              <Skeleton lines={2} />
            </Panel>
          }
        >
          <DetailsPanel />
        </Suspense>
        <Panel title="Client Services">
          <p className="text-body text-muted">
            Questions about a piece, an order or your account? Our advisors are here to help.
          </p>
          <a href={CLIENT_SERVICES.href} className="link self-start whitespace-nowrap text-body">
            {CLIENT_SERVICES.label}
          </a>
        </Panel>
      </div>

      <Link href="/collections/new" className="btn btn-secondary self-start">
        Continue shopping
      </Link>
    </div>
  );
}

async function Greeting() {
  const user = await requireUser("/account");
  const firstName = user.name.trim().split(/\s+/)[0];
  return <p className="text-body text-muted">Welcome back, {firstName}.</p>;
}

async function DetailsPanel() {
  const user = await requireUser("/account");
  return (
    <Panel title="Account details">
      <div className="flex flex-col gap-1">
        <p className="text-body">{user.name}</p>
        <p className="text-body break-words text-muted">{user.email}</p>
      </div>
      <Link
        href="/account/details"
        className="eyebrow link-reveal inline-flex items-center gap-2 self-start"
      >
        View details
        <ArrowRightIcon width={16} height={16} />
      </Link>
    </Panel>
  );
}
