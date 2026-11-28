import type { Metadata } from "next";
import { Suspense } from "react";
import { SignOutButton } from "@/components/sign-out-button";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Your account | Maison Noir",
  robots: { index: false, follow: false },
};

const memberSince = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" });

/**
 * Static heading, then the session-dependent details behind Suspense.
 * `requireUser()` is the real gate; `src/proxy.ts` only pre-filters.
 */
export default function AccountPage() {
  return (
    <main className="section flex-1">
      <div className="container-content flex flex-col gap-10">
        <header className="flex flex-col gap-4">
          <p className="eyebrow text-muted">Account</p>
          <h1 className="text-display">Your account</h1>
        </header>
        <Suspense fallback={<div className="min-h-48" />}>
          <AccountDetails />
        </Suspense>
      </div>
    </main>
  );
}

async function AccountDetails() {
  const user = await requireUser("/account");

  return (
    <section aria-labelledby="details-heading" className="flex max-w-xl flex-col gap-8">
      <h2 id="details-heading" className="text-heading-2">
        Welcome, {user.name}
      </h2>
      <dl className="divide-y divide-line border-y border-line">
        <Row label="Name" value={user.name} />
        <Row label="Email" value={user.email} />
        <Row label="Member since" value={memberSince.format(user.createdAt)} />
      </dl>
      <div>
        <SignOutButton />
      </div>
    </section>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[8rem_1fr] gap-4 py-4 sm:grid-cols-[12rem_1fr]">
      <dt className="eyebrow pt-0.5 text-muted">{label}</dt>
      <dd className="min-w-0 break-words text-body">{value}</dd>
    </div>
  );
}
