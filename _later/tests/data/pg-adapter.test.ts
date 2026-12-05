/**
 * The pg adapter cannot be integration-tested here (no Postgres server, ADR-0002). These tests
 * exercise it at the pg boundary with a recording fake pool: SQL sequence, parameter binding,
 * rollback/release semantics and pool configuration. RLS behaviour itself is proven on PGlite.
 */
import path from "node:path";
import {
  createPgDbFromPool,
  resolvePgPoolConfig,
  SESSION_HYGIENE_SQL,
  stripSslParams,
  UnsafeRuntimeRoleError,
  verifyRuntimeRole,
} from "@/core/data/server/pg";
import type { PgClientLike, PgPoolLike } from "@/core/data/server/pg";
import { InvalidUserIdError } from "@/core/data/server/session";
import { createDbFromEnv, resolveDbPlan } from "@/core/data/server/factory";

const USER = "aaaaaaaa-0000-4000-8000-00000000000a";

type Call = { text: string; values?: unknown[]; queryMode?: string };

function fakePool(opts: { failOn?: RegExp; failRollback?: boolean; rows?: unknown[] } = {}) {
  const calls: Call[] = [];
  const releases: Array<boolean | Error | undefined> = [];
  let ended = false;
  const client: PgClientLike = {
    async query(config) {
      const call: Call = typeof config === "string" ? { text: config } : (config as Call);
      calls.push(call);
      if (opts.failRollback && call.text === "ROLLBACK") throw new Error("connection lost");
      if (opts.failOn?.test(call.text)) throw new Error("query failed");
      const rows = opts.rows ?? [{ ok: 1 }];
      return { rows, rowCount: rows.length };
    },
    release(destroy) {
      releases.push(destroy);
    },
  };
  const pool: PgPoolLike = {
    connect: async () => client,
    end: async () => {
      ended = true;
    },
  };
  return { pool, calls, releases, isEnded: () => ended };
}

