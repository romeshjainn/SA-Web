/**
 * CSRF/origin guard, DB-backed rate limits, session lifetimes and the re-authentication window
 * (AUTH_DESIGN §3–4). Time is simulated by ageing rows through the privileged test connection.
 */
process.env.PV_TRUST_PROXY = "1";

import { setDbForTesting } from "@/core/auth/server";
import { verifier } from "@/core/auth/server/verifier";
import { createTestDb } from "@/core/data/server/testing";
import type { PgliteDb } from "@/core/data/server/pglite";
import { captureLogs, type CapturedLogs } from "@/core/logging/testing";
import { b64, envelope, freshIp, json, kdf, newAccount, reauthenticate, req, routes, sessionCookie, signupAccount } from "./helpers";

jest.setTimeout(120_000);

let db: PgliteDb;

beforeAll(async () => {
  db = await createTestDb();
  setDbForTesting(db);
});

afterAll(async () => {
  setDbForTesting(undefined);
  await db.close();
});

let logs: CapturedLogs;
beforeEach(() => {
  logs = captureLogs();
});

afterEach(() => {
  logs.restore();
  jest.restoreAllMocks();
});

const sessionIdOf = async (cookie: string): Promise<string> => {
  const res = await routes.sessions.GET(req("/api/auth/sessions", { cookie }));
  const { sessions } = await json<{ sessions: { id: string; current: boolean }[] }>(res);
  return sessions.find((s) => s.current)!.id;
};

describe("CSRF / origin guard", () => {
  const loginBody = () => ({ email: "csrf@example.test", authKey: b64(32) });

  it.each([
    ["missing x-pv-csrf", { "x-pv-csrf": null }],
    ["wrong x-pv-csrf", { "x-pv-csrf": "true" }],
    ["cross-origin Origin", { origin: "https://evil.example" }],
    ["lookalike Origin", { origin: "http://localhost:3000.evil.example" }],
    ["Origin null", { origin: "null" }],
    ["cross-site fetch metadata", { "sec-fetch-site": "cross-site" }],
    ["same-site fetch metadata", { "sec-fetch-site": "same-site" }],
    ["no Origin and no Sec-Fetch-Site", { origin: null, "sec-fetch-site": null }],
  ])("%s → 403 before any work", async (_name, headers) => {
    const spy = jest.spyOn(verifier, "derive");
    const res = await routes.login.POST(req("/api/auth/login", { body: loginBody(), headers }));
    expect(res.status).toBe(403);
    expect((await json<{ error: { code: string } }>(res)).error.code).toBe("forbidden");
    expect(spy).not.toHaveBeenCalled();
  });

  it("accepts same-origin without an Origin header when Sec-Fetch-Site is same-origin", async () => {
    const res = await routes.login.POST(req("/api/auth/login", { body: loginBody(), headers: { origin: null } }));
    expect(res.status).toBe(401);
  });

  it("guards every mutating route, including logout and session revocation", async () => {
    const { cookie } = await signupAccount();
    const h = { "x-pv-csrf": null };
    const results = await Promise.all([
      routes.logout.POST(req("/api/auth/logout", { method: "POST", cookie, headers: h })),
      routes.revokeOthers.POST(req("/api/auth/sessions/revoke-others", { method: "POST", cookie, headers: h })),
      routes.account.DELETE(req("/api/auth/account", { method: "DELETE", cookie, headers: h })),
      routes.sessionId.DELETE(req("/api/auth/sessions/x", { method: "DELETE", cookie, headers: h }), {
        params: Promise.resolve({ id: "x" }),
      }),
      routes.reauth.POST(req("/api/auth/reauth", { cookie, body: { authKey: b64(32) }, headers: h })),
      routes.password.POST(req("/api/auth/password", { cookie, body: {}, headers: h })),
      routes.signup.POST(req("/api/auth/signup", { body: newAccount(), headers: h })),
      routes.prelogin.POST(req("/api/auth/prelogin", { body: { email: "a@example.test" }, headers: h })),
      routes.recoverStart.POST(req("/api/auth/recover/start", { body: {}, headers: h })),
      routes.recoverFinish.POST(req("/api/auth/recover/finish", { body: {}, headers: h })),
    ]);
    expect(results.map((r) => r.status)).toEqual(Array(10).fill(403));
    // The session survived the forged logout.
    expect((await routes.session.GET(req("/api/auth/session", { cookie }))).status).toBe(200);
  });
});

