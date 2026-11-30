import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { checkMigrationSql, checkMigrationsDir } from "../../scripts/check-migrations.mjs";

type Finding = { rule: string; line: number; allowed: boolean };

function rules(sql: string): string[] {
  return (checkMigrationSql(sql) as Finding[]).filter((f) => !f.allowed).map((f) => f.rule);
}

describe("check-migrations", () => {
  it.each([
    ["drop table public.vault_items;", "DROP TABLE"],
    ["DROP TABLE IF EXISTS x CASCADE;", "DROP TABLE"],
    ["drop schema app cascade;", "DROP SCHEMA"],
    ["truncate public.shares;", "TRUNCATE"],
    ["delete from public.vault_items where true;", "DELETE"],
    ["with x as (select 1) delete from t using x;", "DELETE"],
    ["alter table public.shares drop column password_hash;", "DROP COLUMN"],
    ["ALTER TABLE ONLY t\n  DROP note;", "DROP COLUMN"],
    ["alter table t add column a int, drop column b;", "DROP COLUMN"],
    ["do $$ begin execute 'drop table t'; end $$;", "DROP TABLE"],
    ["do $x$ begin delete from t; end $x$;", "DELETE"],
  ])("flags %s", (sql, rule) => {
    expect(rules(sql)).toEqual([rule]);
  });

  it.each([
    "create table t (id int);",
    "alter table t drop constraint t_check;",
    "alter table t alter column a drop default;",
    "alter table t alter a drop not null;",
    "alter table t alter column a drop identity if exists;",
    "drop policy if exists p on t;",
    "drop function if exists f();",
    "drop trigger if exists tr on t;",
    "create policy p on t for delete to authenticated using (true);",
    "grant select, delete on table t to service_role;",
    "create function f() returns void language sql as $$ delete from t where old; $$;",
    "create function g() returns void language plpgsql as $body$ begin truncate t; end $body$;",
    "comment on table t is 'never drop table t; or delete from t';",
    "-- drop table t;\ncreate table u (id int);",
    "/* truncate t; /* nested */ still comment */ select 1;",
    "select E'it\\'s ; delete from t';",
  ])("allows %s", (sql) => {
    expect(rules(sql)).toEqual([]);
  });

  it("accepts a destructive statement preceded by the marker", () => {
    const sql = "create table a (id int);\n-- vault:allow-destructive (data moved in 0005)\ndrop table old_a;\ndrop table old_b;";
    const findings = checkMigrationSql(sql) as Finding[];
    expect(findings).toEqual([
      { rule: "DROP TABLE", line: 3, allowed: true },
      { rule: "DROP TABLE", line: 4, allowed: false },
    ]);
  });

  it("reports the file and line of a violation", () => {
    const dir = mkdtempSync(join(tmpdir(), "vault-migrations-"));
    try {
      writeFileSync(join(dir, "0001_init.sql"), "create table t (id int);\n");
      writeFileSync(join(dir, "0002_bad.sql"), "select 1;\n\ntruncate t;\n");
      const result = checkMigrationsDir(dir);
      expect(result.files).toEqual(["0001_init.sql", "0002_bad.sql"]);
      expect(result.violations).toEqual([{ file: "0002_bad.sql", rule: "TRUNCATE", line: 3, allowed: false }]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("passes the repository's migrations", () => {
    const result = checkMigrationsDir(resolve(__dirname, "../../supabase/migrations"));
    expect(result.files.length).toBeGreaterThan(0);
    expect(result.violations).toEqual([]);
  });
});
