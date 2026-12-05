/**
 * Server-only database contract (ADR-0002). Implemented by a PGlite adapter (local dev/tests)
 * and a node-postgres adapter (Supabase Postgres via DATABASE_URL). All user-scoped access goes
 * through `withUser`, which runs inside a transaction as the non-privileged `vault_app` role with
 * `app.user_id` set, so Row Level Security is the enforcement layer.
 */
export interface QueryResult<T> {
  rows: T[];
  /** SELECT (and anything returning rows): number of rows. INSERT/UPDATE/DELETE: affected rows. Else 0. */
  rowCount: number;
}

export interface DbExecutor {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<QueryResult<T>>;
}

/**
 * Runs as the CONNECTION role, outside the vault_app scope: it **bypasses RLS** wherever that
 * role can (superuser on PGlite; in production the least-privileged `vault_runtime`, which
 * can read nothing). Migrations/auth bootstrap only; every use needs security review.
 */
export interface PrivilegedDbAccess {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<QueryResult<T>>;
  transaction<T>(fn: (tx: DbExecutor) => Promise<T>): Promise<T>;
}

export interface Db {
  /** RLS-scoped transaction as `vault_app` with app.user_id = userId. Use for all user data. */
  withUser<T>(userId: string, fn: (tx: DbExecutor) => Promise<T>): Promise<T>;
  /** RLS-scoped transaction as `vault_app` with no user: sees only what policies allow anonymously. */
  withAnonymous<T>(fn: (tx: DbExecutor) => Promise<T>): Promise<T>;
  /**
   * Bypasses RLS: migrations/auth bootstrap only, needs review. Deliberately not the default
   * surface of `Db`: grep for `.privileged.` to audit every use.
   */
  readonly privileged: PrivilegedDbAccess;
  close(): Promise<void>;
}
