# Maison Noir

Next.js (App Router) + TypeScript + Tailwind CSS, with Better Auth, Drizzle ORM and Neon Postgres.

## Setup

```bash
npm install
cp .env.example .env   # fill in DATABASE_URL and BETTER_AUTH_SECRET
npm run dev
```

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` / `build` / `start` | Next.js |
| `npm run lint` / `typecheck` | ESLint / TypeScript |
| `npm run auth:generate` | Generate Better Auth tables into `src/db/schema/auth.ts` |
| `npm run db:generate` / `db:migrate` | Create / apply SQL migrations (`./drizzle`) |
| `npm run db:push` | Push schema directly (prototyping) |
| `npm run db:studio` | Drizzle Studio |

## Layout

- `src/db/index.ts` – Drizzle client over the Neon HTTP driver
- `src/db/schema/` – table definitions (re-export from `index.ts`)
- `src/lib/auth.ts` – Better Auth server instance (Drizzle adapter)
- `src/lib/auth-client.ts` – Better Auth React client
- `src/app/api/auth/[...all]/route.ts` – Better Auth route handler
- `drizzle.config.ts` – drizzle-kit config
