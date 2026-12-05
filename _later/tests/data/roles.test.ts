/**
 * Role model and grants on a real (PGlite) Postgres (SEC-01, SEC-03, CR-12, CR-06).
 *
 * PGlite always connects as the superuser `postgres`. The production runtime login is
 * `vault_runtime` (NOINHERIT member of vault_app, no table privileges). It is simulated by
 * switching a dedicated PGlite instance to `SET SESSION AUTHORIZATION vault_runtime` (in PGlite
 * this is sticky for the life of the instance), after which the real `withUser` code path runs
 * as a non-superuser and RESET ROLE returns to vault_runtime exactly as for a real login.
 * Synthetic data only.
 */
import { createTestDb } from "@/core/data/server/testing";
import { createPgliteDb } from "@/core/data/server/pglite";
import type { PgliteDb } from "@/core/data/server/pglite";
import { migrate } from "@/core/data/server/migrate";
import { UnsafeRuntimeRoleError, verifyRuntimeRole } from "@/core/data/server/pg";

jest.setTimeout(60_000);

const USER_A = "aaaaaaaa-0000-4000-8000-00000000000a";
const USER_B = "bbbbbbbb-0000-4000-8000-00000000000b";
const CANARY = "CANARY-SECRET-7f3a";

const NOTES = `
create table public.notes (id uuid primary key default gen_random_uuid(), owner_id uuid not null, body text not null);
alter table public.notes enable row level security;
alter table public.notes force row level security;
create policy notes_owner_select on public.notes for select to vault_app using (owner_id = public.app_current_user_id());
revoke all on public.notes from public;
grant select, insert, update, delete on public.notes to vault_app;
insert into public.notes (owner_id, body) values ('${USER_A}', '${CANARY} A'), ('${USER_B}', '${CANARY} B');
`;

describe("runtime role vault_runtime (SEC-01, CR-12)", () => {
  let db: PgliteDb;

  beforeAll(async () => {
    db = await createTestDb();
    await db.migrationTransaction((tx) => tx.exec(NOTES));
  });

  afterAll(async () => {
    await db.close();
  });

  it("is NOLOGIN, NOINHERIT, not super, no BYPASSRLS, owns nothing, member of vault_app", async () => {
    const { rows } = await db.privileged.query(
      `select r.rolcanlogin, r.rolinherit, r.rolsuper, r.rolbypassrls,
              exists (select 1 from pg_class c where c.relowner = r.oid) as owns,
              pg_has_role('vault_runtime', 'vault_app', 'MEMBER') as member
         from pg_roles r where r.rolname = 'vault_runtime'`,
    );
    expect(rows).toEqual([
      { rolcanlogin: false, rolinherit: false, rolsuper: false, rolbypassrls: false, owns: false, member: true },
    ]);
  });

  it("verifyRuntimeRole refuses the PGlite superuser unless explicitly allowed", async () => {
    await expect(verifyRuntimeRole(db, { allowPrivileged: false })).rejects.toThrow(UnsafeRuntimeRoleError);
    await expect(verifyRuntimeRole(db, { allowPrivileged: false })).rejects.toThrow(/superuser.*owns schema objects/);
    await expect(verifyRuntimeRole(db, { allowPrivileged: true })).resolves.toBeUndefined();
  });

  describe("connected as vault_runtime", () => {
    beforeAll(async () => {
      // Irreversible for this PGlite instance: from here on it behaves like a vault_runtime login.
      await db.privileged.query("SET SESSION AUTHORIZATION vault_runtime");
      const who = await db.privileged.query("select current_user as u, session_user as s");
      expect(who.rows[0]).toEqual({ u: "vault_runtime", s: "vault_runtime" });
    });

    it("verifyRuntimeRole accepts it", async () => {
      await expect(verifyRuntimeRole(db, { allowPrivileged: false })).resolves.toBeUndefined();
    });

    it("withUser works (SET ROLE vault_app membership) and RLS scopes rows", async () => {
      const res = await db.withUser(USER_A, async (tx) => {
        const who = await tx.query("select current_user as u, session_user as s");
        expect(who.rows[0]).toEqual({ u: "vault_app", s: "vault_runtime" });
        return tx.query<{ body: string }>("select body from public.notes");
      });
      expect(res.rows).toEqual([{ body: `${CANARY} A` }]);
    });

    it("RESET ROLE inside withUser drops to vault_runtime, which can read nothing (fail closed)", async () => {
      await expect(
        db.withUser(USER_A, async (tx) => {
          await tx.query("RESET ROLE");
          return tx.query("select body from public.notes");
        }),
      ).rejects.toThrow(/permission denied/);
    });

    it.each(["select body from public.notes", "select * from public.app_meta", "select * from public.schema_migrations"])(
      "SET ROLE vault_runtime inside withUser cannot run: %s",
      async (sql) => {
        await expect(
          db.withUser(USER_A, async (tx) => {
            await tx.query("SET LOCAL ROLE vault_runtime");
            return tx.query(sql);
          }),
        ).rejects.toThrow(/permission denied/);
      },
    );

    it("the privileged path is least-privileged too: it reads nothing", async () => {
      await expect(db.privileged.query("select body from public.notes")).rejects.toThrow(/permission denied/);
    });

    it("cannot escalate to the owner/superuser role", async () => {
      await expect(
        db.withUser(USER_A, (tx) => tx.query("SET LOCAL ROLE postgres")),
      ).rejects.toThrow(/permission denied/);
    });
  });
});

