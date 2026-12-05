# supabase/

Plain-SQL migrations for the Personal Vault database (ADR-0002). The same files run on:

- **PGlite** (in-process Postgres/WASM) for local dev (`.data/pglite`, git-ignored) and Jest (in-memory);
- **Supabase Postgres** (or any Postgres ≥ 15) in production.

No Docker / `supabase start` is required.

## Roles and credentials

| Role | Login | Used by | Privileges |
|---|---|---|---|
| owner (e.g. Supabase `postgres`) | yes | `npm run db:migrate` via `DATABASE_MIGRATION_URL` only | owns schema `public` and all tables; runs DDL |
| `vault_runtime` | enabled by ops (created `NOLOGIN` by 0001) | the app via `DATABASE_URL` | `NOINHERIT` member of `vault_app`; owns nothing; **no table privileges**; no TEMP; no BYPASSRLS |
| `vault_app` | no | entered per transaction with `SET LOCAL ROLE vault_app` (`withUser` / `withAnonymous`) | the only grantee of user-data tables; RLS always applies |

Because `vault_runtime` itself can read nothing, a `RESET ROLE` (or `SET ROLE vault_runtime`)
issued inside `withUser` fails closed. On startup the pg adapter checks `current_user` and refuses
to run if it is a superuser, has BYPASSRLS, owns schema objects, or is not a member of `vault_app`
(`PV_ALLOW_PRIVILEGED_RUNTIME=1` waives the privilege checks for local development only and is
refused with `NODE_ENV=production`).

**PGlite always connects as the superuser `postgres`**, so in dev/tests code inside `withUser`
could escape RLS with `RESET ROLE`. This is accepted for local synthetic data only;
`tests/data/roles.test.ts` proves the production behaviour by switching a PGlite instance to
`SET SESSION AUTHORIZATION vault_runtime`.

## Migration workflow

1. Add a new file `supabase/migrations/NNNN_snake_case.sql` (next number, 4 digits, lowercase
   `.sql`; nothing else may live in the folder). Never edit or delete a file that has been
   applied anywhere: the runner stores a sha256 checksum per file (CRLF/LF and BOM normalised) in
   `public.schema_migrations` and refuses to run on mismatch. A pending file that sorts before the
   latest applied one (late branch merge) is an error: renumber it.
2. Apply locally: `npm run db:migrate` (driver from `PV_DB_DRIVER`, default `pglite` →
   `.data/pglite`). Reset the local DB: `npm run db:reset` (never with `NODE_ENV=production`;
   PGlite, or `pg` with `PV_ALLOW_DB_RESET=1`).
3. The app auto-migrates **PGlite only** (`getDb()`), and every Jest test DB is created migrated
   (`createTestDb()`). For `pg`, migrations never run on the request path: run
   `npm run db:migrate` as a deploy step before the new version takes traffic.
4. Each file runs in **one transaction** (all-or-nothing) under a `pg_advisory_xact_lock` (also
   taken before the bookkeeping DDL), so concurrent migrators on shared Postgres are serialised.

| Variable | Values |
|---|---|
| `PV_DB_DRIVER` | `pglite` (default outside production) · `pglite-memory` · `pg` (required in production unless `PV_ALLOW_PGLITE_IN_PROD=1`, E2E only) |
| `PV_PGLITE_DIR` | PGlite data dir (default `.data/pglite`) |
| `DATABASE_URL` | runtime URL (`vault_runtime`) for `pg`. `ssl*` query params are stripped; TLS is set by `PV_DB_SSL`. |
| `DATABASE_MIGRATION_URL` | owner URL, read only by `npm run db:migrate` (required for `pg` there) |
| `PV_DB_SSL` | `verify-full` (default, the only value accepted in production) · `no-verify` (dev only) · `disable` (dev only) |
| `PV_DB_SSL_CA` | optional PEM CA bundle for `verify-full` (e.g. the Supabase CA) |
| `PV_DB_STATEMENT_TIMEOUT_MS` | 1..600000, default 10000 (0 is rejected: Postgres treats it as "no timeout") |
| `PV_ALLOW_PRIVILEGED_RUNTIME` | `0`/`1`; `1` = skip the runtime-role privilege check (dev only; refused in production) |

