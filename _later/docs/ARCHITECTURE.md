# Architecture — Unified Next.js (Phase 01)

Decision records: `docs/decisions/ADR-0001-stack-reconciliation.md` (stack) and `docs/decisions/ADR-0002-structure-data-backend.md` (layout, data backend, rendering, agent model). This document reflects the Phase 01 scaffold; items not yet built are marked "(Phase NN)". Phase 21 publishes the final version.

## Principles

1. **One project, one codebase, one deployable.** Next.js (App Router) + TypeScript. One `package.json`, one lockfile. No monorepo/workspaces, no separate backend service.
2. **Frontend and backend together.** UI = React Server/Client Components. Backend = **Route Handlers** (`app/api/**/route.ts`) and **Server Actions**. Both import shared types and zod schemas.
3. **Zero-knowledge by design.** Colocating the backend does not change the security model: the server never receives the master password, vault keys or plaintext vault content. Cryptography runs in the browser (Web Crypto + Argon2id WASM, in Web Workers). Route Handlers handle authentication-adjacent work, ciphertext persistence, authorization, rate limiting and share-link enforcement.
4. **Single toolchain.** Bundling, dev server, workers and WASM are handled by Next.js. **No Vite/Vitest.** Tests: Jest (`next/jest`) + React Testing Library; Playwright for E2E.
5. **Modular and feature-oriented.** Features are folders with public APIs registered through a module registry; adding a module requires no core rewrite.

## Runtime boundaries

| Zone | Where it runs | May touch | Must never touch |
|---|---|---|---|
| Client crypto & vault logic | Browser (main thread + Web Workers) | master password (in memory only), keys, plaintext | server logging, URLs, plaintext storage |
| Client UI | Browser | decrypted view-models in memory | secrets in localStorage/sessionStorage |
| Route Handlers / Server Actions | Next.js server (Node runtime unless verified for Edge) | ciphertext, ids, owner, timestamps, auth session, rate-limit state | plaintext vault data, master password, vault keys |
| Postgres (PGlite in dev/tests; Postgres via `pg` in production, e.g. Supabase-hosted) | In-process (dev/tests) or managed service | ciphertext + minimal metadata, RLS-enforced | plaintext secrets |
| Service worker | Browser | static assets, app shell | plaintext sensitive API responses |

`server-only` imports guard every server data/auth module at build time; browser-only crypto (Web Worker entry) is kept in separate files. ESLint boundary rules (`eslint.config.mjs`) block feature-to-feature deep imports, `core` → `features` imports, client components importing `@/core/data/server`, and relative imports that cross module areas.

## Layout (ADR-0002)

```
src/
  app/                        Next.js App Router (layout.tsx, page.tsx, globals.css today)
    (auth)/  (shell)/         signup/login/unlock; authenticated shell            (Phase 02-03)
    s/[token]/                public share viewer                                 (Phase 17)
    api/                      Route Handlers; api/health exists in Phase 01
  proxy.ts                    Next 16 request interceptor: CSP nonce + security headers
  core/                       framework-agnostic infrastructure (no UI)
    logging/ errors/ validation/ config/    redacting logger, typed errors, zod helpers, env
    module-registry/ search/ reminders/     contracts + registry
    state/ui-state.ts                       canonical UI states
    security/headers.ts                     CSP/header builders used by proxy.ts
    data/server/                            server-only Db (PGlite + pg adapters, migrate.ts, getDb; all files but migrate.ts import server-only)
    crypto/ auth/ storage/ sync/ ...        later phases (03+)
  design-system/              tokens, themes, primitives                          (Phase 02)
  shared/ui/                  composite UI (shell, relations, sync)               (Phase 02+)
  features/                   one folder per module with index.ts + README; features/sample in Phase 01
  pwa/                        service worker helpers, install UX                  (Phase 04+)
supabase/migrations/          plain SQL, NNNN_name.sql (0001_foundation.sql)
tests/                        Jest tests + tests/setup/{env,dom}.ts
e2e/                          Playwright specs (Chromium); playwright.config.ts at the root
scripts/                      db-migrate, seed-synthetic, check-forbidden, validate-kit.sh
docs/                         kit, architecture, ADRs, reviews
```

`@/*` maps to `src/*` (`tsconfig.json`; Jest via `moduleNameMapper`). ESLint import rules forbid cross-feature deep imports: a feature may use another feature only through core services or its public `index.ts`.

## Diagrams

### 1. Layers and allowed dependencies

