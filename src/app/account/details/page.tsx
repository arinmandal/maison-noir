import type { Metadata } from "next";
import { Suspense } from "react";
import { requireUser } from "@/lib/session";
import { CLIENT_SERVICES, DetailList, memberSince, PageHeader, Skeleton } from "../account-ui";

export const metadata: Metadata = {
  title: "Account details | Maison Noir",
  robots: { index: false, follow: false },
};

export default function AccountDetailsPage() {
  return (
    <div className="flex flex-col gap-10">
      <PageHeader title="Account details">
        <p className="text-body text-muted">The information we hold for your Maison Noir account.</p>
      </PageHeader>

      <section aria-labelledby="personal-heading" className="flex flex-col gap-2">
        <h2 id="personal-heading" className="eyebrow">
          Personal information
        </h2>
        <Suspense fallback={<Skeleton lines={3} className="py-4" />}>
          <Details />
        </Suspense>
      </section>

      <section
        aria-labelledby="changes-heading"
        className="flex max-w-xl flex-col gap-3 bg-canvas p-6 lg:p-8"
      >
        <h2 id="changes-heading" className="eyebrow">
          Need to change something?
        </h2>
        <p className="text-body text-muted">
          To update your name, email address or password, contact Client Services at{" "}
          <a href={CLIENT_SERVICES.href} className="link whitespace-nowrap text-ink">
            {CLIENT_SERVICES.label}
          </a>
          .
        </p>
      </section>
    </div>
  );
}

async function Details() {
  const user = await requireUser("/account/details");
  return (
    <DetailList
      rows={[
        { label: "Name", value: user.name },
        { label: "Email", value: user.email },
        { label: "Member since", value: memberSince.format(user.createdAt) },
      ]}
    />
  );
}
