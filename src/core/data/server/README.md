# core/data/server

Server-only data access (ADR-0002). One `Db` contract (`types.ts`), two drivers.

## Public API

- `getDb(): Promise<Db>` / `closeDb()` (`index.ts`): lazy, process-wide singleton kept on
  `globalThis` (survives Next dev hot reload). Env is validated by `parseServerConfig`
  (`@/core/config/schema`) inside `factory.ts`; see `supabase/README.md` for all variables.
  - PGlite (`pglite`, `pglite-memory`, dev/test): migrated automatically on first use.
  - `pg` (production): **never migrates**. Connects with `DATABASE_URL` as the least-privileged
    `vault_runtime` role and refuses to start (`UnsafeRuntimeRoleError`) if the **login role**
    (`session_user`) differs from `current_user` (startup `options=-c role=…` / `ALTER ROLE … SET
    role`), is a superuser, has BYPASSRLS or CREATEROLE, owns schema objects, is not a member of
    `vault_app`, or is a member (direct or transitive, via `pg_auth_members`) of any role other than
    `vault_app`, or any role in that closure is privileged (`PV_ALLOW_PRIVILEGED_RUNTIME=1` waives
    the privilege and membership checks in development only; the role-switch check is never waived).
  - Only `src/core/data/server/**` and `src/core/auth/server/**` may touch `.privileged` (ESLint).
- `Db.withUser(userId, tx => …)`: RLS-scoped transaction as `vault_app` with `app.user_id`. **Use
  this for all user data.** `userId` must be a UUID (else `InvalidUserIdError`, value not echoed).
- `Db.withAnonymous(tx => …)`: RLS-scoped, no user.
- `Db.privileged.query` / `Db.privileged.transaction`: run as the connection role and **bypass
  RLS** where it can (superuser on PGlite). Migrations/auth bootstrap only, every use needs
  security review. There is deliberately no top-level `db.query`.
- `QueryResult.rowCount`: row-returning statements → number of rows; INSERT/UPDATE/DELETE →
  affected rows; anything else → 0 (same on both drivers).
- `createTestDb()` (`testing.ts`): migrated in-memory PGlite for Jest.
- `migrate()`, `resetSchema()` (`migrate.ts`): SQL migration runner, also used by
  `scripts/db-migrate.mjs` (`npm run db:migrate`, the only way to migrate `pg`, with
  `DATABASE_MIGRATION_URL`).

## Files

| File | Notes |
|---|---|
| `pglite.ts` | PGlite adapter; FIFO mutex serialises all calls on the single connection |
| `pg.ts` | node-postgres adapter; verified TLS (only `verify-full` in production), statement timeout, extended protocol, session reset before a client returns to the pool, `verifyRuntimeRole` |
| `session.ts` | UUID validation, `SET LOCAL ROLE` + `search_path` + `set_config`, mutex, re-entrancy guard |
| `factory.ts` | env → plan (`resolveDbPlan`, pure) → Db (`createDbFromEnv`, purpose `runtime` or `migration`) |
| `migrate.ts` | no `server-only`, no `@/` alias, type-only relative imports |

All files except `migrate.ts` import `server-only`. Jest maps it to a stub;
`scripts/db-migrate.mjs` resolves it with the `react-server` condition (its no-op build) and maps
`@/` to `src/` in its Node type-stripping resolve hook.

## Security notes

- Calling the Db from inside its own transaction callback throws `DbReentrancyError` (would
  deadlock PGlite or silently escape the RLS scope on `pg`). Use the `tx` argument. Calls issued
  after the callback's transaction finished (e.g. fire-and-forget continuations) are allowed.
- A `tx` used after its transaction ended throws `ExecutorClosedError`.
- `tx` exposes only single-statement parameterised `query`; never build SQL from user input.
  Schema-qualify table names (`public.notes`).
- `pg`: after every transaction the client runs `SESSION_HYGIENE_SQL` (DISCARD ALL minus
  DEALLOCATE) and is destroyed if that fails, so session-level `SET`, temp tables, advisory
  locks or LISTEN never reach the next request. TEMP is also revoked in migration 0001.
- Errors from this layer must not be forwarded to clients (see `app/api/health/route.ts`).
- Residual risks: PGlite runs as superuser, so code inside `withUser` can `RESET ROLE` there (dev
  only, synthetic data). In production any SQL injection inside `withUser` could still call
  `set_config('app.user_id', …)` and impersonate another user: vault confidentiality rests on
  client-side encryption, not RLS alone. The `pg` driver is tested at the pg boundary with a fake
  pool and through the same SQL on PGlite (`tests/data/roles.test.ts` simulates `vault_runtime`);
  no real Postgres/Supabase run yet.