describe("Supabase API roles (SEC-03)", () => {
  let db: PgliteDb;

  beforeAll(async () => {
    db = await createPgliteDb();
    // Simulate Supabase: API roles exist and receive ALL on new public objects by default.
    await db.migrationTransaction((tx) =>
      tx.exec(`
        create role anon nologin;
        create role authenticated nologin;
        grant usage on schema public to anon, authenticated;
        alter default privileges in schema public grant all on tables to anon, authenticated;
        alter default privileges in schema public grant all on sequences to anon, authenticated;
        alter default privileges in schema public grant all on functions to anon, authenticated;
      `),
    );
    await migrate(db);
    // A later user-data table, created by the migration role after 0001.
    await db.migrationTransaction((tx) => tx.exec("create table public.later_table (id int primary key);"));
  });

  afterAll(async () => {
    await db.close();
  });

  it.each(["anon", "authenticated"])("%s has no privilege on bookkeeping or later tables", async (role) => {
    const { rows } = await db.privileged.query<{ t: string; any: boolean }>(
      `select t, has_table_privilege($1, t, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') as any
         from unnest(array['public.schema_migrations', 'public.app_meta', 'public.later_table']) as t`,
      [role],
    );
    expect(rows).toEqual([
      { t: "public.schema_migrations", any: false },
      { t: "public.app_meta", any: false },
      { t: "public.later_table", any: false },
    ]);
  });

  it.each([
    ["anon", "select * from public.schema_migrations"],
    ["anon", "insert into public.schema_migrations (name, checksum) values ('0002_security_fix.sql', 'x')"],
    ["authenticated", "delete from public.schema_migrations"],
    ["anon", "select * from public.app_meta"],
    ["authenticated", "update public.app_meta set value = 'forged'"],
    ["anon", "insert into public.app_meta values ('k', 'v')"],
  ])("%s cannot run: %s", async (role, sql) => {
    await expect(
      db.privileged.transaction(async (tx) => {
        await tx.query(`SET LOCAL ROLE ${role}`);
        return tx.query(sql);
      }),
    ).rejects.toThrow(/permission denied/);
  });

  it("bookkeeping tables have RLS enabled and forced", async () => {
    const { rows } = await db.privileged.query<{ relname: string; on: boolean; forced: boolean }>(
      `select relname, relrowsecurity as on, relforcerowsecurity as forced from pg_class
        where oid in ('public.schema_migrations'::regclass, 'public.app_meta'::regclass) order by relname`,
    );
    expect(rows).toEqual([
      { relname: "app_meta", on: true, forced: true },
      { relname: "schema_migrations", on: true, forced: true },
    ]);
  });

  it("vault_app reads app_meta but cannot write it; migrations still re-run cleanly", async () => {
    const meta = await db.withAnonymous((tx) => tx.query("select value from public.app_meta where key = 'schema'"));
    expect(meta.rows).toEqual([{ value: "1" }]);
    await expect(
      db.withAnonymous((tx) => tx.query("update public.app_meta set value = 'x'")),
    ).rejects.toThrow(/permission denied/);
    const rerun = await migrate(db);
    expect(rerun.applied).toEqual([]);
    expect(rerun.alreadyApplied).toContain("0001_foundation.sql");
  });
});

