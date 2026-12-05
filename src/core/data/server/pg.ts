/**
 * node-postgres adapter for the `Db` contract (production Postgres / Supabase, ADR-0002).
 *
 * Every user-scoped call checks a client out of the pool and runs
 * BEGIN → SET LOCAL ROLE vault_app → SET LOCAL search_path → set_config('app.user_id', $1, true)
 * → fn → COMMIT, then SESSION_HYGIENE_SQL before the client goes back to the pool, so neither
 * tx-local nor session-level state (SET without LOCAL, temp tables, advisory locks, LISTEN)
 * survives into the next checkout. If hygiene fails the client is destroyed.
 * Queries always use the extended protocol (`queryMode: 'extended'`), which rejects
 * multi-statement strings, matching PGlite's behaviour.
 *
 * The runtime pool must log in as a least-privileged role (`vault_runtime`, see
 * supabase/README.md): `verifyRuntimeRole` refuses superusers, BYPASSRLS/CREATEROLE roles, table owners, extra role
 * memberships and startup role switches (it inspects `session_user`).
 *
 * Loadable by Node type-stripping (see session.ts header).
 */
import "server-only";
import pg from "pg";
import type { Db, DbExecutor, QueryResult } from "./types";
import type { MigrationExecutor, MigrationTarget } from "./migrate";
import {
  APP_ROLE,
  assertUserId,
  createReentrancyGuard,
  enterScope,
  scopedExecutor,
} from "./session";
import type { RawExecutor } from "./session";

export type PgDb = Db & MigrationTarget;

/** The subset of pg.PoolClient this adapter uses (the test seam). */
export interface PgClientLike {
  query(config: { text: string; values?: unknown[] } | string): Promise<{
    rows: unknown[];
    rowCount: number | null;
  }>;
  release(destroy?: boolean | Error): void;
}

/** The subset of pg.Pool this adapter uses (the test seam). */
export interface PgPoolLike {
  connect(): Promise<PgClientLike>;
  end(): Promise<void>;
}

/**
 * TLS policy. `verify-full` (default) verifies the server certificate. `no-verify` encrypts but
 * does not authenticate the server (dev only). `no-verify` and `disable` are refused when
 * NODE_ENV=production; use verify-full with PV_DB_SSL_CA for poolers.
 */
export type PgSslMode = "verify-full" | "no-verify" | "disable";

export interface PgOptions {
  connectionString: string;
  ssl?: PgSslMode;
  /** PEM CA bundle for verify-full (e.g. Supabase's CA). */
  sslCa?: string;
  /** Per-statement timeout in ms (1..600000). Default 10000. 0 would disable it, so it is rejected. */
  statementTimeoutMs?: number;
  maxConnections?: number;
  nodeEnv?: string;
}

function toRaw(client: PgClientLike): RawExecutor {
  return {
    async query<T>(sql: string, params?: unknown[]): Promise<QueryResult<T>> {
      // queryMode is supported by pg >= 8.12 but missing from @types/pg.
      const config = { text: sql, values: params, queryMode: "extended" } as {
        text: string;
        values?: unknown[];
      };
      const res = await client.query(config);
      return { rows: res.rows as T[], rowCount: res.rowCount ?? res.rows.length };
    },
  };
}

/**
 * DISCARD ALL minus DEALLOCATE ALL (node-postgres tracks named prepared statements per client,
 * so deallocating behind its back would break them). Runs outside any transaction.
 */
export const SESSION_HYGIENE_SQL =
  "CLOSE ALL; SET SESSION AUTHORIZATION DEFAULT; RESET ROLE; RESET ALL; UNLISTEN *; " +
  "SELECT pg_catalog.pg_advisory_unlock_all(); DISCARD PLANS; DISCARD TEMP; DISCARD SEQUENCES";

