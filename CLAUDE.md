# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Stack

Next.js 16 (App Router, `src/` dir, `@/*` → `src/*`), React 19, TypeScript, Tailwind CSS 4, Better Auth, Drizzle ORM, Neon Postgres. npm is the package manager. The project is an eCommerce app ("Maison Noir").

Next.js 16 differs from older versions (see AGENTS.md): check `node_modules/next/dist/docs/` before using Next APIs. Example: layouts use the generated global `LayoutProps<"/">` type, which only exists after `next typegen`/`next dev`/`next build`.

## Commands

- `npm run dev` / `npm run build` / `npm start`
- `npm run lint` — ESLint (flat config, `eslint-config-next`)
- `npm run typecheck` — runs `next typegen` then `tsc --noEmit` (plain `tsc` fails without generated route types)
- `npm run auth:generate` — Better Auth CLI writes its tables to `src/db/schema/auth.ts`
- `npm run db:generate` / `db:migrate` — drizzle-kit SQL migrations into `./drizzle`
- `npm run db:push` / `db:studio`
- `npm run db:seed` — replaces the catalog with `src/db/seed/data.ts`

No test framework is configured.

## Environment

Copy `.env.example` to `.env`. `DATABASE_URL` (Neon pooled URL) is required: `src/db/index.ts` and `drizzle.config.ts` throw at import time if it is missing, so `next build` also needs it set. Also `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL`. `.gitignore` ignores `.env*` except `.env.example`.

## Design system

All tokens and primitives live in `src/app/globals.css` (Tailwind v4, CSS-first; there is no `tailwind.config`). The default Tailwind color palette is removed (`--color-*: initial`), so use only the semantic colors (`ink`, `muted`, `subtle`, `paper`, `canvas`, `sand`, `line`, `line-strong`, `accent`, `danger`, `success`). Prefer the semantic text sizes (`text-display`, `text-heading-1/2`, `text-title`, `text-body`, `text-body-sm`, `text-caption`, `eyebrow`) and the primitives (`container-page`, `container-content`, `section`, `grid-products`, `rail`, `media-product`, `media-hero`, `btn` + `btn-primary|secondary|inverse|ghost` + `btn-sm|lg|block`, `btn-icon`, `link`, `link-reveal`, `link-muted`, `hairline`, `divider`) over ad-hoc values. Responsive spacing comes from CSS variables exposed as `gutter`, `section`, `header`, `grid` (e.g. `px-gutter`, `h-header`). Square corners everywhere except pill buttons. Light theme only.

## Architecture

