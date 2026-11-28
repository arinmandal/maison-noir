"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { authClient } from "@/lib/auth-client";

type Mode = "sign-in" | "sign-up";

/**
 * Email/password form. It posts through `authClient` to `/api/auth/*` rather
 * than a server action: Better Auth only applies its rate limiter and origin
 * check on HTTP requests, not on direct `auth.api` calls.
 */
export function AuthForm({ mode, next }: { mode: Mode; next: string }) {
  const router = useRouter();
  const id = useId();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const isSignUp = mode === "sign-up";

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const name = String(form.get("name") ?? "").trim();
    setError(null);

    startTransition(async () => {
      const { error } = isSignUp
        ? await authClient.signUp.email({ name, email, password })
        : await authClient.signIn.email({ email, password });

      if (error) {
        setError(messageFor(mode, error.status, error.code));
        return;
      }
      router.replace(next);
      router.refresh();
    });
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5">
      {isSignUp && (
        <Field id={`${id}-name`} label="Name" name="name" autoComplete="name" maxLength={100} />
      )}
      <Field
        id={`${id}-email`}
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        maxLength={254}
      />
      <Field
        id={`${id}-password`}
        label="Password"
        name="password"
        type="password"
        autoComplete={isSignUp ? "new-password" : "current-password"}
        minLength={isSignUp ? 8 : undefined}
        maxLength={128}
        hint={isSignUp ? "At least 8 characters." : undefined}
      />

      <p role="alert" aria-live="polite" className="min-h-5 text-body-sm text-danger">
        {error}
      </p>

      <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={pending}>
        {pending ? "Please wait…" : isSignUp ? "Create account" : "Sign in"}
      </button>

      <p className="text-center text-body-sm text-muted">
        {isSignUp ? "Already have an account? " : "New to Maison Noir? "}
        <Link
          href={`/${isSignUp ? "sign-in" : "sign-up"}?next=${encodeURIComponent(next)}`}
          className="link text-ink"
        >
          {isSignUp ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </form>
  );
}

function Field({
  id,
  label,
  hint,
  ...input
}: { id: string; label: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="eyebrow text-muted">
        {label}
      </label>
      <input
        id={id}
        required
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="h-12 border border-line-strong bg-paper px-4 text-body outline-none transition-colors focus:border-ink"
        {...input}
      />
      {hint && (
        <p id={`${id}-hint`} className="text-caption text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

function messageFor(mode: Mode, status: number, code?: string): string {
  if (status === 429) return "Too many attempts. Please wait a moment and try again.";
  if (mode === "sign-in") return "Invalid email or password.";
  switch (code) {
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return "An account with this email already exists. Try signing in.";
    case "PASSWORD_TOO_SHORT":
      return "Password must be at least 8 characters.";
    case "PASSWORD_TOO_LONG":
      return "Password must be at most 128 characters.";
    case "INVALID_EMAIL":
      return "Enter a valid email address.";
    default:
      return "We couldn't create your account. Please try again.";
  }
}
