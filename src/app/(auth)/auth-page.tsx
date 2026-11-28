import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";
import { safeNext } from "@/lib/session";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/**
 * Shared sign-in / sign-up layout. The heading is the static shell; the form
 * reads `?next=` so it streams in behind a fallback of the same height.
 */
export function AuthPage({
  mode,
  eyebrow,
  title,
  intro,
  searchParams,
}: {
  mode: "sign-in" | "sign-up";
  eyebrow: string;
  title: string;
  intro: string;
  searchParams: SearchParams;
}) {
  return (
    <main className="section flex-1">
      <div className="container-page">
        <div className="mx-auto flex max-w-narrow flex-col gap-8">
          <header className="flex flex-col gap-4 text-center">
            <p className="eyebrow text-muted">{eyebrow}</p>
            <h1 className="text-heading-1">{title}</h1>
            <p className="text-body text-muted">{intro}</p>
          </header>
          <Suspense fallback={<div className={mode === "sign-up" ? "min-h-120" : "min-h-96"} />}>
            <Form mode={mode} searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </main>
  );
}

async function Form({ mode, searchParams }: { mode: "sign-in" | "sign-up"; searchParams: SearchParams }) {
  const { next } = await searchParams;
  return <AuthForm mode={mode} next={safeNext(Array.isArray(next) ? next[0] : next)} />;
}