describe("pg adapter (fake pool at the pg boundary)", () => {
  it("withUser runs BEGIN, SET LOCAL ROLE, search_path, set_config, fn, COMMIT, session reset in order", async () => {
    const f = fakePool();
    const db = createPgDbFromPool(f.pool);
    const res = await db.withUser(USER.toUpperCase(), (tx) => tx.query("select * from notes where id = $1", [7]));
    expect(res).toEqual({ rows: [{ ok: 1 }], rowCount: 1 });
    expect(f.calls.map((c) => c.text)).toEqual([
      "BEGIN",
      "SET LOCAL ROLE vault_app",
      "SET LOCAL search_path = pg_catalog, public, pg_temp",
      "select set_config('app.user_id', $1, true)",
      "select * from notes where id = $1",
      "COMMIT",
      SESSION_HYGIENE_SQL,
    ]);
    expect(f.calls[3]?.values).toEqual([USER]); // canonicalised lower-case, bound as a parameter
    expect(f.calls[4]).toMatchObject({ values: [7], queryMode: "extended" });
    expect(f.releases).toEqual([false]);
  });

  it("SEC-04: session hygiene resets role, settings, temp objects and locks without deallocating", () => {
    for (const stmt of ["SET SESSION AUTHORIZATION DEFAULT", "RESET ROLE", "RESET ALL", "DISCARD TEMP", "pg_advisory_unlock_all", "UNLISTEN *"]) {
      expect(SESSION_HYGIENE_SQL).toContain(stmt);
    }
    expect(SESSION_HYGIENE_SQL).not.toMatch(/DEALLOCATE|DISCARD ALL/);
  });

  it("SEC-04: destroys the client instead of pooling it when the session reset fails", async () => {
    const f = fakePool({ failOn: /RESET ALL/ });
    await expect(createPgDbFromPool(f.pool).withUser(USER, (tx) => tx.query("select 1"))).resolves.toBeDefined();
    expect(f.releases[0]).toBeInstanceOf(Error);
  });

  it("withAnonymous binds an empty user id", async () => {
    const f = fakePool();
    await createPgDbFromPool(f.pool).withAnonymous((tx) => tx.query("select 1"));
    expect(f.calls[3]?.values).toEqual([""]);
  });

  it("SEC-02: the Db exposes no top-level query/transaction; privileged access is explicit", async () => {
    const f = fakePool();
    const db = createPgDbFromPool(f.pool);
    expect(Object.keys(db).sort()).toEqual(["close", "driver", "migrationTransaction", "privileged", "withAnonymous", "withUser"]);
    expect("query" in db).toBe(false);
    expect("transaction" in db).toBe(false);
    await db.privileged.query("select 1");
    expect(f.calls.map((c) => c.text)).toEqual(["BEGIN", "select 1", "COMMIT", SESSION_HYGIENE_SQL]);
  });

  it("rejects an invalid user id before checking out a connection", async () => {
    const f = fakePool();
    const connect = jest.spyOn(f.pool, "connect");
    await expect(createPgDbFromPool(f.pool).withUser("x' or 1=1", async () => 1)).rejects.toBeInstanceOf(
      InvalidUserIdError,
    );
    expect(connect).not.toHaveBeenCalled();
  });

  it("rolls back and releases the client when fn throws", async () => {
    const f = fakePool();
    await expect(
      createPgDbFromPool(f.pool).withUser(USER, async () => {
        throw new Error("boom");
      }),
    ).rejects.toThrow("boom");
    expect(f.calls.map((c) => c.text).slice(-2)).toEqual(["ROLLBACK", SESSION_HYGIENE_SQL]);
    expect(f.releases).toEqual([false]);
  });

  it("destroys the client if ROLLBACK itself fails", async () => {
    const f = fakePool({ failOn: /notes/, failRollback: true });
    await expect(
      createPgDbFromPool(f.pool).withUser(USER, (tx) => tx.query("select * from notes")),
    ).rejects.toThrow("query failed");
    expect(f.releases[0]).toBeInstanceOf(Error);
  });

  it("migration exec uses the simple protocol for multi-statement scripts", async () => {
    const f = fakePool();
    await createPgDbFromPool(f.pool).migrationTransaction((tx) => tx.exec("select 1; select 2;"));
    expect(f.calls).toEqual([
      { text: "BEGIN" },
      { text: "select 1; select 2;" },
      { text: "COMMIT" },
      { text: SESSION_HYGIENE_SQL },
    ]);
  });

  it("close ends the pool", async () => {
    const f = fakePool();
    await createPgDbFromPool(f.pool).close();
    expect(f.isEnded()).toBe(true);
  });
});

describe("pg pool configuration", () => {
  const url = "postgres://app:CANARY-SECRET-7f3a@db.example.test:5432/vault";

  it("defaults to verified TLS and a bounded statement timeout", () => {
    const cfg = resolvePgPoolConfig({ connectionString: url });
    expect(cfg.ssl).toEqual({ rejectUnauthorized: true });
    expect(cfg.statement_timeout).toBe(10_000);
    expect(cfg.max).toBe(10);
  });

  it("strips sslmode from the URL so it cannot override the explicit TLS policy", () => {
    const stripped = stripSslParams(`${url}?sslmode=disable&application_name=x&SSLROOTCERT=/x`);
    expect(stripped).not.toMatch(/ssl/i);
    expect(stripped).toContain("application_name=x");
  });

  it("refuses plaintext and unverified TLS in production, and invalid settings", () => {
    expect(() => resolvePgPoolConfig({ connectionString: url, ssl: "disable", nodeEnv: "production" })).toThrow();
    expect(() => resolvePgPoolConfig({ connectionString: url, ssl: "no-verify", nodeEnv: "production" })).toThrow(
      /no-verify.*production/,
    );
    expect(resolvePgPoolConfig({ connectionString: url, ssl: "no-verify", nodeEnv: "development" }).ssl).toEqual({
      rejectUnauthorized: false,
    });
    expect(resolvePgPoolConfig({ connectionString: url, ssl: "disable", nodeEnv: "development" }).ssl).toBe(false);
    expect(() => resolvePgPoolConfig({ connectionString: url, ssl: "fasle" as never })).toThrow();
    expect(() => resolvePgPoolConfig({ connectionString: url, statementTimeoutMs: 0 })).toThrow();
    expect(() => resolvePgPoolConfig({ connectionString: url, statementTimeoutMs: Number.NaN })).toThrow();
  });

  it("config errors never include the connection string", () => {
    try {
      resolvePgPoolConfig({ connectionString: url, statementTimeoutMs: -1 });
    } catch (err) {
      expect(String(err)).not.toContain("CANARY-SECRET-7f3a");
    }
  });
});