describe("rate limits", () => {
  it("login: 10 per email per 15 min → 429 with Retry-After, checked before scrypt", async () => {
    const { account } = await signupAccount();
    for (let i = 0; i < 10; i++) {
      const r = await routes.login.POST(req("/api/auth/login", { body: { email: account.email, authKey: b64(32) } }));
      expect(r.status).toBe(401);
    }
    const spy = jest.spyOn(verifier, "derive");
    // Even the correct key is refused while limited (soft lockout; the window expires).
    const limited = await routes.login.POST(req("/api/auth/login", { body: { email: account.email, authKey: account.authKey } }));
    expect(limited.status).toBe(429);
    const retry = Number(limited.headers.get("retry-after"));
    expect(retry).toBeGreaterThanOrEqual(1);
    expect(retry).toBeLessThanOrEqual(900);
    expect((await json<{ error: { code: string } }>(limited)).error.code).toBe("rate_limited");
    expect(spy).not.toHaveBeenCalled();
    expect(sessionCookie(limited)).toBeUndefined();
  });

  it("login: 30 per IP per 15 min across different emails", async () => {
    const ip = freshIp();
    for (let i = 0; i < 30; i++) {
      const r = await routes.login.POST(req("/api/auth/login", { ip, body: { email: `spray${i}@example.test`, authKey: b64(32) } }));
      expect(r.status).toBe(401);
    }
    const spy = jest.spyOn(verifier, "derive");
    const r = await routes.login.POST(req("/api/auth/login", { ip, body: { email: "spray-x@example.test", authKey: b64(32) } }));
    expect(r.status).toBe(429);
    expect(spy).not.toHaveBeenCalled();
  });

  it("signup: 5 per IP per hour", async () => {
    const ip = freshIp();
    for (let i = 0; i < 5; i++) {
      expect((await routes.signup.POST(req("/api/auth/signup", { ip, body: newAccount() }))).status).toBe(201);
    }
    const spy = jest.spyOn(verifier, "derive");
    expect((await routes.signup.POST(req("/api/auth/signup", { ip, body: newAccount() }))).status).toBe(429);
    expect(spy).not.toHaveBeenCalled();
  });

  it("recovery: 5 per email per hour", async () => {
    const { account } = await signupAccount();
    for (let i = 0; i < 5; i++) {
      const r = await routes.recoverStart.POST(req("/api/auth/recover/start", { body: { email: account.email, recoveryAuthKey: b64(32) } }));
      expect(r.status).toBe(401);
    }
    const r = await routes.recoverStart.POST(
      req("/api/auth/recover/start", { body: { email: account.email, recoveryAuthKey: account.recoveryAuthKey } }),
    );
    expect(r.status).toBe(429);
    expect(r.headers.get("retry-after")).toMatch(/^\d+$/);
  });

  it("prelogin: 30 per IP per minute", async () => {
    const ip = freshIp();
    for (let i = 0; i < 30; i++) {
      expect((await routes.prelogin.POST(req("/api/auth/prelogin", { ip, body: { email: `p${i}@example.test` } }))).status).toBe(200);
    }
    expect((await routes.prelogin.POST(req("/api/auth/prelogin", { ip, body: { email: "p@example.test" } }))).status).toBe(429);
  });

  it("stores only keyed hashes of IPs and emails", async () => {
    const { rows } = await db.privileged.query<{ key: Uint8Array }>("select key from public.auth_rate_limits");
    expect(rows.length).toBeGreaterThan(0);
    for (const r of rows) expect(r.key.length).toBe(32);
    const dump = JSON.stringify(rows.map((r) => Buffer.from(r.key).toString("latin1")));
    expect(dump).not.toContain("example.test");
    expect(dump).not.toContain("10.");
  });

  it("auth_rate_limit_hit validates its inputs", async () => {
    await expect(
      db.withAnonymous((tx) => tx.query("select * from public.auth_rate_limit_hit($1, 0, 5)", [Buffer.alloc(32)])),
    ).rejects.toThrow(/invalid input/);
    await expect(
      db.withAnonymous((tx) => tx.query("select * from public.auth_rate_limit_hit($1, 60, 5)", [Buffer.alloc(8)])),
    ).rejects.toThrow(/invalid input/);
  });
});

