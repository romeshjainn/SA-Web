import "server-only";
import { getDb } from "@/core/data/server";
import type { Db } from "@/core/data/server";

/**
 * The Db used by the auth services. Production: the process-wide `getDb()` singleton.
 * Tests inject a `createTestDb()` instance with `setDbForTesting` (refused in production).
 */
let override: Db | undefined;

export function getAuthDb(): Promise<Db> {
  return override ? Promise.resolve(override) : getDb();
}

/** Test-only: route the auth services to `db` (or back to `getDb()` with `undefined`). */
export function setDbForTesting(db: Db | undefined): void {
  if (process.env.NODE_ENV === "production") throw new Error("setDbForTesting is not available in production");
  override = db;
}