## RLS convention (mandatory for every table holding user data)

The full template is the comment block in `migrations/0001_foundation.sql`. In short:

- `owner_id uuid not null`; `ENABLE` **and** `FORCE ROW LEVEL SECURITY`;
- one owner policy per command (select/insert/update/delete) on `owner_id = public.app_current_user_id()`,
  `TO vault_app` only; update has both `USING` and `WITH CHECK`;
- `revoke all … from public`; grants only to `vault_app` (never `vault_runtime`, `anon`,
  `authenticated`); `updated_at` maintained by `public.app_touch_updated_at()`;
- schema-qualified names in application SQL (`public.<table>`);
- a two-user test (A inserts; B sees 0 rows, cannot update/delete/insert-as-A; anonymous sees
  nothing) — see `tests/data/rls.test.ts`.

How it is enforced at runtime: user-scoped code calls `db.withUser(userId, tx => …)`, which runs
a transaction with `SET LOCAL ROLE vault_app`, `SET LOCAL search_path = pg_catalog, public, pg_temp`
and `set_config('app.user_id', userId, true)`. All are transaction-local, and the pg adapter also
resets session state (`SESSION_HYGIENE_SQL`) before a client returns to the pool.
`app_current_user_id()` returns NULL for anonymous calls, so owner policies match nothing.

Bookkeeping tables: `schema_migrations` and `app_meta` have RLS enabled and forced, with an
all-access policy only for their owner (the migration role); `app_meta` adds a SELECT-only policy
for `vault_app`. Both are revoked from `PUBLIC`, `anon` and `authenticated`. Migration 0001 also
revokes `TEMPORARY` on the database from `PUBLIC`, `vault_app` and `vault_runtime`, and removes the
Supabase default privileges that grant new `public` objects to `anon`/`authenticated` (for objects
created by the migration role).

### Limits of this model (read before relying on it)

- `db.privileged.*` runs as the connection role and bypasses RLS wherever that role can. In
  production that role is `vault_runtime`, which can read nothing, so privileged auth bootstrap
  will need its own reviewed `SECURITY DEFINER` functions or grants (later phases).
- Any SQL injection inside `withUser` could still call `set_config('app.user_id', …)` and act as
  another user. All SQL is parameterised and authored in this repo; vault confidentiality rests
  on client-side encryption, not RLS alone.

## Using a real Supabase project later

1. Create the project. Use the **direct** or **session-pooler** connection string (the session
   reset after each transaction assumes session semantics, not transaction pooling).
2. Apply migrations with the owner credentials:
   `PV_DB_DRIVER=pg DATABASE_MIGRATION_URL=<owner url> PV_DB_SSL_CA=<ca> npm run db:migrate`.
   (Alternatively `npx supabase db push`, which uses its own history table; pick **one** tool per
   environment to avoid double-application.)
3. Enable the runtime login once, out of band (never in a migration, never committed):
   `ALTER ROLE vault_runtime LOGIN PASSWORD '<generated secret>';`
4. Verify, as the owner:
   `select has_database_privilege('vault_runtime', current_database(), 'TEMP');` → `false`
   (if `true`, the owner could not revoke it: ask Supabase support or revoke as `supabase_admin`),
   and `select has_table_privilege('anon', 'public.schema_migrations', 'SELECT');` → `false`.
5. Run the app with `PV_DB_DRIVER=pg`, `DATABASE_URL=postgres://vault_runtime:…@…`,
   `PV_DB_SSL=verify-full` + `PV_DB_SSL_CA`. The app refuses to start if `DATABASE_URL` points at
   the owner or a superuser.
6. Disable the Data API (PostgREST) for schema `public` in the project settings: the browser
   never talks to PostgREST; all access is server-side. Default privileges set by
   `supabase_admin` (not the migration role) cannot be removed by 0001; the explicit revokes and
   forced RLS still apply.

Never commit connection strings or keys. `config.toml` contains no secrets.
