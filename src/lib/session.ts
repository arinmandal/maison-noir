import "server-only";

import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";

import { auth, type Role } from "@/lib/auth";

/**
 * Auth data access layer: the only place that reads the session. Pages,
 * server actions and route handlers call `requireUser`/`requireAdmin`
 * themselves; `src/proxy.ts` is only an optimistic redirect, not a check.
 *
 * Session reads are request-time data, so call these inside a `<Suspense>`
 * boundary, never at the top level of a layout. They are deliberately not
 * `"use cache"`d: sign-out and role changes must apply on the next request.
 */

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: Date;
};

/** The signed-in user, or null. One DB read per request (React `cache`). */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  const { id, name, email, role, createdAt } = session.user;
  return { id, name, email, role: role === "admin" ? "admin" : "customer", createdAt };
});

/** Customer gate: redirects signed-out visitors to sign-in, then back to `next`. */
export async function requireUser(next = "/account"): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/sign-in?next=${encodeURIComponent(next)}`);
  return user;
}

/** Admin gate: signed-out → sign-in; signed-in non-admin → 404 (don't advertise /admin). */
export async function requireAdmin(next = "/admin"): Promise<CurrentUser> {
  const user = await requireUser(next);
  if (user.role !== "admin") notFound();
  return user;
}

/** Only same-site relative paths are allowed as post-auth destinations (open-redirect guard). */
export function safeNext(next: unknown, fallback = "/account"): string {
  if (typeof next !== "string") return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}