```mermaid
flowchart TD
  app["app/ (routes, layouts, Route Handlers)"] --> features["features/* (modules)"]
  app --> shared["shared/ui (composite UI)"]
  features --> shared
  features --> ds["design-system (tokens, primitives)"]
  shared --> ds
  features --> core["core/* services (logging, errors, validation, registry, search, reminders, state)"]
  shared --> core
  app --> server["core/data/server (server-only)"]
  server --> pg[("Postgres: PGlite dev/tests, pg in production")]
  features -. "no deep imports of other features" .-> features
```

Arrows point at what may be imported. `core` never imports `app`, `features` or UI. `core/data/server` is imported only from Route Handlers, Server Actions and server components (`server-only`).

### 2. Encrypted record write

```mermaid
sequenceDiagram
  participant UI as Client UI
  participant W as Crypto worker (Phase 03-04)
  participant RH as Route Handler /api/records (Phase 04)
  participant DB as Db.withUser
  participant PG as Postgres (RLS)
  UI->>W: plaintext view-model
  W-->>UI: AES-GCM envelope (AAD = id/type/version)
  UI->>RH: POST ciphertext + minimal metadata
  RH->>RH: zod validate, authenticate session
  RH->>DB: withUser(userId, fn)
  DB->>PG: BEGIN, SET LOCAL ROLE vault_app, set_config app.user_id
  RH->>PG: INSERT (policy owner_id = app_current_user_id())
  PG-->>RH: row or RLS rejection
  DB->>PG: COMMIT
  RH-->>UI: typed JSON; client updates encrypted local store
```

The server never sees plaintext or keys. Cross-user reads return zero rows and cross-user writes are rejected by RLS.

### 3. Module registration

```mermaid
flowchart LR
  idx["features/NAME/index.ts"] -->|"registerModule(def)"| reg["core/module-registry"]
  reg --> nav["Shell navigation (routes)"]
  reg --> pal["Command palette (quickActions)"]
  reg --> srch["Global search (searchProvider)"]
  reg --> rem["Reminders (reminderSources)"]
  reg --> dash["Dashboard (dashboardWidgets, opt-in)"]
  reg --> rel["Relations service (relationTypes)"]
```

`ModuleDefinition` fields: `id`, `name`, `recordTypes`, `routes`, `searchProvider`, `quickActions`, `reminderSources`, `relationTypes`, `dashboardWidgets`. The registry exposes aggregate getters and `subscribe`, so adding a module never edits core. The consumers (shell, palette, search, reminders, dashboard) are built in later phases (Phase 02 onward).

## Backend inside Next.js

- **Route Handlers** are thin: parse/validate (zod) → authorise (session + RLS) → call a server-only service → return typed JSON. Each sets `export const runtime = 'nodejs'` unless verified otherwise and `dynamic = 'force-dynamic'` where responses must not be cached.
- **Server Actions** may be used for form-style mutations (e.g. settings); same validation/authorisation/CSRF rules apply.
- **Proxy** (`src/proxy.ts`, exporting `proxy`): Next 16 renamed `middleware.ts` to `proxy.ts`; do not create `middleware.ts`. It sets a per-request CSP nonce and the security headers (builders in `core/security/headers.ts`). Session refresh and coarse rate-limit hooks are added in Phase 03. Heavy logic stays in handlers.
- **Rendering**: a per-request nonce requires dynamic rendering, so HTML is not statically cached. `cacheComponents` and `partialPrefetching` are off in `next.config.ts` (ADR-0002). `serverExternalPackages` = `@electric-sql/pglite`, `pg`. Browser source maps are not shipped and `X-Powered-By` is removed.
- **Database integration**: `core/data/server` exposes one `Db` interface (`withUser`, `withAnonymous`, `privileged`, `close`), obtained through `getDb()`. **RLS is the enforcement layer.** Every user-data table has `ENABLE` + `FORCE ROW LEVEL SECURITY`, an owner policy on `owner_id = app_current_user_id()`, and grants only to the non-login role `vault_app`; the bookkeeping tables `schema_migrations` and `app_meta` also have forced RLS (`app_meta`: SELECT-only for `vault_app`). User-scoped work runs in `db.withUser(userId, fn)`, a transaction with `SET LOCAL ROLE vault_app`, `SET LOCAL search_path = pg_catalog, public, pg_temp` and `set_config('app.user_id', userId, true)`. `db.privileged.query` / `db.privileged.transaction` run as the connection role and **bypass RLS** where that role can (migrations and reviewed auth bootstrap only; grep `.privileged.` to audit).
- **Roles**: production runs with two credentials. `DATABASE_URL` logs in as `vault_runtime` (NOINHERIT member of `vault_app`, owns nothing, no table privileges, no TEMP), so a `RESET ROLE` inside `withUser` drops to a role that can read nothing; the pg adapter refuses to start if that role is a superuser, has BYPASSRLS, owns schema objects or is not a member of `vault_app`. `DATABASE_MIGRATION_URL` (owner role) is used only by `npm run db:migrate`. PGlite (dev/tests) always runs as a superuser, so the RESET ROLE escape is possible there (accepted: local synthetic data only).
- **Migrations**: plain SQL in `supabase/migrations/NNNN_name.sql`, applied in order by `migrate.ts` and tracked in `schema_migrations` (append-only: edited, deleted, out-of-order or misnamed files are errors). `getDb()` auto-migrates PGlite only; for `pg` migrations never run on the request path.
- **Drivers and environment** (driver, production policy and URLs validated by `parseServerConfig` in `core/config`, called by `core/data/server/factory.ts` when the Db is created):

  | Variable | Meaning |
  |---|---|
  | `PV_DB_DRIVER` | Selects the adapter: PGlite (on disk or in memory; `tests/setup/env.ts` sets `pglite-memory`) or `pg` (required in production unless `PV_ALLOW_PGLITE_IN_PROD=1`, used by the E2E server only) |
  | `DATABASE_URL` | Runtime Postgres connection string (`vault_runtime`, least privilege), used by the `pg` driver |
  | `DATABASE_MIGRATION_URL` | Owner connection string, used only by `npm run db:migrate` |
  | `PV_DB_SSL` / `PV_DB_SSL_CA` | TLS policy; only `verify-full` is accepted in production |
  | `PV_ALLOW_PRIVILEGED_RUNTIME` | `1` skips the runtime-role privilege check (local dev only; refused in production) |
  | `PV_PGLITE_DIR` | PGlite data directory for dev (`.data/pglite`, git-ignored) |
  | `PV_LOG_LEVEL` | `debug`, `info`, `warn` or `error` |
  | `PV_APP_ORIGIN` | Public origin of the app (CSP, origin checks) |

  PGlite is single-connection, so dev serialises DB access; production pools through `pg`. Supabase-hosted specifics (pooler, Storage) stay unverified until a project exists.
