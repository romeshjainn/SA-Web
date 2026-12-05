# ADR-0002: Folder structure, data backend without Docker, rendering mode, agent model

- Date: 2026-11-26
- Status: Accepted (Lead). Item 2 deviates from "Supabase Auth/Storage" defaults within what spec §2 permits; flagged for owner review.
- Phase: 01
- Requirement IDs: S02, S03, S34, S36

## Context
Phase 00 found an empty repository, no Docker (so no `supabase start`), and no Supabase project credentials. Next.js resolved to 16.4.6 (React 19.3), whose scaffold enables `cacheComponents` and `partialPrefetching`, and renames `middleware.ts` to `proxy.ts`.

## Decision
1. **Folder structure** = `docs/ARCHITECTURE.md` "Proposed layout", adopted as-is under `src/` (`app/`, `core/`, `design-system/`, `shared/ui/`, `features/`, `pwa/`), plus `supabase/migrations/`, `tests/`, `e2e/`, `scripts/`. Path alias `@/*` → `src/*`. `docs/OWNERSHIP.md` lists the real paths.
2. **Data backend.** The server data layer (`src/core/data/server`, `server-only`) targets plain PostgreSQL through one `Db` interface (`types.ts`):
   - **Production:** Supabase Postgres (or any Postgres ≥ 15) via `DATABASE_URL`, using `pg`.
   - **Local dev and tests:** **PGlite** (Postgres compiled to WASM, in-process). Dev persists under `.data/pglite` (git-ignored); Jest uses in-memory instances. This is a real Postgres, not a mock: the same SQL migrations, roles and RLS policies run unchanged (verified in Phase 01: cross-user `SELECT` returns 0 rows and cross-user `INSERT` is rejected by RLS on PGlite).
   - **RLS convention:** every table has `ENABLE` + `FORCE ROW LEVEL SECURITY`, an owner policy on `owner_id = app_current_user_id()`, and grants only to the non-login role `vault_app`. User-scoped queries run via `db.withUser(userId, fn)` = transaction + `SET LOCAL ROLE vault_app` + `set_config('app.user_id', userId, true)`. The privileged path (`db.transaction`) is reserved for migrations and narrowly reviewed auth bootstrap.
   - **Migrations:** plain SQL in `supabase/migrations/NNNN_name.sql`, applied in order by `src/core/data/server/migrate.ts`, tracked in `schema_migrations`. Compatible with `supabase db push` once a project exists.
   - **Auth** (detailed in Phase 03 `AUTH_DESIGN.md`): spec §2 allows "Supabase Auth or an appropriately designed authentication architecture". Because the vault is zero-knowledge and Supabase Auth cannot run locally here, account auth is implemented in-project on the same Postgres (client-derived auth key, server-side slow hash, opaque session tokens stored hashed). Decided in Phase 03 ADR.
   - **Client libraries:** `@supabase/supabase-js` and `@supabase/ssr` are not installed: nothing calls Supabase Auth/Storage/PostgREST, and leaving the PostgREST surface unused reduces exposure. They can be added with an ADR if Supabase Storage is adopted.
   - **Blob storage:** encrypted blobs are stored through a `BlobStore` interface (Phase 04); the local adapter keeps ciphertext in Postgres. A Supabase Storage adapter can be added without touching callers.
3. **Rendering:** `cacheComponents` and `partialPrefetching` are disabled. Every HTML response gets a per-request CSP nonce in `src/proxy.ts`, which requires dynamic rendering; the app is client-crypto-heavy, so static caching of HTML brings little. `serverExternalPackages` = `@electric-sql/pglite`, `pg`.
4. **Agent model:** the working tree is OneDrive-synced, so per-agent worktrees (each needing `node_modules`) are avoided. Parallel agents work in the main tree on **disjoint owned paths**; only the Lead edits `package.json`, lockfile, root configs, migrations ordering and progress files, and only the Lead commits. Worktrees are used only when two streams must touch the same files.
5. **Runtime vs migration roles (Phase 01 review SEC-01):** production `DATABASE_URL` is a non-superuser, non-owner login role (`vault_runtime`, member of `vault_app`); migrations run only via `npm run db:migrate` with `DATABASE_MIGRATION_URL`. PGlite (dev/test only) runs as superuser — documented residual risk.
6. **Node:** `engines.node >= 22.18` (native TypeScript type-stripping used by `scripts/db-migrate.mjs`).
7. **Tests:** Jest via `next/jest` with two projects — `node` (`*.test.ts`) and `jsdom` (`*.test.tsx`). Playwright (Chromium) for E2E.

## Alternatives rejected
- Supabase local stack: needs Docker (not available).
- Mocking the database in tests: forbidden by `docs/TESTING_STRATEGY.md` (fakes only at the data-layer boundary) and would not exercise RLS.
- SQLite: different SQL dialect and no RLS.
- Blocking until a Supabase project is provided: environmental limitation, not a blocker (`docs/PHASE_GATES.md`).

## Consequences
- RLS and SQL are tested for real locally. Supabase-hosted specifics (pooler, Storage, Auth) remain unverified until a project exists → `PROGRESS.md` limitation, revisit in Phase 20/21 (`docs/DEPLOYMENT.md`).
- PGlite is single-connection: the dev server serialises DB access. Fine for dev/tests; production uses `pg` pooling.
