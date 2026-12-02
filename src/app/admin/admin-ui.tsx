import type { ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

import { formatPrice } from "@/lib/catalog";

/** Shared, presentational pieces for the admin pages (no hooks: usable from server and client). */

export { Skeleton } from "../account/account-ui";

export const money = (cents: number) => formatPrice(cents / 100);
export const shortDate = new Intl.DateTimeFormat("en-US", { dateStyle: "medium" });
export const orderRef = (id: string) => id.slice(0, 8).toUpperCase();

export function AdminHeader({
  title,
  description,
  children,
}: {
  title: string;
  description?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-6 border-b border-line pb-8">
      <div className="flex flex-col gap-3">
        <p className="eyebrow text-muted">Admin</p>
        <h1 className="text-heading-1">{title}</h1>
        {description && <p className="text-body text-muted">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-3">{children}</div>}
    </header>
  );
}

/** A hairline-ruled data table that scrolls sideways on small screens. */
export function AdminTable({ head, children }: { head: ReactNode[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[40rem] border-collapse text-left">
        <thead>
          <tr className="border-b border-line-strong">
            {head.map((h, i) => (
              <th key={i} scope="col" className="eyebrow whitespace-nowrap py-3 pr-4 font-normal text-muted">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line text-body-sm">{children}</tbody>
      </table>
    </div>
  );
}

export function Td({ children, className = "" }: { children?: ReactNode; className?: string }) {
  return <td className={`py-3 pr-4 align-middle ${className}`}>{children}</td>;
}

const boxClass = (error?: string) =>
  `border bg-paper text-body outline-none transition-colors focus:border-ink disabled:bg-canvas disabled:text-muted ${
    error ? "border-danger" : "border-line-strong"
  }`;

function FieldShell({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="eyebrow text-muted">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="text-body-sm text-danger">
          {error}
        </p>
      )}
      {hint && (
        <p id={`${id}-hint`} className="text-caption text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

function describedBy(id: string, error?: string, hint?: ReactNode) {
  return [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(" ") || undefined;
}

export function TextAreaField({
  id,
  label,
  hint,
  error,
  ...props
}: { id: string; label: string; hint?: ReactNode; error?: string } & Omit<
  TextareaHTMLAttributes<HTMLTextAreaElement>,
  "id"
>) {
  return (
    <FieldShell id={id} label={label} hint={hint} error={error}>
      <textarea
        id={id}
        rows={4}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={`${boxClass(error)} px-4 py-3`}
        {...props}
      />
    </FieldShell>
  );
}

export function SelectField({
  id,
  label,
  hint,
  error,
  children,
  ...props
}: { id: string; label: string; hint?: ReactNode; error?: string } & Omit<
  SelectHTMLAttributes<HTMLSelectElement>,
  "id"
>) {
  return (
    <FieldShell id={id} label={label} hint={hint} error={error}>
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={`${boxClass(error)} h-12 px-3`}
        {...props}
      >
        {children}
      </select>
    </FieldShell>
  );
}

/** Form-level result line; announced politely when it changes. */
export function FormMessage({ state }: { state: { ok: boolean; message?: string } | null }) {
  return (
    <p aria-live="polite" className={`text-body-sm ${state?.ok ? "text-success" : "text-danger"}`}>
      {state?.message}
    </p>
  );
}
