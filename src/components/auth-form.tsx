"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useLayoutEffect, useRef, useState, useTransition } from "react";
import { authClient } from "@/lib/auth-client";

type Mode = "sign-in" | "sign-up";
type FieldName = "name" | "email" | "password";
type Values = Record<FieldName, string>;
type Errors = Partial<Record<FieldName, string>>;
type FormError = { message: string; action?: { href: string; label: string } } | null;

/** Mirrors the server config in src/lib/auth.ts. */
const PASSWORD_MIN = 8;
const PASSWORD_MAX = 128;
const NAME_MAX = 100;
const EMAIL_MAX = 254;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const copy = {
  "sign-in": { submit: "Sign in", pending: "Signing in…" },
  "sign-up": { submit: "Create account", pending: "Creating your account…" },
} as const;

/**
 * Email/password form. It posts through `authClient` to `/api/auth/*` rather
 * than a server action: Better Auth only applies its rate limiter and origin
 * check on HTTP requests, not on direct `auth.api` calls.
 *
 * Fields validate when they lose focus and on submit, then re-check as you
 * type. Server errors land on the field they concern when there is one,
 * otherwise in the banner above the button.
 */
export function AuthForm({ mode, next }: { mode: Mode; next: string }) {
  const router = useRouter();
  const id = useId();
  const isSignUp = mode === "sign-up";
  const fields: FieldName[] = isSignUp ? ["name", "email", "password"] : ["email", "password"];

  const [values, setValues] = useState<Values>({ name: "", email: "", password: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({});
  const [formError, setFormError] = useState<FormError>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [pending, startTransition] = useTransition();
  // Next keeps visited pages mounted but hidden (React <Activity>). When this
  // form is hidden (after signing in, or following the sign-in/up link), drop
  // the password and any stale messages; keep name/email as a convenience.
  useLayoutEffect(
    () => () => {
      setValues((v) => ({ ...v, password: "" }));
      setShowPassword(false);
      setErrors({});
      setTouched({});
      setFormError(null);
    },
    [],
  );

  const input = (name: FieldName) =>
    document.getElementById(`${id}-${name}`) as HTMLInputElement | null;

  // Fields are disabled while a request is in flight, so focus can only move
  // to the field that needs attention once the form unlocks.
  const focusAfterPending = useRef<{ field: FieldName; select?: boolean } | null>(null);
  useEffect(() => {
    if (pending || !focusAfterPending.current) return;
    const { field, select } = focusAfterPending.current;
    focusAfterPending.current = null;
    const el = document.getElementById(`${id}-${field}`) as HTMLInputElement | null;
    if (select) el?.select();
    else el?.focus();
  }, [pending, id]);

  const validate = (name: FieldName, v: Values) => validateField(mode, name, v[name]);

  function onChange(name: FieldName, value: string) {
    const v = { ...values, [name]: value };
    setValues(v);
    if (touched[name]) setErrors((e) => ({ ...e, [name]: validate(name, v) }));
  }

  function onBlur(name: FieldName) {
    // Leaving an untouched empty field shouldn't shout at the visitor.
    if (!touched[name] && !values[name]) return;
    setTouched((t) => ({ ...t, [name]: true }));
    setErrors((e) => ({ ...e, [name]: validate(name, values) }));
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;

    const nextErrors: Errors = {};
    for (const f of fields) {
      const msg = validate(f, values);
      if (msg) nextErrors[f] = msg;
    }
    setTouched(Object.fromEntries(fields.map((f) => [f, true])));
    setErrors(nextErrors);
    setFormError(null);

    const firstInvalid = fields.find((f) => nextErrors[f]);
    if (firstInvalid) {
      input(firstInvalid)?.focus();
      return;
    }

    const email = values.email.trim();
    const name = values.name.trim();
    startTransition(async () => {
      let error: { status: number; code?: string } | null;
      try {
        ({ error } = isSignUp
          ? await authClient.signUp.email({ name, email, password: values.password })
          : await authClient.signIn.email({ email, password: values.password }));
      } catch {
        setFormError({ message: "We couldn't reach the Maison. Check your connection and try again." });
        return;
      }

      if (error) {
        const { field, message, action } = describeServerError(mode, error, next);
        if (field) {
          setErrors((er) => ({ ...er, [field]: message }));
          focusAfterPending.current = { field };
        } else {
          setFormError({ message, action });
          if (!isSignUp) focusAfterPending.current = { field: "password", select: true };
        }
        return;
      }

      // Don't leave the password in this (soon hidden, still mounted) page.
      setValues((v) => ({ ...v, password: "" }));
      // Stays pending (button spinner, locked fields) until the destination renders.
      router.replace(next);
      router.refresh();
    });
  }

  const fieldProps = (name: FieldName) => ({
    id: `${id}-${name}`,
    name,
    value: values[name],
    error: errors[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => onChange(name, e.target.value),
    onBlur: () => onBlur(name),
  });

  const passwordLongEnough = values.password.length >= PASSWORD_MIN;

  return (
    <form onSubmit={onSubmit} noValidate aria-busy={pending} className="flex flex-col gap-6">
      <fieldset disabled={pending} className="flex flex-col gap-6">
        <legend className="sr-only">{isSignUp ? "Your details" : "Your sign-in details"}</legend>

        {isSignUp && (
          <Field
            {...fieldProps("name")}
            label="Full name"
            autoComplete="name"
            maxLength={NAME_MAX}
          />
        )}

        <Field
          {...fieldProps("email")}
          label="Email"
          type="email"
          inputMode="email"
          autoComplete={isSignUp ? "email" : "username"}
          autoCapitalize="none"
          spellCheck={false}
          maxLength={EMAIL_MAX}
        />

        <Field
          {...fieldProps("password")}
          label="Password"
          type={showPassword ? "text" : "password"}
          autoComplete={isSignUp ? "new-password" : "current-password"}
          maxLength={PASSWORD_MAX}
          trailing={
            <button
              type="button"
              className="eyebrow h-full px-4 text-muted transition-colors hover:text-ink"
              aria-pressed={showPassword}
              aria-controls={`${id}-password`}
              onClick={() => setShowPassword((s) => !s)}
            >
              {showPassword ? "Hide" : "Show"}
              <span className="sr-only"> password</span>
            </button>
          }
          hint={
            isSignUp ? (
              <span className={passwordLongEnough ? "text-success" : undefined}>
                <span aria-hidden="true">{passwordLongEnough ? "✓ " : ""}</span>
                At least {PASSWORD_MIN} characters
                <span className="sr-only">{passwordLongEnough ? " (met)" : ""}</span>
              </span>
            ) : undefined
          }
        />
      </fieldset>

      {/* role="alert" is announced when inserted, so no empty live region (and gap) is needed. */}
      {formError && (
        <div role="alert" className="flex flex-col gap-1 border border-danger px-4 py-3 text-body-sm text-danger">
          <p>{formError.message}</p>
          {formError.action && (
            <Link href={formError.action.href} className="link self-start">
              {formError.action.label}
            </Link>
          )}
        </div>
      )}

      <button type="submit" className="btn btn-primary btn-block btn-lg">
        {pending && <Spinner />}
        {pending ? copy[mode].pending : copy[mode].submit}
      </button>

      <hr className="divider" />

      <p className="text-center text-body-sm text-muted">
        {isSignUp ? "Already have an account? " : "New to Maison Noir? "}
        <Link
          href={`/${isSignUp ? "sign-in" : "sign-up"}${next === "/account" ? "" : `?next=${encodeURIComponent(next)}`}`}
          className="link text-ink"
        >
          {isSignUp ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </form>
  );
}

export function Field({
  id,
  label,
  hint,
  error,
  trailing,
  ...input
}: {
  id: string;
  label: string;
  hint?: React.ReactNode;
  error?: string;
  trailing?: React.ReactNode;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "id">) {
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [error && errorId, hint && hintId].filter(Boolean).join(" ") || undefined;

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="eyebrow text-muted">
        {label}
      </label>
      <div
        className={`flex h-12 items-stretch border bg-paper transition-colors focus-within:border-ink ${
          error ? "border-danger" : "border-line-strong"
        } has-[:disabled]:bg-canvas`}
      >
        <input
          id={id}
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className="min-w-0 flex-1 bg-transparent px-4 text-body outline-none disabled:text-muted"
          {...input}
        />
        {trailing}
      </div>
      {error && (
        <p id={errorId} className="text-body-sm text-danger">
          {error}
        </p>
      )}
      {hint && (
        <p id={hintId} className="text-caption text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

export function Spinner() {
  return (
    <svg
      className="size-4 animate-spin"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function validateField(mode: Mode, name: FieldName, raw: string): string | undefined {
  const value = name === "password" ? raw : raw.trim();
  switch (name) {
    case "name":
      if (!value) return "Enter your name.";
      if (value.length > NAME_MAX) return `Name must be ${NAME_MAX} characters or fewer.`;
      return;
    case "email":
      if (!value) return "Enter your email address.";
      if (!EMAIL_RE.test(value)) return "Enter a valid email address, like name@example.com.";
      return;
    case "password":
      if (!value) return mode === "sign-up" ? "Create a password." : "Enter your password.";
      if (mode === "sign-up" && value.length < PASSWORD_MIN)
        return `Password must be at least ${PASSWORD_MIN} characters.`;
      if (value.length > PASSWORD_MAX) return `Password must be ${PASSWORD_MAX} characters or fewer.`;
      return;
  }
}

function describeServerError(
  mode: Mode,
  error: { status: number; code?: string },
  next: string,
): { field?: FieldName; message: string; action?: { href: string; label: string } } {
  if (error.status === 429) {
    return { message: "Too many attempts. Please wait a minute before trying again." };
  }
  if (mode === "sign-in") {
    // Same message for unknown email and wrong password: don't reveal which accounts exist.
    return { message: "That email and password don't match our records." };
  }
  switch (error.code) {
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return {
        message: "An account with this email already exists.",
        action: { href: `/sign-in?next=${encodeURIComponent(next)}`, label: "Sign in instead" },
      };
    case "INVALID_EMAIL":
      return { field: "email", message: "Enter a valid email address, like name@example.com." };
    case "PASSWORD_TOO_SHORT":
      return { field: "password", message: `Password must be at least ${PASSWORD_MIN} characters.` };
    case "PASSWORD_TOO_LONG":
      return { field: "password", message: `Password must be ${PASSWORD_MAX} characters or fewer.` };
    default:
      return { message: "We couldn't create your account. Please try again." };
  }
}
