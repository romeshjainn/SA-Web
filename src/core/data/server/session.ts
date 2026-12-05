/**
 * Shared, dependency-free helpers for the Db adapters (ADR-0002).
 *
 * No `@/` alias and only `import type` for relative modules, so `scripts/db-migrate.mjs` can load
 * it through Node's native TypeScript stripping (its resolve hook maps `server-only` to the
 * react-server no-op build).
 */
import "server-only";
import { AsyncLocalStorage } from "node:async_hooks";
import type { DbExecutor, QueryResult } from "./types";

/** The non-login role every user-scoped transaction runs as. Must match the migrations. */
export const APP_ROLE = "vault_app";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class InvalidUserIdError extends Error {
  constructor() {
    // Never echo the rejected value: it may be attacker-controlled or sensitive.
    super("userId must be a UUID");
    this.name = "InvalidUserIdError";
  }
}

export class DbReentrancyError extends Error {
  constructor() {
    super(
      "Db method called from inside one of its own transactions; use the `tx` executor passed to the callback",
    );
    this.name = "DbReentrancyError";
  }
}

export class ExecutorClosedError extends Error {
  constructor() {
    super("Transaction executor used after its transaction finished");
    this.name = "ExecutorClosedError";
  }
}

/** Validates and canonicalises (lower-cases) a user id. Throws InvalidUserIdError otherwise. */
export function assertUserId(userId: unknown): string {
  if (typeof userId !== "string" || !UUID_RE.test(userId)) throw new InvalidUserIdError();
  return userId.toLowerCase();
}

/** Minimal single-statement executor both drivers can provide inside a transaction. */
export interface RawExecutor {
  query<T>(sql: string, params?: unknown[]): Promise<QueryResult<T>>;
}

/** Temp schema searched last, so a temp table can never shadow an unqualified public table. */
export const SCOPED_SEARCH_PATH = "SET LOCAL search_path = pg_catalog, public, pg_temp";

/**
 * Switches the current transaction to the RLS-scoped app role and binds `app.user_id`
 * (transaction-local; `''` = anonymous). All settings are reset automatically on COMMIT/ROLLBACK.
 */
export async function enterScope(tx: RawExecutor, userId: string): Promise<void> {
  await tx.query(`SET LOCAL ROLE ${APP_ROLE}`);
  await tx.query(SCOPED_SEARCH_PATH);
  await tx.query("select set_config('app.user_id', $1, true)", [userId]);
}

/**
 * Wraps a transaction executor so the callback only gets `query`, and any use after the
 * transaction has finished fails loudly instead of running outside the scoped transaction.
 */
export function scopedExecutor(tx: RawExecutor): { executor: DbExecutor; close: () => void } {
  let open = true;
  const executor: DbExecutor = {
    query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<QueryResult<T>> {
      if (!open) return Promise.reject(new ExecutorClosedError());
      return tx.query<T>(sql, params);
    },
  };
  return {
    executor,
    close: () => {
      open = false;
    },
  };
}

/**
 * Detects a Db being re-entered from inside one of its own transaction callbacks (which would
 * deadlock a serialised driver, or silently run outside the RLS scope on a pooled one).
 * Async work spawned inside a callback inherits the store, so the store is a flag that is
 * cleared when the guarded call settles: calls issued after that (e.g. fire-and-forget) run.
 */
export function createReentrancyGuard(): <T>(fn: () => Promise<T>) => Promise<T> {
  const als = new AsyncLocalStorage<{ active: boolean }>();
  return function guard<T>(fn: () => Promise<T>): Promise<T> {
    if (als.getStore()?.active) return Promise.reject(new DbReentrancyError());
    const scope = { active: true };
    return als.run(scope, async () => {
      try {
        return await fn();
      } finally {
        scope.active = false;
      }
    });
  };
}

/** FIFO async mutex with re-entrancy detection. Used for single-connection PGlite. */
export function createMutex(): <T>(fn: () => Promise<T>) => Promise<T> {
  const guard = createReentrancyGuard();
  let tail: Promise<void> = Promise.resolve();
  return function runExclusive<T>(fn: () => Promise<T>): Promise<T> {
    return guard(async () => {
      const previous = tail;
      let release: () => void = () => undefined;
      tail = new Promise<void>((resolve) => {
        release = resolve;
      });
      await previous;
      try {
        return await fn();
      } finally {
        release();
      }
    });
  };
}
