/**
 * PGlite adapter for the `Db` contract (local dev + tests, ADR-0002).
 *
 * PGlite is a single connection, so every top-level call (query or transaction) is serialised
 * through one FIFO mutex: two concurrent `withUser` calls can never interleave statements or
 * observe each other's `app.user_id`. Calling the Db again from inside a transaction callback
 * throws DbReentrancyError (it would otherwise deadlock); use the `tx` argument instead.
 *
 * Dev/test only: PGlite always runs as the superuser `postgres`, so code inside `withUser` could
 * `RESET ROLE` and escape RLS here. Production uses the least-privileged `vault_runtime` login
 * (see pg.ts and supabase/README.md); this residual risk is accepted for local data only.
 *
 * Loadable by Node type-stripping (see session.ts header).
 */
import "server-only";
import { mkdir } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import type { Transaction } from "@electric-sql/pglite";
import type { Db, DbExecutor, QueryResult } from "./types";
import type { MigrationExecutor, MigrationTarget } from "./migrate";
import { assertUserId, createMutex, enterScope, scopedExecutor } from "./session";
import type { RawExecutor } from "./session";

export type PgliteDb = Db & MigrationTarget;

export interface PgliteOptions {
  /** Directory for a persistent database; omit for in-memory. */
  dataDir?: string;
}

type Queryable = Pick<PGlite, "query"> | Pick<Transaction, "query">;

function toRaw(q: Queryable): RawExecutor {
  return {
    async query<T>(sql: string, params?: unknown[]): Promise<QueryResult<T>> {
      const res = await q.query<T>(sql, params);
      // Normalised with pg: row-returning statements report rows, DML reports affected rows
      // (PGlite reports affectedRows = 0 for a SELECT).
      const returnsRows = res.fields.length > 0;
      return { rows: res.rows, rowCount: returnsRows ? res.rows.length : (res.affectedRows ?? 0) };
    },
  };
}

export async function createPgliteDb(options: PgliteOptions = {}): Promise<PgliteDb> {
  if (options.dataDir) await mkdir(options.dataDir, { recursive: true });
  const pg = options.dataDir ? await PGlite.create(options.dataDir) : await PGlite.create();
  const exclusive = createMutex();
  const top = toRaw(pg);

  async function scoped<T>(userId: string, fn: (tx: DbExecutor) => Promise<T>): Promise<T> {
    return exclusive(() =>
      pg.transaction(async (tx) => {
        const raw = toRaw(tx);
        await enterScope(raw, userId);
        const { executor, close } = scopedExecutor(raw);
        try {
          return await fn(executor);
        } finally {
          close();
        }
      }),
    );
  }

  const db: PgliteDb = {
    driver: options.dataDir ? "pglite" : "pglite-memory",

    privileged: {
      query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<QueryResult<T>> {
        return exclusive(() => top.query<T>(sql, params));
      },

      transaction<T>(fn: (tx: DbExecutor) => Promise<T>): Promise<T> {
        return exclusive(() =>
          pg.transaction(async (tx) => {
            const { executor, close } = scopedExecutor(toRaw(tx));
            try {
              return await fn(executor);
            } finally {
              close();
            }
          }),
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
      return exclusive(() =>
        pg.transaction(async (tx) => {
          const raw = toRaw(tx);
          const migrationTx: MigrationExecutor = {
            query: (sql, params) => raw.query(sql, params),
            exec: async (sql) => {
              await tx.exec(sql);
            },
          };
          return fn(migrationTx);
        }),
      );
    },

    async close(): Promise<void> {
      await exclusive(async () => {
        if (!pg.closed) await pg.close();
      });
    },
  };
  return db;
}
