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
  account: {
    // Encrypt OAuth access/refresh tokens at rest once social sign-in is added.
    encryptOAuthTokens: true,
  },
  // nextCookies must be the last plugin so cookies set in server actions are applied.
  plugins: [nextCookies()],
});

export type Session = typeof auth.$Infer.Session;
