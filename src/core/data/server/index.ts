import "server-only";
import type { Db } from "./types";
import { createDbFromEnv } from "./factory";
import { migrate } from "./migrate";

export type { Db, DbExecutor, PrivilegedDbAccess, QueryResult } from "./types";
export { InvalidUserIdError, DbReentrancyError, ExecutorClosedError } from "./session";
export { UnsafeRuntimeRoleError } from "./pg";

/**
 * Process-wide Db singleton, created lazily from env. Stored on globalThis so Next.js dev hot
 * reloads reuse the same (single-connection) PGlite.
 *
 * Migrations run here ONLY for PGlite (dev/test). For `pg` the runtime connects as the
 * least-privileged DATABASE_URL role (verified at startup, see pg.ts `verifyRuntimeRole`) and
 * migrations run only via `npm run db:migrate` with DATABASE_MIGRATION_URL: no DDL on the
 * request path.
 */
const KEY = Symbol.for("personal-vault.data.db");

type GlobalWithDb = typeof globalThis & { [KEY]?: Promise<Db> };

export function getDb(): Promise<Db> {
  const g = globalThis as GlobalWithDb;
  const existing = g[KEY];
  if (existing) return existing;
  const created = (async () => {
    const db = await createDbFromEnv(process.env, process.cwd(), "runtime");
    if (db.autoMigrate) {
      try {
        await migrate(db);
      } catch (err) {
        await db.close().catch(() => undefined);
        throw err;
      }
    }
    return db;
  })();
  g[KEY] = created;
  // A failed init must not be cached forever: allow the next call to retry.
  created.catch(() => {
    if (g[KEY] === created) delete g[KEY];
  });
  return created;
}

/** Closes and forgets the singleton (tests, graceful shutdown). */
export async function closeDb(): Promise<void> {
  const g = globalThis as GlobalWithDb;
  const existing = g[KEY];
  delete g[KEY];
  if (existing) {
    const db = await existing.catch(() => undefined);
    await db?.close();
  }
}