- **DB**: `src/db/index.ts` exports a single `db` built with `drizzle-orm/neon-http` over `@neondatabase/serverless` (HTTP driver — no interactive transactions). It loads the full schema from `src/db/schema/index.ts`.
- **Schema**: all tables live in `src/db/schema/` and must be re-exported from `src/db/schema/index.ts`; both the Drizzle client and `drizzle.config.ts` (`schema: "./src/db/schema"`) depend on that. Better Auth tables (`user`, `session`, `account`, `verification`) live in the generated `src/db/schema/auth.ts`: don't hand-edit it; after changing auth plugins re-run `npm run auth:generate`, then `db:generate` + `db:migrate`. Auth tables use Better Auth's own `text` ids, not uuids.
- **Auth**: `src/lib/auth.ts` is the server `auth` instance (Drizzle adapter, `provider: "pg"`, passed the same schema object). `nextCookies()` must stay the last plugin. Email/password is the only sign-in method; sessions last 30 days with no cookie cache. `user.role` (`customer` | `admin`, DB check constraint) is an `additionalFields` entry with `input: false`; promote with `npm run auth:set-role -- <email> admin`. `src/lib/session.ts` is the auth data access layer (`getCurrentUser`, `requireUser`, `requireAdmin`, `safeNext`): every protected page, server action and route handler calls the gate itself, inside `<Suspense>`. `src/proxy.ts` only does an optimistic cookie-presence redirect for `/account`, `/admin` and `/checkout`. Auth forms post through `authClient` (HTTP), because Better Auth's rate limiter doesn't run on direct `auth.api` calls; it is also off in `next dev` (on only when `NODE_ENV=production`). Server actions are public POST endpoints: admin actions (`src/app/admin/actions.ts`) call `requireAdmin()` first. Under Cache Components a gate inside `<Suspense>` streams its redirect/404 after a 200 shell, so the HTTP status is 200 but no protected content is sent. `src/lib/auth-client.ts` is the React client (`better-auth/react`). All auth HTTP traffic goes through the catch-all `src/app/api/auth/[...all]/route.ts` via `toNextJsHandler`. Rate limiting is stored in Postgres (`rate_limit` table), `trustedOrigins` is `NEXT_PUBLIC_APP_URL`, and production refuses to start auth with a `BETTER_AUTH_SECRET` under 32 chars. The auth CLI is the pinned `auth` devDependency (not the deprecated `@better-auth/cli`).
- **Security headers**: a static CSP plus frame/HSTS/referrer headers are set for every route in `next.config.ts`. No nonces (they would force dynamic rendering). Adding a third-party script, font, or API host means adding it to the CSP there.
- **Cart**: a guest cart in the `mn_cart` cookie (`[{ p: productId, s: size|null, q }]`, no prices or stock). `src/lib/cart.ts` (server-only) parses/normalizes it and reads price and stock **uncached** (a deliberate exception to the `use cache` rule: they must be live). It is only used by `/cart` (inside `<Suspense>`) and the actions in `src/app/cart/actions.ts`, which validate every argument and refuse quantities above stock (capped at 10 per line, 20 lines). The cookie is not httpOnly on purpose: the header count (`useCartCount` in `src/components/cart-count.ts`) is read in the browser, because `ensureStatic = "navigation"` on `/products/[slug]` forbids server `cookies()` anywhere in that route, root layout included.
- **Product lookups**: `getProduct` only queries slugs present in the cached `getProductSlugs()` list, so made-up `/products/*` URLs 404 without creating per-slug cache entries. `dynamicParams` can't be used with Cache Components.
- **Checkout (Razorpay Standard Checkout, USD)**: `/checkout` requires sign-in. `startCheckout` (`src/app/checkout/actions.ts`) recomputes the bag with `getCart()` (live DB price + stock) and refuses if anything changed or the total differs from what the page showed (the browser total is only a change detector, never charged). Then it inserts a `pending` order + `order_items` snapshot in one `db.batch` and creates the Razorpay order with `receipt = orders.id`. A matching pending order from the last 24h is reused. Pending orders hold no stock and are never auto-cancelled (late payments still arrive). An order becomes `paid` only via `markOrderPaid` (`src/lib/orders.ts`): one SQL statement that flips pending→paid and decrements stock, idempotent (a no-op unless the order is still pending), and that sets `stock_conflict` instead of overselling. Callers: `confirmPayment` (HMAC over the *stored* Razorpay order id, then the payment fetched from Razorpay's API must be `captured` with matching amount/currency) and the webhook `src/app/api/webhooks/razorpay/route.ts` (raw-body HMAC; dedup on `x-razorpay-event-id` in `webhook_events`, recorded after processing; only `order.paid` (captured payment, amount/currency checked against our order) and `payment.failed` (records `last_payment_error` on pending orders)). Reaching `/account/orders/[id]` never changes status. `src/lib/razorpay.ts` calls the REST API with `fetch` (no SDK). Env: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`.

## Database conventions

- **Migrations**: change schema in `src/db/schema/`, then `db:generate` and `db:migrate`. Review the generated SQL and commit `./drizzle`. Don't use `db:push` for real schema changes.
- **Table style**: snake_case columns, `uuid` primary keys (`defaultRandom()`), `created_at`/`updated_at` as `timestamptz` (`updated_at` via `$onUpdate`). Invariants go in the DB as `check`/`unique` constraints (e.g. prices and quantities ≥ 0).
- **Money** is integer cents (`price_cents`); convert to currency units only when mapping rows to app types.
- **Stock** lives in `product_stock`: one row per size, or exactly one row with `size = null` for one-size products (unique `(product_id, size)` with `NULLS NOT DISTINCT`). It is inventory only. There are no product variants: don't add per-size price, SKU or images without a deliberate schema decision.
- **Atomic writes**: the `neon-http` driver has no interactive transactions. Use `db.batch([...])` for multi-statement writes (the seed does this).
- **Client/server split**: `src/lib/catalog.ts` holds client-safe types and pure helpers and must never import `db`. All catalog reads go through `src/lib/products.ts` (`import "server-only"`). It returns plain `Product`/`Collection` objects, not raw rows.
- **Caching**: every DB read function starts with `"use cache"` + `cacheLife("hours")` + `cacheTag("products")`. Any code that writes catalog or stock data must call `revalidateTag("products")`. Reads on `ensureStatic = "navigation"` routes (e.g. `/products/[slug]`) must stay cached with expiry ≥ 5 min, or the build fails.
- **Build needs a migrated, seeded DB**: `generateStaticParams` on `/products/[slug]` reads slugs at build time and must return at least one. Run `db:migrate` + `db:seed` before `next build`.