export function createPgDbFromPool(pool: PgPoolLike): PgDb {
  const guard = createReentrancyGuard();

  async function inTransaction<T>(
    setup: (raw: RawExecutor) => Promise<void>,
    fn: (raw: RawExecutor, client: PgClientLike) => Promise<T>,
  ): Promise<T> {
    return guard(async () => {
      const client = await pool.connect();
      let broken: Error | undefined;
      try {
        await client.query("BEGIN");
        const raw = toRaw(client);
        await setup(raw);
        const result = await fn(raw, client);
        await client.query("COMMIT");
        return result;
      } catch (err) {
        try {
          await client.query("ROLLBACK");
        } catch (rollbackErr) {
          // Connection state unknown: destroy it rather than return it to the pool.
          broken = rollbackErr instanceof Error ? rollbackErr : new Error("rollback failed");
        }
        throw err;
      } finally {
        if (!broken) {
          try {
            await client.query(SESSION_HYGIENE_SQL);
          } catch (hygieneErr) {
            broken = hygieneErr instanceof Error ? hygieneErr : new Error("session reset failed");
          }
        }
        client.release(broken ?? false);
      }
    });
  }

  function scoped<T>(userId: string, fn: (tx: DbExecutor) => Promise<T>): Promise<T> {
    return inTransaction(
      (raw) => enterScope(raw, userId),
      async (raw) => {
        const { executor, close } = scopedExecutor(raw);
        try {
          return await fn(executor);
        } finally {
          close();
        }
      },
    );
  }

  return {
    driver: "pg",

    privileged: {
      query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<QueryResult<T>> {
        return inTransaction(
          async () => undefined,
          (raw) => raw.query<T>(sql, params),
        );
      },

      transaction<T>(fn: (tx: DbExecutor) => Promise<T>): Promise<T> {
        return inTransaction(
          async () => undefined,
          async (raw) => {
            const { executor, close } = scopedExecutor(raw);
            try {
              return await fn(executor);
            } finally {
              close();
            }
          },
        );
      },
    },

    withUser<T>(userId: string, fn: (tx: DbExecutor) => Promise<T>): Promise<T> {
      let id: string;
      try {
        id = assertUserId(userId);
      } catch (err) {
        return Promise.reject(err);
      }
      return scoped(id, fn);
    },

    withAnonymous<T>(fn: (tx: DbExecutor) => Promise<T>): Promise<T> {
      return scoped("", fn);
    },

    migrationTransaction<T>(fn: (tx: MigrationExecutor) => Promise<T>): Promise<T> {
      return inTransaction(
        async () => undefined,
        (raw, client) =>
          fn({
            query: <R = Record<string, unknown>>(sql: string, params?: unknown[]) =>
              raw.query<R>(sql, params),
            // Simple protocol: migration scripts may contain several statements.
            exec: async (sql: string) => {
              await client.query(sql);
            },
          }),
      );
    },

    close(): Promise<void> {
      return pool.end();
    },
  };
}

/** Strips ssl* parameters from the URL: pg lets them override the explicit `ssl` option. */
export function stripSslParams(connectionString: string): string {
  const url = new URL(connectionString);
  for (const key of [...url.searchParams.keys()]) {
    if (key.toLowerCase().startsWith("ssl")) url.searchParams.delete(key);
  }
  return url.toString();
}

export function resolvePgPoolConfig(options: PgOptions): pg.PoolConfig {
  const mode: PgSslMode = options.ssl ?? "verify-full";
  if (!["verify-full", "no-verify", "disable"].includes(mode)) {
    throw new Error("PV_DB_SSL must be one of verify-full, no-verify, disable");
  }
  if (mode !== "verify-full" && options.nodeEnv === "production") {
    throw new Error(`PV_DB_SSL=${mode} is not allowed when NODE_ENV=production (use verify-full)`);
  }
  const timeout = options.statementTimeoutMs ?? 10_000;
  if (!Number.isInteger(timeout) || timeout < 1 || timeout > 600_000) {
    throw new Error("statement timeout must be an integer between 1 and 600000 ms");
  }
  const max = options.maxConnections ?? 10;
  if (!Number.isInteger(max) || max < 1 || max > 100) {
    throw new Error("max connections must be an integer between 1 and 100");
  }
  const ssl: pg.PoolConfig["ssl"] =
    mode === "disable"
      ? false
      : mode === "no-verify"
        ? { rejectUnauthorized: false }
        : options.sslCa
          ? { rejectUnauthorized: true, ca: options.sslCa }
          : { rejectUnauthorized: true };
  return {
    connectionString: stripSslParams(options.connectionString),
    ssl,
    max,
    statement_timeout: timeout,
    idle_in_transaction_session_timeout: Math.max(timeout * 3, 30_000),
    application_name: "personal-vault",
  };
}

export function createPgDb(options: PgOptions): PgDb {
  const pool = new pg.Pool(resolvePgPoolConfig(options));
  // Never log connection details or error payloads that might contain query parameters.
  pool.on("error", () => undefined);
  return createPgDbFromPool(pool as unknown as PgPoolLike);
}

export class UnsafeRuntimeRoleError extends Error {
  constructor(problems: string[]) {
    super(`Refusing to start: the DATABASE_URL role ${problems.join(", ")} (see supabase/README.md)`);
    this.name = "UnsafeRuntimeRoleError";
  }
}