describe("session lifetimes", () => {
  it("no cookie → 401 unauthorized; garbage cookie → 401", async () => {
    const none = await routes.session.GET(req("/api/auth/session"));
    expect(none.status).toBe(401);
    expect((await json<{ error: { code: string } }>(none)).error.code).toBe("unauthorized");
    expect((await routes.session.GET(req("/api/auth/session", { cookie: "pv_session=abc" }))).status).toBe(401);
    expect((await routes.session.GET(req("/api/auth/session", { cookie: `pv_session=${b64(32)}` }))).status).toBe(401);
    // Production cookie name is not accepted in dev/test (and vice versa).
    expect((await routes.session.GET(req("/api/auth/session", { cookie: `__Host-pv_session=${b64(32)}` }))).status).toBe(401);
  });

  it("idle timeout: 12 h since last seen → session_expired and purged", async () => {
    const { account, cookie } = await signupAccount();
    await db.privileged.query("update public.sessions set last_seen_at = now() - interval '11 hours 59 minutes' where user_id = $1", [
      account.userId,
    ]);
    expect((await routes.session.GET(req("/api/auth/session", { cookie }))).status).toBe(200); // slides
    await db.privileged.query("update public.sessions set last_seen_at = now() - interval '12 hours 1 second' where user_id = $1", [
      account.userId,
    ]);
    const res = await routes.session.GET(req("/api/auth/session", { cookie }));
    expect(res.status).toBe(401);
    expect((await json<{ error: { code: string } }>(res)).error.code).toBe("session_expired");
    const left = await db.privileged.query("select 1 from public.sessions where user_id = $1", [account.userId]);
    expect(left.rowCount).toBe(0);
  });

  it("sliding: last_seen_at is touched at most once a minute", async () => {
    const { account, cookie } = await signupAccount();
    await db.privileged.query("update public.sessions set last_seen_at = now() - interval '30 seconds' where user_id = $1", [account.userId]);
    const before = await db.privileged.query<{ t: Date }>("select last_seen_at as t from public.sessions where user_id = $1", [account.userId]);
    await routes.session.GET(req("/api/auth/session", { cookie }));
    const same = await db.privileged.query<{ t: Date }>("select last_seen_at as t from public.sessions where user_id = $1", [account.userId]);
    expect(same.rows[0]!.t.getTime()).toBe(before.rows[0]!.t.getTime());
    await db.privileged.query("update public.sessions set last_seen_at = now() - interval '2 minutes' where user_id = $1", [account.userId]);
    await routes.session.GET(req("/api/auth/session", { cookie }));
    const moved = await db.privileged.query<{ age: number }>(
      "select extract(epoch from now() - last_seen_at)::float as age from public.sessions where user_id = $1",
      [account.userId],
    );
    expect(moved.rows[0]!.age).toBeLessThan(5);
  });

  it("absolute timeout: 7 days regardless of activity", async () => {
    const { account, cookie } = await signupAccount();
    const abs = await db.privileged.query<{ d: number }>(
      "select extract(epoch from expires_at - created_at)::float as d from public.sessions where user_id = $1",
      [account.userId],
    );
    expect(abs.rows[0]!.d).toBeCloseTo(7 * 24 * 3600, 0);
    await db.privileged.query("update public.sessions set expires_at = now() - interval '1 second' where user_id = $1", [account.userId]);
    expect((await routes.session.GET(req("/api/auth/session", { cookie }))).status).toBe(401);
    expect((await routes.keys.GET(req("/api/vault/keys", { cookie }))).status).toBe(401);
  });

  it("a revoked session is rejected everywhere", async () => {
    const { account, cookie } = await signupAccount();
    const login = await routes.login.POST(req("/api/auth/login", { body: { email: account.email, authKey: account.authKey } }));
    const other = sessionCookie(login)!;
    const id = await sessionIdOf(other);
    const del = await routes.sessionId.DELETE(req(`/api/auth/sessions/${id}`, { method: "DELETE", cookie }), {
      params: Promise.resolve({ id }),
    });
    expect(del.status).toBe(204);
    expect(del.headers.getSetCookie()).toEqual([]); // not the current session
    expect((await routes.session.GET(req("/api/auth/session", { cookie: other }))).status).toBe(401);
    expect((await routes.keys.GET(req("/api/vault/keys", { cookie: other }))).status).toBe(401);
    expect((await routes.sessions.GET(req("/api/auth/sessions", { cookie: other }))).status).toBe(401);
    expect((await routes.session.GET(req("/api/auth/session", { cookie }))).status).toBe(200);
  });

  it("revoking the current session clears the cookie", async () => {
    const { cookie } = await signupAccount();
    const id = await sessionIdOf(cookie);
    const res = await routes.sessionId.DELETE(req(`/api/auth/sessions/${id}`, { method: "DELETE", cookie }), {
      params: Promise.resolve({ id }),
    });
    expect(res.status).toBe(204);
    expect(res.headers.getSetCookie()[0]).toMatch(/Max-Age=0/);
    expect((await routes.session.GET(req("/api/auth/session", { cookie }))).status).toBe(401);
  });
});