- **Rate limiting / abuse prevention** (Phase 03): implemented in-project (database-backed counters, in-memory fallback for dev); no external service unless an ADR approves it.
- **Share links (Phase 17)**: `app/s/[token]` page + `app/api/share/*` handlers; expiry checked server-side on every read.

## Key flows

**Create record (online):** UI form → client builds plaintext view-model → worker encrypts (AES-GCM envelope, AAD binds id/type/version) → `POST /api/records` with ciphertext + minimal metadata → handler validates + authorises → `db.withUser` insert (RLS) → response; local encrypted store updated.

**Create record (offline):** same encryption → durable mutation queue in encrypted IndexedDB → sync engine replays on reconnect with idempotent client ids → conflicts surfaced, never silently dropped.

**Unlock:** master password → Argon2id (worker) → master key → unwrap DEKs fetched via `GET /api/vault/keys` (wrapped material only) → keys held in memory, non-extractable where possible → auto-lock wipes.

## Testing map (see `docs/TESTING_STRATEGY.md`)

Jest runs as two projects (`jest.config.ts`, via `next/jest`): `node` runs `*.test.ts` under `tests/` and `src/`; `jsdom` runs `*.test.tsx`. `e2e/` is excluded from Jest.

| Layer | Tooling |
|---|---|
| Unit/integration (crypto, finance, sync, server services, data layer on in-memory PGlite) | Jest project `node` |
| Route Handlers | Jest calling `GET/POST` exports with `Request`; Playwright request API against a running server |
| Components | Jest project `jsdom` + React Testing Library + jest-axe (setup in `tests/setup/dom.ts`) |
| E2E, responsive, a11y, PWA, WebAuthn (virtual authenticator), offline | Playwright (Chromium) + axe |
| Database/RLS | Jest against in-memory PGlite (same SQL migrations, roles and policies as production) |

## Build and deployment

`next build` produces one artefact (Node server or platform-hosted). Database environment variables are validated by `core/config` (`parseServerConfig`) when the Db is first created; migrations are a separate deploy step (`npm run db:migrate` with `DATABASE_MIGRATION_URL`) that must run before the new version serves traffic. Header and source-map policies are set in `next.config.ts` and `src/proxy.ts`. Deployment guidance is finalised in Phase 21 (`docs/DEPLOYMENT.md`); Postgres is the only external service.

## Constraints that remain from the spec

Web-only (no Android/iOS tooling), installable PWA, offline-first encrypted storage, mobile-first responsive, light/dark themes, minimal UI, no telemetry.
