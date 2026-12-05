/**
 * Test helper: a fresh, migrated, in-memory PGlite Db (real Postgres, real RLS).
 * Jest maps `server-only` to a no-op stub. Never import from app code.
 */
import "server-only";
import { createPgliteDb } from "./pglite";
import type { PgliteDb } from "./pglite";
import { migrate } from "./migrate";

export async function createTestDb(options: { migrationsDir?: string } = {}): Promise<PgliteDb> {
  const db = await createPgliteDb();
  await migrate(db, { dir: options.migrationsDir });
  return db;
}