describe("re-authentication window", () => {
  it("wrong authKey on reauth → 401 and no window", async () => {
    const { cookie } = await signupAccount();
    const res = await reauthenticate(cookie, b64(32));
    expect(res.status).toBe(401);
    const s = await json<{ reauthValidUntil: string | null }>(await routes.session.GET(req("/api/auth/session", { cookie })));
    expect(s.reauthValidUntil).toBeNull();
  });

  it("sensitive actions require reauth within 5 minutes", async () => {
    const { account, cookie } = await signupAccount();
    const pw = () =>
      routes.password.POST(req("/api/auth/password", { cookie, body: { newKdf: kdf(), newAuthKey: b64(32), newWrapMP: envelope() } }));
    const others = () => routes.revokeOthers.POST(req("/api/auth/sessions/revoke-others", { method: "POST", cookie }));
    const del = () => routes.account.DELETE(req("/api/auth/account", { method: "DELETE", cookie }));

    for (const r of await Promise.all([pw(), others(), del()])) {
      expect(r.status).toBe(403);
      expect(r.headers.get("x-pv-reauth")).toBe("required");
    }

    expect((await reauthenticate(cookie, account.authKey)).status).toBe(200);
    const s = await json<{ reauthValidUntil: string }>(await routes.session.GET(req("/api/auth/session", { cookie })));
    expect(s.reauthValidUntil).not.toBeNull();

    // Age the reauth past 5 minutes → refused again.
    await db.privileged.query("update public.sessions set reauth_at = now() - interval '5 minutes 1 second' where user_id = $1", [
      account.userId,
    ]);
    expect((await others()).status).toBe(403);
    const s2 = await json<{ reauthValidUntil: string | null }>(await routes.session.GET(req("/api/auth/session", { cookie })));
    expect(s2.reauthValidUntil).toBeNull();

    // Fresh (4 min) → allowed.
    await db.privileged.query("update public.sessions set reauth_at = now() - interval '4 minutes' where user_id = $1", [account.userId]);
    const ok = await others();
    expect(ok.status).toBe(200);
    expect(await json(ok)).toEqual({ revokedSessions: 0 });
  });

  it("revoke-others keeps the current session and revokes the rest", async () => {
    const { account, cookie } = await signupAccount();
    const extra = await Promise.all(
      [0, 1].map(async () =>
        sessionCookie(await routes.login.POST(req("/api/auth/login", { body: { email: account.email, authKey: account.authKey } })))!,
      ),
    );
    expect((await reauthenticate(cookie, account.authKey)).status).toBe(200);
    const res = await routes.revokeOthers.POST(req("/api/auth/sessions/revoke-others", { method: "POST", cookie }));
    expect(await json(res)).toEqual({ revokedSessions: 2 });
    for (const c of extra) expect((await routes.session.GET(req("/api/auth/session", { cookie: c }))).status).toBe(401);
    const list = await json<{ sessions: { current: boolean; label: string }[] }>(
      await routes.sessions.GET(req("/api/auth/sessions", { cookie })),
    );
    expect(list.sessions).toHaveLength(1);
    expect(list.sessions[0]).toMatchObject({ current: true, label: "Chrome on Windows" });
  });

  it("reauth is rate limited per user (10 / 15 min)", async () => {
    const { account, cookie } = await signupAccount();
    for (let i = 0; i < 10; i++) expect((await reauthenticate(cookie, b64(32))).status).toBe(401);
    expect((await reauthenticate(cookie, account.authKey)).status).toBe(429);
  });
});