describe("rowCount is normalised (CR-06)", () => {
  let db: PgliteDb;

  beforeAll(async () => {
    db = await createTestDb();
  });

  afterAll(async () => {
    await db.close();
  });

  it("SELECT → rows, DML → affected rows, DDL → 0", async () => {
    const q = db.privileged.query.bind(db.privileged);
    expect((await q("create table public.rc (x int)")).rowCount).toBe(0);
    expect((await q("insert into public.rc values (1), (2), (3)")).rowCount).toBe(3);
    expect((await q("select x from public.rc")).rowCount).toBe(3);
    expect((await q("select x from public.rc where x > 10")).rowCount).toBe(0);
    expect((await q("update public.rc set x = x + 1 where x >= 2")).rowCount).toBe(2);
    expect((await q("delete from public.rc where x = 1 returning x")).rowCount).toBe(1);
    expect((await q("select 1 union all select 2")).rowCount).toBe(2);
  });
});

/**
 * NEW-1 / NEW-2 (security re-verification 2026-11-26): the startup guard must inspect the login
 * role (`session_user`), refuse any membership other than vault_app (direct or transitive), refuse
 * privileged roles anywhere in that membership closure, and refuse a startup `role` switch.
 * Each case uses a fresh PGlite instance because SET SESSION AUTHORIZATION is sticky there.
 */
describe("runtime role guard: memberships and session_user (NEW-1, NEW-2)", () => {
  async function guardResult(setupSql: string, sessionSql: string, allowPrivileged = false): Promise<string> {
    const db = await createTestDb();
    try {
      for (const stmt of `${setupSql};${sessionSql}`.split(";").map((x) => x.trim()).filter(Boolean)) {
        await db.privileged.query(stmt);
      }
      await verifyRuntimeRole(db, { allowPrivileged });
      return "passed";
    } catch (err) {
      expect(err).toBeInstanceOf(UnsafeRuntimeRoleError);
      return (err as Error).message;
    } finally {
      await db.close();
    }
  }

  const RT = (extra: string) =>
    `create role vault_rt2 login noinherit nobypassrls; grant vault_app to vault_rt2; ${extra}`;
  const AS_RT2 = "SET SESSION AUTHORIZATION vault_rt2";

  it("baseline: a minimal login that is only a member of vault_app passes", async () => {
    expect(await guardResult(RT(""), AS_RT2)).toBe("passed");
  });

  it.each([
    ["direct member of the superuser postgres", "grant postgres to vault_rt2;", /member of.*postgres/],
    [
      "transitive member of postgres via a plain role",
      "create role mid nologin; grant postgres to mid; grant mid to vault_rt2;",
      /member of.*mid.*postgres|member of.*postgres.*mid/,
    ],
    ["member of an unprivileged extra role", "create role helper nologin; grant helper to vault_rt2;", /member of.*helper/],
    ["member of a BYPASSRLS role", "create role byp nologin bypassrls; grant byp to vault_rt2;", /byp/],
    ["member of a CREATEROLE role", "create role cr nologin createrole; grant cr to vault_rt2;", /cr\b/],
    [
      "member of a table-owner role",
      "create role own nologin; create table public.owned_x (id int); alter table public.owned_x owner to own; grant own to vault_rt2;",
      /own\b/,
    ],
    ["itself CREATEROLE", "alter role vault_rt2 createrole;", /CREATEROLE/],
    ["vault_app itself made a member of postgres", "grant postgres to vault_app;", /postgres/],
  ])("refuses a login that is %s", async (_name, extra, message) => {
    const result = await guardResult(RT(extra), AS_RT2);
    expect(result).not.toBe("passed");
    expect(result).toMatch(message);
  });

  it("allowPrivileged (dev only) never waives the session_user/current_user check", async () => {
    const result = await guardResult("", "SET ROLE vault_runtime", true);
    expect(result).toMatch(/session_user.*differs|differs.*current_user/);
  });

  it("refuses a superuser login with a startup role switch (options=-c role=vault_runtime)", async () => {
    const result = await guardResult("", "SET ROLE vault_runtime");
    expect(result).not.toBe("passed");
    expect(result).toMatch(/superuser/);
    expect(result).toMatch(/differs/);
  });

  it("refuses vault_runtime login whose current_user was switched (SET ROLE vault_app at startup)", async () => {
    const result = await guardResult("", "SET SESSION AUTHORIZATION vault_runtime; SET ROLE vault_app");
    expect(result).toMatch(/differs/);
  });

  it("vault_runtime as created by the migrations passes", async () => {
    expect(await guardResult("", "SET SESSION AUTHORIZATION vault_runtime")).toBe("passed");
  });
});
