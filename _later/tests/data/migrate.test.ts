import { mkdtemp, readFile, rm, writeFile, copyFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createPgliteDb } from "@/core/data/server/pglite";
import type { PgliteDb } from "@/core/data/server/pglite";
import {
  checksumOf,
  defaultMigrationsDir,
  isResetAllowed,
  migrate,
  MigrationError,
  resetSchema,
} from "@/core/data/server/migrate";

jest.setTimeout(60_000);

describe("migrate", () => {
  let db: PgliteDb;
  let dir: string;

  beforeEach(async () => {
    db = await createPgliteDb();
    dir = await mkdtemp(path.join(os.tmpdir(), "pv-mig-"));
    await copyFile(
      path.join(defaultMigrationsDir(), "0001_foundation.sql"),
      path.join(dir, "0001_foundation.sql"),
    );
  });

  afterEach(async () => {
    await db.close();
    await rm(dir, { recursive: true, force: true });
  });

  it("applies the foundation migration and records name + checksum", async () => {
    const result = await migrate(db, { dir });
    expect(result.applied).toEqual(["0001_foundation.sql"]);

    const sql = await readFile(path.join(dir, "0001_foundation.sql"), "utf8");
    const { rows } = await db.privileged.query<{ name: string; checksum: string }>(
      "select name, checksum from schema_migrations",
    );
    expect(rows).toEqual([{ name: "0001_foundation.sql", checksum: checksumOf(sql) }]);

    const role = await db.privileged.query<{ rolcanlogin: boolean; rolbypassrls: boolean }>(
      "select rolcanlogin, rolbypassrls from pg_roles where rolname = 'vault_app'",
    );
    expect(role.rows).toEqual([{ rolcanlogin: false, rolbypassrls: false }]);

    const meta = await db.withAnonymous((tx) =>
      tx.query<{ value: string }>("select value from app_meta where key = 'schema'"),
    );
    expect(meta.rows).toEqual([{ value: "1" }]);
  });

  it("is idempotent: a second run applies nothing", async () => {
    await migrate(db, { dir });
    const second = await migrate(db, { dir });
    expect(second.applied).toEqual([]);
    expect(second.alreadyApplied).toEqual(["0001_foundation.sql"]);
    const { rows } = await db.privileged.query<{ n: number }>("select count(*)::int as n from schema_migrations");
    expect(rows[0]?.n).toBe(1);
  });

  it("applies new files in filename order", async () => {
    await writeFile(path.join(dir, "0003_c.sql"), "insert into app_meta values ('order', 'c') on conflict (key) do update set value = app_meta.value || 'c';");
    await writeFile(path.join(dir, "0002_b.sql"), "insert into app_meta values ('order', 'b');");
    const result = await migrate(db, { dir });
    expect(result.applied).toEqual(["0001_foundation.sql", "0002_b.sql", "0003_c.sql"]);
    const { rows } = await db.privileged.query<{ value: string }>("select value from app_meta where key = 'order'");
    expect(rows[0]?.value).toBe("bc");
  });

  it("refuses to run when an applied migration was edited", async () => {
    await migrate(db, { dir });
    const file = path.join(dir, "0001_foundation.sql");
    await writeFile(file, (await readFile(file, "utf8")) + "\n-- tampered\n");
    await expect(migrate(db, { dir })).rejects.toThrow(/Checksum mismatch.*0001_foundation\.sql/);
  });

  it("refuses to run when an applied migration was deleted", async () => {
    await migrate(db, { dir });
    await writeFile(path.join(dir, "0002_x.sql"), "select 1;");
    await migrate(db, { dir });
    await rm(path.join(dir, "0002_x.sql"));
    await expect(migrate(db, { dir })).rejects.toBeInstanceOf(MigrationError);
  });

  it("treats CRLF and LF checkouts as the same checksum", () => {
    expect(checksumOf("a;\r\nb;\r\n")).toBe(checksumOf("a;\nb;\n"));
    expect(checksumOf("﻿a;")).toBe(checksumOf("a;"));
  });

  it.each(["2_bad name.sql", "0002_x.SQL", "00002_x.sql", "0002_X.sql", "notes.md", ".gitkeep", "0002_x.sql.bak"])(
    "CR-13: rejects any non NNNN_snake_case.sql entry in the folder (%s)",
    async (bad) => {
      await writeFile(path.join(dir, bad), "select 1;");
      await expect(migrate(db, { dir })).rejects.toThrow(/NNNN_snake_case\.sql/);
      const { rows } = await db.privileged.query<{ t: string | null }>("select to_regclass('public.app_meta')::text as t");
      expect(rows[0]?.t).toBeNull(); // nothing applied
    },
  );

  it("CR-13: refuses a pending migration that sorts before the latest applied one", async () => {
    await writeFile(path.join(dir, "0003_c.sql"), "select 1;");
    await migrate(db, { dir });
    await writeFile(path.join(dir, "0002_late_merge.sql"), "create table public.must_not_exist (x int);");
    await expect(migrate(db, { dir })).rejects.toThrow(/0002_late_merge\.sql.*before.*0003_c\.sql/);
    const { rows } = await db.privileged.query<{ t: string | null }>("select to_regclass('public.must_not_exist')::text as t");
    expect(rows[0]?.t).toBeNull();
  });

  it("rolls back a failing migration file entirely", async () => {
    await writeFile(path.join(dir, "0002_fail.sql"), "create table half_done(x int); select * from no_such_table;");
    await expect(migrate(db, { dir })).rejects.toThrow();
    const { rows } = await db.privileged.query<{ t: string | null }>("select to_regclass('public.half_done')::text as t");
    expect(rows[0]?.t).toBeNull();
    const applied = await db.privileged.query<{ name: string }>("select name from schema_migrations order by name");
    expect(applied.rows.map((r) => r.name)).toEqual(["0001_foundation.sql"]);
  });

  it("reset drops everything and migrations re-apply cleanly", async () => {
    await migrate(db, { dir });
    await resetSchema(db, {});
    const { rows } = await db.privileged.query<{ t: string | null }>("select to_regclass('public.schema_migrations')::text as t");
    expect(rows[0]?.t).toBeNull();
    const again = await migrate(db, { dir });
    expect(again.applied).toEqual(["0001_foundation.sql"]);
  });

  it("SEC-08: never allows reset when NODE_ENV=production", async () => {
    expect(isResetAllowed("pglite", { NODE_ENV: "production" })).toBe(false);
    expect(isResetAllowed("pglite-memory", { NODE_ENV: "production" })).toBe(false);
    expect(isResetAllowed("pg", { NODE_ENV: "production", PV_ALLOW_DB_RESET: "1" })).toBe(false);
    await migrate(db, { dir });
    await expect(resetSchema(db, { NODE_ENV: "production" })).rejects.toThrow(/production/);
    const { rows } = await db.privileged.query<{ t: string | null }>("select to_regclass('public.app_meta')::text as t");
    expect(rows[0]?.t).toBe("app_meta");
  });

  it("only allows reset on pg with PV_ALLOW_DB_RESET=1", async () => {
    expect(isResetAllowed("pglite", {})).toBe(true);
    expect(isResetAllowed("pglite-memory", {})).toBe(true);
    expect(isResetAllowed("pg", {})).toBe(false);
    expect(isResetAllowed("pg", { PV_ALLOW_DB_RESET: "true" })).toBe(false);
    expect(isResetAllowed("pg", { PV_ALLOW_DB_RESET: "1" })).toBe(true);
    const fakePg = { driver: "pg" as const, migrationTransaction: jest.fn() };
    await expect(resetSchema(fakePg, {})).rejects.toThrow(/PV_ALLOW_DB_RESET/);
    expect(fakePg.migrationTransaction).not.toHaveBeenCalled();
  });
});