describe("verifyRuntimeRole (SEC-01)", () => {
  const row = {
    login_role: "vault_runtime",
    active_role: "vault_runtime",
    is_super: false,
    bypass_rls: false,
    create_role: false,
    owns_objects: false,
    app_member: true,
    other_roles: null,
    privileged_roles: null,
  };

  it("accepts a non-owner member of vault_app", async () => {
    const f = fakePool({ rows: [row] });
    await expect(verifyRuntimeRole(createPgDbFromPool(f.pool), { allowPrivileged: false })).resolves.toBeUndefined();
    expect(f.calls[1]?.values).toEqual(["vault_app"]);
  });

  it.each([
    [{ is_super: true }, /superuser/],
    [{ bypass_rls: true }, /BYPASSRLS/],
    [{ owns_objects: true }, /owns schema objects/],
    [{ app_member: false }, /not a member of vault_app/],
    [{ create_role: true }, /CREATEROLE/],
    [{ other_roles: ["postgres"] }, /member of roles other than vault_app: postgres/],
    [{ privileged_roles: ["vault_app"] }, /privileged roles: vault_app/],
    [{ active_role: "vault_app" }, /session_user .* differs from current_user/],
  ])("refuses %p", async (patch, message) => {
    const f = fakePool({ rows: [{ ...row, ...patch }] });
    await expect(verifyRuntimeRole(createPgDbFromPool(f.pool), { allowPrivileged: false })).rejects.toThrow(message);
  });

  it("PV_ALLOW_PRIVILEGED_RUNTIME waives only the privilege checks", async () => {
    const owner = fakePool({ rows: [{ ...row, owns_objects: true, bypass_rls: true }] });
    await expect(verifyRuntimeRole(createPgDbFromPool(owner.pool), { allowPrivileged: true })).resolves.toBeUndefined();
    const nonMember = fakePool({ rows: [{ ...row, app_member: false }] });
    await expect(verifyRuntimeRole(createPgDbFromPool(nonMember.pool), { allowPrivileged: true })).rejects.toThrow(
      UnsafeRuntimeRoleError,
    );
    const switched = fakePool({ rows: [{ ...row, login_role: "postgres", active_role: "vault_runtime" }] });
    await expect(verifyRuntimeRole(createPgDbFromPool(switched.pool), { allowPrivileged: true })).rejects.toThrow(
      /differs/,
    );
  });
});

