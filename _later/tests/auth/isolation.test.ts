/**
 * Two-user isolation for the auth tables (RLS + column grants) and the Route Handlers.
 * Synthetic data only.
 */
process.env.PV_TRUST_PROXY = "1";

import { setDbForTesting } from "@/core/auth/server";
import { createTestDb } from "@/core/data/server/testing";
import type { PgliteDb } from "@/core/data/server/pglite";
import { captureLogs, type CapturedLogs } from "@/core/logging/testing";
import { json, req, routes, signupAccount, type Account } from "./helpers";

jest.setTimeout(120_000);

let db: PgliteDb;
let logs: CapturedLogs;
let A: { account: Account; cookie: string };
let B: { account: Account; cookie: string };

beforeAll(async () => {
  db = await createTestDb();
  setDbForTesting(db);
  logs = captureLogs();
  A = await signupAccount();
  B = await signupAccount();
});

afterAll(async () => {
  logs.restore();
  setDbForTesting(undefined);
  await db.close();
});

const sessionsOf = async (cookie: string) =>
  (await json<{ sessions: { id: string; current: boolean }[] }>(await routes.sessions.GET(req("/api/auth/sessions", { cookie })))).sessions;

describe("route-level isolation", () => {
  it("each user sees only their own keys and sessions", async () => {
    expect(await json(await routes.keys.GET(req("/api/vault/keys", { cookie: A.cookie })))).toMatchObject({ wrapMP: A.account.wrapMP });
    expect(await json(await routes.keys.GET(req("/api/vault/keys", { cookie: B.cookie })))).toMatchObject({ wrapMP: B.account.wrapMP });
    const aIds = (await sessionsOf(A.cookie)).map((s) => s.id);
    const bIds = (await sessionsOf(B.cookie)).map((s) => s.id);
    expect(aIds).toHaveLength(1);
    expect(bIds).toHaveLength(1);
    expect(aIds).not.toEqual(bIds);
  });

  it("user A cannot revoke user B's session (404, B unaffected)", async () => {
    const [bSession] = await sessionsOf(B.cookie);
    const res = await routes.sessionId.DELETE(req(`/api/auth/sessions/${bSession!.id}`, { method: "DELETE", cookie: A.cookie }), {
      params: Promise.resolve({ id: bSession!.id }),
    });
    expect(res.status).toBe(404);
    expect((await routes.session.GET(req("/api/auth/session", { cookie: B.cookie }))).status).toBe(200);
    const bad = await routes.sessionId.DELETE(req("/api/auth/sessions/not-a-uuid", { method: "DELETE", cookie: A.cookie }), {
      params: Promise.resolve({ id: "not-a-uuid" }),
    });
    expect(bad.status).toBe(404);
  });
});

describe("RLS and grants (vault_app)", () => {
  it("withUser(A) sees only A's users and sessions rows", async () => {
    const res = await db.withUser(A.account.userId, async (tx) => ({
      users: (await tx.query<{ id: string }>("select id from public.users")).rows.map((r) => r.id),
      sessions: (await tx.query<{ user_id: string }>("select user_id from public.sessions")).rows.map((r) => r.user_id),
    }));
    expect(res.users).toEqual([A.account.userId]);
    expect(new Set(res.sessions)).toEqual(new Set([A.account.userId]));
  });

  it("withUser(A) cannot update or delete B's rows", async () => {
    const r = await db.withUser(A.account.userId, async (tx) => ({
      upd: (await tx.query("update public.users set wrap_mp = wrap_mp where id = $1", [B.account.userId])).rowCount,
      rev: (await tx.query("update public.sessions set revoked_at = now() where user_id = $1", [B.account.userId])).rowCount,
      del: (await tx.query("delete from public.users where id = $1", [B.account.userId])).rowCount,
    }));
    expect(r).toEqual({ upd: 0, rev: 0, del: 0 });
  });

  it("anonymous vault_app sees no users or sessions", async () => {
    const r = await db.withAnonymous(async (tx) => ({
      u: (await tx.query("select id from public.users")).rowCount,
      s: (await tx.query("select id from public.sessions")).rowCount,
    }));
    expect(r).toEqual({ u: 0, s: 0 });
  });

  it.each([
    "select token_hash from public.sessions",
    "select recovery_hash from public.users",
    "select recovery_salt from public.users",
    "select * from public.auth_rate_limits",
    "select * from public.recovery_tokens",
    "select * from public.app_secrets",
    "insert into public.sessions (user_id, token_hash, expires_at) values (public.app_current_user_id(), '\\x00', now())",
    "update public.users set email = 'x@example.test'",
    "update public.users set key_version = 9",
    "update public.users set recovery_hash = '\\x00'",
    "update public.sessions set expires_at = now() + interval '1 year'",
    "update public.sessions set user_id = gen_random_uuid()",
    "delete from public.sessions",
  ])("vault_app (as A) cannot: %s", async (sql) => {
    await expect(db.withUser(A.account.userId, (tx) => tx.query(sql))).rejects.toThrow(/permission denied/);
  });

  it("all auth tables have RLS enabled and forced; definer functions have a fixed search_path and no PUBLIC execute", async () => {
    const t = await db.privileged.query<{ relname: string; on: boolean; forced: boolean }>(
      `select relname, relrowsecurity as on, relforcerowsecurity as forced from pg_class
        where relnamespace = 'public'::regnamespace and relname = any($1) order by relname`,
      [["users", "sessions", "auth_rate_limits", "recovery_tokens", "app_secrets"]],
    );
    expect(t.rows).toHaveLength(5);
    for (const r of t.rows) expect(r).toMatchObject({ on: true, forced: true });

    const f = await db.privileged.query<{ proname: string; secdef: boolean; config: string[] | null; pub: boolean; app: boolean; rt: boolean }>(
      `select p.proname, p.prosecdef as secdef, p.proconfig as config,
              has_function_privilege('public', p.oid, 'EXECUTE') as pub,
              has_function_privilege('vault_app', p.oid, 'EXECUTE') as app,
              has_function_privilege('vault_runtime', p.oid, 'EXECUTE') as rt
         from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'auth\\_%' order by p.proname`,
    );
    expect(f.rows.map((r) => r.proname)).toEqual([
      "auth_create_session",
      "auth_login_material",
      "auth_prelogin_material",
      "auth_rate_limit_hit",
      "auth_recovery_finish",
      "auth_recovery_issue",
      "auth_recovery_material",
      "auth_resolve_session",
      "auth_signup",
    ]);
    for (const r of f.rows) {
      // vault_runtime reaches them only through SET ROLE vault_app (it is NOINHERIT).
      expect(r).toMatchObject({ secdef: true, pub: false, app: true, rt: false });
      expect(r.config).toEqual(["search_path=pg_catalog, public"]);
    }
  });
});
