/**
 * Builds a Db from environment variables, shared by `index.ts` (the app singleton) and
 * `scripts/db-migrate.mjs`. Driver, production policy and URL validation come from
 * `parseServerConfig` (src/core/config/schema.ts, the single source of truth); this module only
 * adds the data-layer-specific variables below.
 *
 * PV_DB_DRIVER   pglite (file, default outside production) | pglite-memory | pg
 *                (production requires pg unless PV_ALLOW_PGLITE_IN_PROD=1, kept for the E2E server)
 * PV_PGLITE_DIR  data dir for `pglite` (default .data/pglite, resolved from cwd)
 * DATABASE_URL   pg, purpose "runtime": the least-privileged login role (vault_runtime)
 * DATABASE_MIGRATION_URL  pg, purpose "migration": the owner role (npm run db:migrate only)
 * PV_DB_SSL      verify-full (default) | no-verify | disable (the last two refused in production)
 * PV_DB_SSL_CA   optional PEM CA bundle for verify-full
 * PV_DB_STATEMENT_TIMEOUT_MS  optional, 1..600000 (default 10000)
 * PV_ALLOW_PRIVILEGED_RUNTIME 1 = skip the runtime-role privilege check (dev only; refused in production)
 *
 * Loaded by scripts/db-migrate.mjs through Node type stripping; its resolve hook maps `@/` to src/.
 */
import "server-only";
import path from "node:path";
import { ConfigError, parseServerConfig } from "@/core/config/schema";
import type { EnvSource, ServerConfig } from "@/core/config/schema";
import type { MigrationTarget } from "./migrate";
import type { Db } from "./types";
import { createPgliteDb } from "./pglite";
import { createPgDb, verifyRuntimeRole } from "./pg";
import type { PgOptions, PgSslMode } from "./pg";

export type Env = EnvSource;

/** `runtime`: the app (RLS role checks). `migration`: db:migrate with the owner credentials. */
export type DbPurpose = "runtime" | "migration";

export type DbPlan =
  | { driver: "pglite"; dataDir: string; autoMigrate: true }
  | { driver: "pglite-memory"; autoMigrate: true }
  | { driver: "pg"; pg: PgOptions; verifyRuntimeRole: false | { allowPrivileged: boolean }; autoMigrate: false };

const SSL_MODES: readonly PgSslMode[] = ["verify-full", "no-verify", "disable"];

/** Pure: validates env and decides how to connect. Throws (without echoing values) on bad config. */
export function resolveDbPlan(env: Env, cwd: string, purpose: DbPurpose = "runtime"): DbPlan {
  const isMigration = purpose === "migration";
  if (isMigration && env.PV_DB_DRIVER === "pg" && !env.DATABASE_MIGRATION_URL) {
    throw new Error("DATABASE_MIGRATION_URL is required to migrate with PV_DB_DRIVER=pg (owner role)");
  }
  // The migration URL is validated with the same rules as DATABASE_URL.
  let config: ServerConfig;
  try {
    config = parseServerConfig(isMigration ? { ...env, DATABASE_URL: env.DATABASE_MIGRATION_URL } : env);
  } catch (err) {
    if (!isMigration || !(err instanceof ConfigError)) throw err;
    throw new ConfigError(err.problems.map((p) => p.replace(/^DATABASE_URL:/, "DATABASE_MIGRATION_URL:")));
  }
  const db = config.db;
  if (db.driver === "pglite-memory") return { driver: "pglite-memory", autoMigrate: true };
  if (db.driver === "pglite") {
    return { driver: "pglite", dataDir: path.resolve(cwd, db.dataDir), autoMigrate: true };
  }

  const isProd = config.nodeEnv === "production";
  const allowRaw = env.PV_ALLOW_PRIVILEGED_RUNTIME;
  if (allowRaw !== undefined && allowRaw !== "" && allowRaw !== "0" && allowRaw !== "1") {
    throw new Error("PV_ALLOW_PRIVILEGED_RUNTIME must be 0 or 1");
  }
  const allowPrivileged = allowRaw === "1";
  if (allowPrivileged && isProd) {
    throw new Error("PV_ALLOW_PRIVILEGED_RUNTIME=1 is not allowed when NODE_ENV=production");
  }
  const ssl = env.PV_DB_SSL || undefined;
  if (ssl !== undefined && !(SSL_MODES as readonly string[]).includes(ssl)) {
    throw new Error("PV_DB_SSL must be one of verify-full, no-verify, disable");
  }
  const timeoutRaw = env.PV_DB_STATEMENT_TIMEOUT_MS;
  return {
    driver: "pg",
    autoMigrate: false,
    verifyRuntimeRole: isMigration ? false : { allowPrivileged },
    pg: {
      connectionString: db.databaseUrl,
      ssl: ssl as PgSslMode | undefined,
      sslCa: env.PV_DB_SSL_CA || undefined,
      statementTimeoutMs: timeoutRaw ? Number(timeoutRaw) : undefined,
      nodeEnv: config.nodeEnv,
    },
  };
}

export async function createDbFromEnv(
  env: Env = process.env,
  cwd: string = process.cwd(),
  purpose: DbPurpose = "runtime",
): Promise<Db & MigrationTarget & { readonly autoMigrate: boolean }> {
  const plan = resolveDbPlan(env, cwd, purpose);
  if (plan.driver === "pglite-memory") return Object.assign(await createPgliteDb(), { autoMigrate: true });
  if (plan.driver === "pglite") {
    return Object.assign(await createPgliteDb({ dataDir: plan.dataDir }), { autoMigrate: true });
  }
  const db = createPgDb(plan.pg);
  if (plan.verifyRuntimeRole) {
    try {
      await verifyRuntimeRole(db, plan.verifyRuntimeRole);
    } catch (err) {
      await db.close().catch(() => undefined);
      throw err;
    }
  }
  return Object.assign(db, { autoMigrate: false });
}
