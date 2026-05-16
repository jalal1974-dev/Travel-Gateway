# Al Jude Travel (الجود للسياحة والسفر)

A full-stack travel agency website for a Jordanian travel agency, with a public-facing site showing holiday packages and an admin dashboard for managing prices.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, proxied at /api)
- `pnpm --filter @workspace/travel-website run dev` — run the frontend (port 18953, proxied at /)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Required env: `SESSION_SECRET` — session signing secret
- Optional env: `ADMIN_USERNAME` (default: admin), `ADMIN_PASSWORD` (default: aljude2024)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Tailwind CSS + shadcn/ui + wouter + TanStack Query
- API: Express 5 + express-session (admin auth)
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (zod/v4), drizzle-zod
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — Single source of truth for all API contracts
- `lib/db/src/schema/` — Database table definitions (destinations, hotels, pricing-settings, charter-flights)
- `artifacts/api-server/src/routes/` — Express route handlers
- `artifacts/travel-website/src/pages/` — React pages
- `artifacts/travel-website/src/components/layout/` — PublicLayout and AdminLayout

## Architecture decisions

- All prices are stored as Drizzle `numeric` columns (strings in DB, converted to Number in route handlers)
- Public package prices are computed on-the-fly server-side: hotel_cost + ticket + transport + profit_fixed, then ×(1 + profitPct/100)
- Hotels+Transport page omits ticket price from computation
- Admin auth uses express-session with SESSION_SECRET; credentials stored in env vars (ADMIN_USERNAME, ADMIN_PASSWORD)
- Session cookie is HTTP-only; secure=true in production

## Product

**Public website:**
- `/` — Destination overview with starting prices (computed from cheapest hotel + settings)
- `/packages` — Full packages (hotel + ticket + transport + profit), filterable by destination and nights
- `/hotels-transport` — Hotel + transport only (no ticket), same filters
- `/charter-flights` — Charter flight schedules, grouped by destination

**Admin dashboard (requires login at /admin/login):**
- `/admin` — Overview with destination/hotel/charter counts
- `/admin/destinations` — CRUD for destinations
- `/admin/hotels` — CRUD for hotels (prices per night per room type in USD/EUR)
- `/admin/pricing` — Per-destination pricing settings (exchange rates, ticket, transport, profit)
- `/admin/charter-flights` — CRUD for charter flights

## User preferences

- Prices always displayed in JOD with 3 decimal places (e.g. 125.000 JOD)
- No emojis in UI text (flag emojis in data fields are fine)

## Gotchas

- Drizzle `numeric` columns must receive strings when inserting/updating — use `String(value)` before passing to `.values()` or `.set()`
- After every OpenAPI spec change, re-run codegen: `pnpm --filter @workspace/api-spec run codegen`
- The `@workspace/db` lib is composite; run `pnpm run typecheck:libs` to rebuild after schema changes
- Admin session cookie won't persist across API restarts in dev (sessions are in-memory)

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
