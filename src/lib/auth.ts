import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";

import { db } from "@/db";
import * as schema from "@/db/schema";

const secret = process.env.BETTER_AUTH_SECRET;
if (process.env.NODE_ENV === "production" && (!secret || secret.length < 32)) {
  // Better Auth signs session cookies with this; a short or missing secret is a login bypass risk.
  throw new Error("BETTER_AUTH_SECRET must be set to at least 32 characters (openssl rand -base64 32)");
}

const appUrl = process.env.NEXT_PUBLIC_APP_URL;

export const auth = betterAuth({
  secret,
  baseURL: process.env.BETTER_AUTH_URL,
  // Only our own site may send auth requests with cookies (CSRF / open-redirect guard).
  trustedOrigins: appUrl ? [appUrl] : [],
  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
  }),
  rateLimit: {
    // In-memory counters reset per serverless instance; keep them in Postgres instead.
    storage: "database",
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    // Sign-up creates a session straight away.
    autoSignIn: true,
    // No email provider yet; revisit together with password reset.
    requireEmailVerification: false,
  },
  session: {
    // Persistent sessions: 30 days, refreshed (sliding) at most once a day.
    // No cookieCache: every check reads the DB, so sign-out and role changes apply at once.
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
  },
  user: {
    additionalFields: {
      // "customer" | "admin". input: false, so sign-up and update-user can't set it;
      // promote with `npm run auth:set-role`.
      role: {
        type: "string",
        required: true,
        defaultValue: "customer",
        input: false,
      },
    },
  },
  account: {
    // Encrypt OAuth access/refresh tokens at rest once social sign-in is added.
    encryptOAuthTokens: true,
  },
  // nextCookies must be the last plugin so cookies set in server actions are applied.
  plugins: [nextCookies()],
});

export type Session = typeof auth.$Infer.Session;
export type Role = "customer" | "admin";