describe("env → db plan (SEC-07, CR-02, SEC-01, SEC-08)", () => {
  const cwd = path.resolve("/srv/app");
  const RUNTIME_URL = "postgres://vault_runtime:CANARY-SECRET-7f3a@db.example.test:5432/vault";
  const OWNER_URL = "postgres://owner:CANARY-SECRET-7f3a@db.example.test:5432/vault";

  it("refuses pglite in production unless PV_ALLOW_PGLITE_IN_PROD=1 (E2E escape hatch)", () => {
    expect(() => resolveDbPlan({ NODE_ENV: "production", PV_DB_DRIVER: "pglite" }, cwd)).toThrow(/must be pg in production/);
    expect(() => resolveDbPlan({ NODE_ENV: "production", PV_DB_DRIVER: "pglite-memory" }, cwd)).toThrow();
    expect(resolveDbPlan({ NODE_ENV: "production", PV_DB_DRIVER: "pglite-memory", PV_ALLOW_PGLITE_IN_PROD: "1" }, cwd)).toEqual({
      driver: "pglite-memory",
      autoMigrate: true,
    });
  });

  it("requires a driver in production and rejects unknown drivers", () => {
    expect(() => resolveDbPlan({ NODE_ENV: "production" }, cwd)).toThrow(/PV_DB_DRIVER: is required/);
    expect(() => resolveDbPlan({ PV_DB_DRIVER: "sqlite" }, cwd)).toThrow(/PV_DB_DRIVER/);
    expect(resolveDbPlan({ NODE_ENV: "development" }, cwd)).toEqual({
      driver: "pglite",
      dataDir: path.resolve(cwd, ".data/pglite"),
      autoMigrate: true,
    });
  });

  it("pg runtime uses DATABASE_URL, never auto-migrates and verifies the role", () => {
    const plan = resolveDbPlan({ NODE_ENV: "production", PV_DB_DRIVER: "pg", DATABASE_URL: RUNTIME_URL, DATABASE_MIGRATION_URL: OWNER_URL }, cwd);
    expect(plan).toMatchObject({ driver: "pg", autoMigrate: false, verifyRuntimeRole: { allowPrivileged: false } });
    expect(plan.driver === "pg" && plan.pg.connectionString).toBe(RUNTIME_URL);
  });

  it("pg migration uses DATABASE_MIGRATION_URL (required) and skips the runtime-role check", () => {
    const env = { NODE_ENV: "production", PV_DB_DRIVER: "pg", DATABASE_URL: RUNTIME_URL, DATABASE_MIGRATION_URL: OWNER_URL };
    const plan = resolveDbPlan(env, cwd, "migration");
    expect(plan).toMatchObject({ driver: "pg", autoMigrate: false, verifyRuntimeRole: false });
    expect(plan.driver === "pg" && plan.pg.connectionString).toBe(OWNER_URL);
    expect(() => resolveDbPlan({ ...env, DATABASE_MIGRATION_URL: undefined }, cwd, "migration")).toThrow(
      /DATABASE_MIGRATION_URL is required/,
    );
    expect(() => resolveDbPlan({ ...env, DATABASE_MIGRATION_URL: "mysql://x@y/z" }, cwd, "migration")).toThrow(
      /DATABASE_MIGRATION_URL: must be a postgres/,
    );
  });

  it("PV_ALLOW_PRIVILEGED_RUNTIME=1 is refused in production and must be 0/1", () => {
    const env = { PV_DB_DRIVER: "pg", DATABASE_URL: RUNTIME_URL };
    expect(resolveDbPlan({ ...env, NODE_ENV: "development", PV_ALLOW_PRIVILEGED_RUNTIME: "1" }, cwd)).toMatchObject({
      verifyRuntimeRole: { allowPrivileged: true },
    });
    expect(() => resolveDbPlan({ ...env, NODE_ENV: "production", PV_ALLOW_PRIVILEGED_RUNTIME: "1" }, cwd)).toThrow(
      /not allowed when NODE_ENV=production/,
    );
    expect(() => resolveDbPlan({ ...env, PV_ALLOW_PRIVILEGED_RUNTIME: "true" }, cwd)).toThrow(/0 or 1/);
  });

  it("refuses PV_DB_SSL=no-verify in production at pool creation", async () => {
    await expect(
      createDbFromEnv({ NODE_ENV: "production", PV_DB_DRIVER: "pg", DATABASE_URL: RUNTIME_URL, PV_DB_SSL: "no-verify" }, cwd),
    ).rejects.toThrow(/no-verify.*production/);
  });

  it("config errors never include connection strings", () => {
    try {
      resolveDbPlan({ PV_DB_DRIVER: "pg", DATABASE_URL: "http://u:CANARY-SECRET-7f3a@h/x" }, cwd);
      throw new Error("expected a throw");
    } catch (err) {
      expect(String(err)).toMatch(/DATABASE_URL/);
      expect(String(err)).not.toContain("CANARY-SECRET-7f3a");
    }
  });
});