interface RuntimeRoleRow {
  login_role: string;
  active_role: string;
  is_super: boolean;
  bypass_rls: boolean;
  create_role: boolean;
  owns_objects: boolean;
  app_member: boolean;
  /** Every role the login is (transitively) a member of, except vault_app. Must be empty. */
  other_roles: string[] | null;
  /** Roles in the membership closure (vault_app included) that are privileged. Must be empty. */
  privileged_roles: string[] | null;
}

/**
 * Inspects the LOGIN role (`session_user`), not `current_user`: a startup `role` setting
 * (`options=-c role=…`, `ALTER ROLE … SET role`) changes only `current_user`, and `RESET ROLE`
 * inside a transaction returns to the login role. The membership closure follows
 * pg_auth_members from the login role upwards (direct and transitive, ignoring INHERIT, since
 * `SET ROLE` works for any member).
 */
const RUNTIME_ROLE_SQL = `
with recursive
  login as (select r.oid from pg_catalog.pg_roles r where r.rolname = session_user),
  closure(oid) as (
    select m.roleid from pg_catalog.pg_auth_members m join login l on m.member = l.oid
    union
    select m.roleid from pg_catalog.pg_auth_members m join closure c on m.member = c.oid
  ),
  owners as (
    select c.relowner as oid from pg_catalog.pg_class c
      join pg_catalog.pg_namespace n on n.oid = c.relnamespace
     where n.nspname not in ('pg_catalog', 'information_schema')
       and n.nspname !~ '^pg_(toast|temp_)'
    union
    select n.nspowner from pg_catalog.pg_namespace n where n.nspname = 'public'
  )
select session_user::text as login_role,
       current_user::text as active_role,
       r.rolsuper as is_super,
       r.rolbypassrls as bypass_rls,
       r.rolcreaterole as create_role,
       exists (select 1 from owners o where o.oid = r.oid) as owns_objects,
       exists (select 1 from closure c join pg_catalog.pg_roles a on a.oid = c.oid
                where a.rolname = $1) as app_member,
       (select array_agg(a.rolname::text order by a.rolname)
          from closure c join pg_catalog.pg_roles a on a.oid = c.oid
         where a.rolname <> $1) as other_roles,
       (select array_agg(a.rolname::text order by a.rolname)
          from closure c join pg_catalog.pg_roles a on a.oid = c.oid
         where a.rolsuper or a.rolbypassrls or a.rolcreaterole
            or exists (select 1 from owners o where o.oid = a.oid)) as privileged_roles
  from pg_catalog.pg_roles r join login l on l.oid = r.oid`;

/** Role names are printed in errors; keep them short and to identifier characters. */
function roleList(names: string[]): string {
  return names.map((n) => n.replace(/[^A-Za-z0-9_$-]/g, "?").slice(0, 63)).join(", ");
}

/**
 * Startup check for the runtime pool. The LOGIN role (`session_user`) must:
 * - be the active role too (no startup `SET ROLE`; `RESET ROLE` would return to the login role);
 * - not be a superuser, have BYPASSRLS or CREATEROLE, or own the public schema or any table;
 * - be a member of vault_app and of NO other role, directly or transitively (a member can
 *   `SET ROLE` to it even with NOINHERIT), and no role in that closure may be privileged.
 * `allowPrivileged` (PV_ALLOW_PRIVILEGED_RUNTIME=1, refused in production by the factory) only
 * waives the privilege and extra-membership checks for local development; the login/active role
 * match is never waived.
 */
export async function verifyRuntimeRole(
  db: Pick<PgDb, "privileged">,
  options: { allowPrivileged: boolean },
): Promise<void> {
  const { rows } = await db.privileged.query<RuntimeRoleRow>(RUNTIME_ROLE_SQL, [APP_ROLE]);
  const row = rows[0];
  if (!row) throw new UnsafeRuntimeRoleError(["could not be inspected"]);
  const problems: string[] = [];
  if (row.login_role !== row.active_role) {
    problems.push("session_user (login role) differs from current_user (a startup role switch is not allowed)");
  }
  if (!options.allowPrivileged) {
    if (row.is_super) problems.push("is a superuser");
    if (row.bypass_rls) problems.push("has BYPASSRLS");
    if (row.create_role) problems.push("has CREATEROLE");
    if (row.owns_objects) problems.push("owns schema objects");
    const others = row.other_roles ?? [];
    if (others.length > 0) problems.push(`is a member of roles other than ${APP_ROLE}: ${roleList(others)}`);
    const privileged = row.privileged_roles ?? [];
    if (privileged.length > 0) problems.push(`can SET ROLE to privileged roles: ${roleList(privileged)}`);
  }
  if (!row.app_member && !row.is_super) problems.push(`is not a member of ${APP_ROLE}`);
  if (problems.length > 0) throw new UnsafeRuntimeRoleError(problems);
}
