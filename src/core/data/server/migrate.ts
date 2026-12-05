/**
 * SQL migration runner (ADR-0002).
 *
 * Applies `supabase/migrations/NNNN_name.sql` in filename order, one transaction per file, and
 * records each applied file + sha256 checksum in `schema_migrations`. Refuses to run when an
 * applied migration was edited or deleted (append-only history), when a pending file sorts before
 * the latest applied one (out-of-order merge), or when the folder holds anything but
 * `NNNN_snake_case.sql` files.
 *
 * Production (`pg`): run only by `npm run db:migrate` with DATABASE_MIGRATION_URL (owner role),
 * never on the request path. `getDb()` auto-migrates PGlite (dev/test) only.
 *
 * Pure module: no `server-only`, no `@/` alias, only `import type` for relative modules, so
 * `scripts/db-migrate.mjs` can load it with Node's native TypeScript stripping.
 */
import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

export type DbDriver = "pglite" | "pglite-memory" | "pg";

/** Privileged executor used only for migrations: allows multi-statement SQL scripts. */
export interface MigrationExecutor {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<{ rows: T[] }>;
  exec(sql: string): Promise<void>;
}

export interface MigrationTarget {
  readonly driver: DbDriver;
  migrationTransaction<T>(fn: (tx: MigrationExecutor) => Promise<T>): Promise<T>;
}

export interface MigrationFile {
  name: string;
  sql: string;
  checksum: string;
}

export interface MigrateResult {
  applied: string[];
  alreadyApplied: string[];
}

export class MigrationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MigrationError";
  }
}

const FILE_RE = /^\d{4}_[a-z0-9_]+\.sql$/;
const LOCK_KEY = 7_420_001; // arbitrary constant for pg_advisory_xact_lock

/** Default migrations folder, relative to the project root (process.cwd()). */
export function defaultMigrationsDir(cwd: string = process.cwd()): string {
  return path.join(cwd, "supabase", "migrations");
}

/** Line endings and BOM are normalised so Windows (CRLF) and Linux checkouts hash identically. */
export function checksumOf(sql: string): string {
  const normalised = sql.replace(/^﻿/, "").replace(/\r\n/g, "\n");
  return createHash("sha256").update(normalised, "utf8").digest("hex");
}

export async function loadMigrations(dir: string): Promise<MigrationFile[]> {
  const entries = await readdir(dir);
  // Every entry must be a migration: a stray `0002_x.SQL`, `notes.md` or folder is an error,
  // never silently skipped.
  const bad = entries.filter((f) => !FILE_RE.test(f));
  if (bad.length > 0) {
    throw new MigrationError(
      `Migration folder may only contain NNNN_snake_case.sql files (4-digit prefix, lowercase): ${bad.join(", ")}`,
    );
  }
  const sqlFiles = [...entries].sort();
  const files: MigrationFile[] = [];
  for (const name of sqlFiles) {
    const sql = await readFile(path.join(dir, name), "utf8");
    files.push({ name, sql, checksum: checksumOf(sql) });
  }
  return files;
}

/**
 * Migration history. RLS enabled + forced with a single policy for the table owner (the migration
 * role), so no other role (vault_app, vault_runtime, Supabase anon/authenticated) can read or
 * forge rows even if a grant slips in. Idempotent: runs before every migrate.
 */
const BOOKKEEPING_SQL = `
create table if not exists public.schema_migrations (
  name text primary key,
  checksum text not null,
  applied_at timestamptz not null default now()
);
alter table public.schema_migrations enable row level security;
alter table public.schema_migrations force row level security;
revoke all on table public.schema_migrations from public;
do $$
declare
  owner_name text;
begin
  select pg_catalog.pg_get_userbyid(c.relowner) into owner_name
  from pg_catalog.pg_class c
  where c.oid = 'public.schema_migrations'::regclass;
  if not exists (
    select 1 from pg_catalog.pg_policies
    where schemaname = 'public' and tablename = 'schema_migrations'
      and policyname = 'schema_migrations_owner_all'
  ) then
    execute pg_catalog.format(
      'create policy schema_migrations_owner_all on public.schema_migrations for all to %I using (true) with check (true)',
      owner_name
    );
  end if;
  if exists (select 1 from pg_catalog.pg_roles where rolname = 'anon') then
    execute 'revoke all on table public.schema_migrations from anon';
  end if;
  if exists (select 1 from pg_catalog.pg_roles where rolname = 'authenticated') then
    execute 'revoke all on table public.schema_migrations from authenticated';
  end if;
end
$$;
`;

