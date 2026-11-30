import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";
import { getCurrentUser, safeNext } from "@/lib/session";

type Mode = "sign-in" | "sign-up";
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/**
 * Shared sign-in / sign-up layout. The heading is the static shell; the form
 * reads `?next=` and the session (signed-in visitors skip straight to `next`),
 * so it streams in behind a skeleton of the same shape.
 */
export function AuthPage({
  mode,
  eyebrow,
  title,
  intro,
  searchParams,
}: {
  mode: Mode;
  eyebrow: string;
  title: string;
  intro: string;
  searchParams: SearchParams;
}) {
  return (
    <main className="section flex-1">
      <div className="container-page">
        <div className="mx-auto flex max-w-narrow flex-col gap-10">
          <header className="flex flex-col gap-4 text-center">
            <p className="eyebrow text-muted">{eyebrow}</p>
            <h1 className="text-heading-1">{title}</h1>
            <p className="text-body text-muted">{intro}</p>
          </header>
          <Suspense fallback={<FormSkeleton fields={mode === "sign-up" ? 3 : 2} />}>
            <Form mode={mode} searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </main>
  );
}

async function Form({ mode, searchParams }: { mode: Mode; searchParams: SearchParams }) {
  const { next: raw } = await searchParams;
  const next = safeNext(Array.isArray(raw) ? raw[0] : raw);
  if (await getCurrentUser()) redirect(next);
  return <AuthForm mode={mode} next={next} />;
}

function FormSkeleton({ fields }: { fields: number }) {
  return (
    <div aria-hidden="true" className="flex flex-col gap-6">
      {Array.from({ length: fields }, (_, i) => (
        <div key={i} className="flex flex-col gap-2">
          <div className="h-3 w-20 bg-canvas" />
          <div className="h-12 bg-canvas" />
        </div>
      ))}
      <div className="mt-11 h-14 rounded-button bg-canvas" />
    </div>
  );
}
