import type { ReactNode } from "react";

/** Shared, presentational pieces for the account pages. */

export const CLIENT_SERVICES = { label: "+1 (800) 555-0199", href: "tel:+18005550199" };

export const memberSince = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" });

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="flex flex-col gap-4 border-b border-line pb-8 lg:pb-10">
      <h1 className="text-display">{title}</h1>
      {children}
    </header>
  );
}

export function DetailList({ rows }: { rows: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="divide-y divide-line">
      {rows.map((row) => (
        <div
          key={row.label}
          className="flex flex-col gap-1 py-4 sm:grid sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-4"
        >
          <dt className="eyebrow pt-1 text-muted">{row.label}</dt>
          <dd className="text-body break-words">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-5 border border-line p-6 lg:p-8">
      <h2 className="eyebrow">{title}</h2>
      {children}
    </section>
  );
}

/** Skeleton bars in the shape of the content they stand in for. */
export function Skeleton({ lines = 3, className = "" }: { lines?: number; className?: string }) {
  return (
    <div aria-hidden="true" className={`flex flex-col gap-5 ${className}`}>
      {Array.from({ length: lines }, (_, i) => (
        <div key={i} className={`h-5 bg-canvas ${i % 2 ? "w-2/3" : "w-full"}`} />
      ))}
    </div>
  );
}