interface AppliedRow {
  name: string;
  checksum: string;
}

export async function migrate(
  target: MigrationTarget,
  options: { dir?: string } = {},
): Promise<MigrateResult> {
  const files = await loadMigrations(options.dir ?? defaultMigrationsDir());

  const applied = await target.migrationTransaction(async (tx) => {
    // Lock first: CREATE TABLE IF NOT EXISTS is not safe against concurrent migrators.
    await tx.query("select pg_advisory_xact_lock($1)", [LOCK_KEY]);
    await tx.exec(BOOKKEEPING_SQL);
    const { rows } = await tx.query<AppliedRow>(
      "select name, checksum from public.schema_migrations order by name",
    );
    return rows;
  });

  // Verify history before touching anything.
  const onDisk = new Map(files.map((f) => [f.name, f]));
  for (const row of applied) {
    const file = onDisk.get(row.name);
    if (!file) {
      throw new MigrationError(`Applied migration ${row.name} is missing from disk; history is append-only`);
    }
    if (file.checksum !== row.checksum) {
      throw new MigrationError(
        `Checksum mismatch for applied migration ${row.name}; never edit an applied migration, add a new one`,
      );
    }
  }

  const appliedNames = new Set(applied.map((r) => r.name));
  const latestApplied = [...appliedNames].sort().at(-1);
  if (latestApplied !== undefined) {
    const outOfOrder = files.filter((f) => !appliedNames.has(f.name) && f.name < latestApplied);
    if (outOfOrder.length > 0) {
      throw new MigrationError(
        `Pending migration(s) ${outOfOrder.map((f) => f.name).join(", ")} sort before the latest applied ` +
          `migration ${latestApplied}; renumber them after it`,
      );
    }
  }
  const result: MigrateResult = { applied: [], alreadyApplied: [...appliedNames] };

  for (const file of files) {
    if (appliedNames.has(file.name)) continue;
    const ran = await target.migrationTransaction(async (tx) => {
      // Serialises concurrent migrators on a shared Postgres; harmless on PGlite.
      await tx.query("select pg_advisory_xact_lock($1)", [LOCK_KEY]);
      const existing = await tx.query<AppliedRow>(
        "select name, checksum from public.schema_migrations where name = $1",
        [file.name],
      );
      const row = existing.rows[0];
      if (row) {
        if (row.checksum !== file.checksum) {
          throw new MigrationError(`Checksum mismatch for applied migration ${file.name}`);
        }
        return false;
      }
      await tx.exec(file.sql);
      await tx.query("insert into public.schema_migrations (name, checksum) values ($1, $2)", [
        file.name,
        file.checksum,
      ]);
      return true;
    });
    if (ran) result.applied.push(file.name);
    else result.alreadyApplied.push(file.name);
  }
  return result;
}

/**
 * Reset is destructive: never when NODE_ENV=production; otherwise allowed on PGlite, or on `pg`
 * only with PV_ALLOW_DB_RESET=1.
 */
export function isResetAllowed(driver: DbDriver, env: Record<string, string | undefined>): boolean {
  if (env.NODE_ENV === "production") return false;
  if (driver === "pglite" || driver === "pglite-memory") return true;
  return env.PV_ALLOW_DB_RESET === "1";
}

/** Drops and recreates schema `public` (all app tables + migration history). */
export async function resetSchema(
  target: MigrationTarget,
  env: Record<string, string | undefined> = process.env,
): Promise<void> {
  if (!isResetAllowed(target.driver, env)) {
    throw new MigrationError(
      "Refusing to reset: never allowed with NODE_ENV=production; pg additionally needs PV_ALLOW_DB_RESET=1",
    );
  }
  await target.migrationTransaction(async (tx) => {
    await tx.exec("drop schema if exists public cascade; create schema public;");
  });
}
