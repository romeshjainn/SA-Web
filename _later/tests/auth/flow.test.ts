/**
 * End-to-end account authentication through the real Route Handlers on a migrated PGlite
 * (AUTH_DESIGN §2). Synthetic data only.
 */
process.env.PV_TRUST_PROXY = "1";

import { setDbForTesting } from "@/core/auth/server";
import { createTestDb } from "@/core/data/server/testing";
import type { PgliteDb } from "@/core/data/server/pglite";
import { captureLogs, type CapturedLogs } from "@/core/logging/testing";
import { b64, CANARY, envelope, json, kdf, newAccount, reauthenticate, req, routes, sessionCookie, signupAccount } from "./helpers";

jest.setTimeout(120_000);

let db: PgliteDb;
let logs: CapturedLogs;

beforeAll(async () => {
  db = await createTestDb();
  setDbForTesting(db);
});

afterAll(async () => {
  setDbForTesting(undefined);
  await db.close();
});

beforeEach(() => {
  logs = captureLogs();
});

afterEach(() => {
  logs.restore();
});

describe("full account lifecycle", () => {
  it("signup → login → session → keys → reauth → password → recover → logout → delete", async () => {
    const a = newAccount("flow");
    const collected: string[] = [];

    // Sign-up: 201, session cookie.
    const signup = await routes.signup.POST(req("/api/auth/signup", { body: a }));
    expect(signup.status).toBe(201);
    expect(await json(signup)).toEqual({ userId: a.userId });
    const signupCookie = sessionCookie(signup);
    expect(signupCookie).toMatch(/^pv_session=[A-Za-z0-9_-]{43}$/);
    expect(signup.headers.get("cache-control")).toBe("no-store");

    // Pre-login returns the stored kdf (canonical order).
    const pre = await routes.prelogin.POST(req("/api/auth/prelogin", { body: { email: a.email.toUpperCase() } }));
    expect(pre.status).toBe(200);
    expect(await json(pre)).toEqual({ kdf: a.kdf });

    // Login with the right authKey.
    const login = await routes.login.POST(req("/api/auth/login", { body: { email: ` ${a.email} `, authKey: a.authKey } }));
    expect(login.status).toBe(200);
    expect(await json(login)).toEqual({ userId: a.userId, kdf: a.kdf, wrapMP: a.wrapMP, keyVersion: 1 });
    const cookie = sessionCookie(login)!;
    expect(cookie).toBeDefined();
    expect(cookie).not.toBe(signupCookie);

    // Session info.
    const session = await routes.session.GET(req("/api/auth/session", { cookie }));
    expect(session.status).toBe(200);
    const s = await json<{ userId: string; email: string; expiresAt: string; reauthValidUntil: string | null }>(session);
    expect(s).toMatchObject({ userId: a.userId, email: a.email, reauthValidUntil: null });
    expect(Date.parse(s.expiresAt) - Date.now()).toBeGreaterThan(11 * 3600 * 1000);

    // Vault keys for unlock.
    const keys = await routes.keys.GET(req("/api/vault/keys", { cookie }));
    expect(keys.status).toBe(200);
    expect(await json(keys)).toEqual({ kdf: a.kdf, wrapMP: a.wrapMP, keyVersion: 1 });

    // Password change needs a fresh re-authentication.
    const newKdf = kdf({ t: 4 });
    const newAuthKey = b64(32);
    const newWrapMP = envelope();
    const pwBody = { newKdf, newAuthKey, newWrapMP };
    const denied = await routes.password.POST(req("/api/auth/password", { cookie, body: pwBody }));
    expect(denied.status).toBe(403);
    expect(denied.headers.get("x-pv-reauth")).toBe("required");

    const re = await reauthenticate(cookie, a.authKey);
    expect(re.status).toBe(200);
    const { reauthValidUntil } = await json<{ reauthValidUntil: string }>(re);
    expect(Date.parse(reauthValidUntil) - Date.now()).toBeGreaterThan(4 * 60 * 1000);

    const pw = await routes.password.POST(req("/api/auth/password", { cookie, body: pwBody }));
    expect(pw.status).toBe(200);
    expect(await json(pw)).toEqual({ revokedSessions: 1 }); // the sign-up session
    expect((await routes.session.GET(req("/api/auth/session", { cookie: signupCookie }))).status).toBe(401);
    expect((await routes.session.GET(req("/api/auth/session", { cookie }))).status).toBe(200);

    // Old key no longer works, new key does.
    expect((await routes.login.POST(req("/api/auth/login", { body: { email: a.email, authKey: a.authKey } }))).status).toBe(401);
    const login2 = await routes.login.POST(req("/api/auth/login", { body: { email: a.email, authKey: newAuthKey } }));
    expect(login2.status).toBe(200);
    expect(await json(login2)).toMatchObject({ kdf: newKdf, wrapMP: newWrapMP });

    // Recovery: start returns wrapRK + a token; finish replaces everything and revokes all sessions.
    const start = await routes.recoverStart.POST(
      req("/api/auth/recover/start", { body: { email: a.email, recoveryAuthKey: a.recoveryAuthKey } }),
    );
    expect(start.status).toBe(200);
    const st = await json<{ recoveryToken: string; userId: string; wrapRK: unknown; keyVersion: number }>(start);
    expect(st).toMatchObject({ userId: a.userId, wrapRK: a.wrapRK, keyVersion: 1 });
    expect(st.recoveryToken).toMatch(/^[A-Za-z0-9_-]{43}$/);
    collected.push(st.recoveryToken);

    const fin = {
      recoveryToken: st.recoveryToken,
      newKdf: kdf(),
      newAuthKey: b64(32),
      newWrapMP: envelope(),
      newRecoveryAuthKey: b64(32),
      newWrapRK: envelope(),
    };
    const finish = await routes.recoverFinish.POST(req("/api/auth/recover/finish", { body: fin }));
    expect(finish.status).toBe(200);
    expect(await json(finish)).toEqual({ userId: a.userId });
    const recoveredCookie = sessionCookie(finish)!;
    expect(recoveredCookie).toBeDefined();

    // All earlier sessions revoked; token single-use; old recovery key consumed.
    expect((await routes.session.GET(req("/api/auth/session", { cookie }))).status).toBe(401);
    expect((await routes.recoverFinish.POST(req("/api/auth/recover/finish", { body: fin }))).status).toBe(401);
    expect(
      (await routes.recoverStart.POST(req("/api/auth/recover/start", { body: { email: a.email, recoveryAuthKey: a.recoveryAuthKey } })))
        .status,
    ).toBe(401);
    const keys2 = await routes.keys.GET(req("/api/vault/keys", { cookie: recoveredCookie }));
    expect(await json(keys2)).toEqual({ kdf: fin.newKdf, wrapMP: fin.newWrapMP, keyVersion: 1 });
    expect((await routes.login.POST(req("/api/auth/login", { body: { email: a.email, authKey: fin.newAuthKey } }))).status).toBe(200);

    // Logout revokes the session and clears the cookie.
    const out = await routes.logout.POST(req("/api/auth/logout", { method: "POST", cookie: recoveredCookie }));
    expect(out.status).toBe(204);
    expect(out.headers.getSetCookie()[0]).toMatch(/^pv_session=; Path=\/; Max-Age=0; HttpOnly; SameSite=Strict$/);
    expect((await routes.session.GET(req("/api/auth/session", { cookie: recoveredCookie }))).status).toBe(401);

    // Delete account (requires reauth) cascades sessions.
    const login3 = await routes.login.POST(req("/api/auth/login", { body: { email: a.email, authKey: fin.newAuthKey } }));
    const c3 = sessionCookie(login3)!;
    expect((await routes.account.DELETE(req("/api/auth/account", { method: "DELETE", cookie: c3 }))).status).toBe(403);
    expect((await reauthenticate(c3, fin.newAuthKey)).status).toBe(200);
    const del = await routes.account.DELETE(req("/api/auth/account", { method: "DELETE", cookie: c3 }));
    expect(del.status).toBe(204);
    const left = await db.privileged.query(
      "select (select count(*) from public.users where id = $1)::int as u, (select count(*) from public.sessions where user_id = $1)::int as s, (select count(*) from public.recovery_tokens where user_id = $1)::int as t",
      [a.userId],
    );
    expect(left.rows[0]).toEqual({ u: 0, s: 0, t: 0 });
    expect((await routes.login.POST(req("/api/auth/login", { body: { email: a.email, authKey: fin.newAuthKey } }))).status).toBe(401);

    // Canary scan: no keys, tokens or the email in any log line.
    const text = logs.text();
    for (const secret of [a.authKey, a.recoveryAuthKey, newAuthKey, fin.newAuthKey, fin.newRecoveryAuthKey, a.email, ...collected]) {
      expect(text).not.toContain(secret);
    }
    expect(text).toContain("auth.signup");
  });
});

describe("credentials and enumeration resistance", () => {
  it("wrong authKey and unknown email give the identical generic 401", async () => {
    const { account } = await signupAccount();
    const wrong = await routes.login.POST(req("/api/auth/login", { body: { email: account.email, authKey: b64(32) } }));
    const unknown = await routes.login.POST(
      req("/api/auth/login", { body: { email: "nobody.here@example.test", authKey: b64(32) } }),
    );
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    const wb = await wrong.text();
    expect(await unknown.text()).toBe(wb);
    expect(wb).toBe(JSON.stringify({ error: { code: "unauthorized", message: "Email or master password is incorrect." } }));
    expect(wrong.headers.getSetCookie()).toEqual([]);
  });

  it("prelogin: unknown emails get deterministic fake params with the same shape", async () => {
    const { account } = await signupAccount();
    const known = await json<{ kdf: Record<string, unknown> }>(
      await routes.prelogin.POST(req("/api/auth/prelogin", { body: { email: account.email } })),
    );
    const u1 = await json<{ kdf: Record<string, unknown> }>(
      await routes.prelogin.POST(req("/api/auth/prelogin", { body: { email: "ghost@example.test" } })),
    );
    const u2 = await json<{ kdf: Record<string, unknown> }>(
      await routes.prelogin.POST(req("/api/auth/prelogin", { body: { email: "GHOST@example.test" } })),
    );
    const u3 = await json<{ kdf: Record<string, unknown> }>(
      await routes.prelogin.POST(req("/api/auth/prelogin", { body: { email: "ghost2@example.test" } })),
    );
    expect(Object.keys(u1.kdf)).toEqual(Object.keys(known.kdf));
    expect(u1.kdf).toEqual({ ...known.kdf, salt: u1.kdf.salt });
    expect(u1.kdf.salt).toMatch(/^[A-Za-z0-9_-]{22}$/);
    expect(u2).toEqual(u1);
    expect(u3.kdf.salt).not.toEqual(u1.kdf.salt);
  });

  it("login timing for unknown email vs wrong key is comparable (scrypt on both paths)", async () => {
    const { account } = await signupAccount();
    const time = async (email: string) => {
      const t0 = performance.now();
      const res = await routes.login.POST(req("/api/auth/login", { body: { email, authKey: b64(32) } }));
      expect(res.status).toBe(401);
      return performance.now() - t0;
    };
    const known: number[] = [];
    const unknown: number[] = [];
    for (let i = 0; i < 5; i++) {
      known.push(await time(account.email));
      unknown.push(await time(`missing${i}@example.test`));
    }
    const median = (xs: number[]) => [...xs].sort((x, y) => x - y)[Math.floor(xs.length / 2)]!;
    const ratio = median(unknown) / median(known);
    expect(ratio).toBeGreaterThan(0.5);
    expect(ratio).toBeLessThan(2);
  });

  it("signup with a taken email is a 409 that does not echo input", async () => {
    const { account } = await signupAccount();
    const again = newAccount();
    again.email = account.email;
    const res = await routes.signup.POST(req("/api/auth/signup", { body: again }));
    expect(res.status).toBe(409);
    const text = await res.text();
    expect(text).not.toContain(account.email);
    expect(text).not.toContain(again.authKey);
  });
});

describe("validation", () => {
  it("rejects KDF params below the floor and unknown fields without echoing values", async () => {
    for (const bad of [kdf({ m: 47103 }), kdf({ t: 1 }), kdf({ p: 5 }), kdf({ p: 0 }), kdf({ alg: "pbkdf2" }), kdf({ salt: b64(8) })]) {
      const a = { ...newAccount(), kdf: bad };
      const res = await routes.signup.POST(req("/api/auth/signup", { body: a }));
      expect(res.status).toBe(400);
      expect(await res.text()).not.toContain(a.authKey);
    }
    const extra = { ...newAccount(), masterPassword: `${CANARY}-pw` };
    const res = await routes.signup.POST(req("/api/auth/signup", { body: extra }));
    expect(res.status).toBe(400);
    expect(await res.text()).not.toContain(CANARY);
  });

  it("rejects malformed keys and envelopes", async () => {
    const cases = [
      { ...newAccount(), authKey: b64(31) },
      { ...newAccount(), authKey: `${b64(32)}=` },
      { ...newAccount(), wrapMP: { ...envelope(), alg: "A128GCM" } },
      { ...newAccount(), wrapMP: { ...envelope(), iv: b64(16) } },
      { ...newAccount(), userId: "not-a-uuid" },
    ];
    for (const body of cases) {
      expect((await routes.signup.POST(req("/api/auth/signup", { body }))).status).toBe(400);
    }
  });

  it("requires a JSON content type (415) and caps the body size (413)", async () => {
    const a = newAccount();
    const form = await routes.login.POST(
      req("/api/auth/login", { body: `email=${a.email}`, headers: { "content-type": "application/x-www-form-urlencoded" } }),
    );
    expect(form.status).toBe(415);
    const big = await routes.login.POST(req("/api/auth/login", { body: { email: a.email, authKey: "x".repeat(20_000) } }));
    expect(big.status).toBe(413);
  });
});

describe("cookie and stored data", () => {
  it("session cookie flags in development/test", async () => {
    const res = await routes.signup.POST(req("/api/auth/signup", { body: newAccount() }));
    const [set] = res.headers.getSetCookie();
    expect(set).toMatch(/^pv_session=[A-Za-z0-9_-]{43}; Path=\/; Max-Age=604800; HttpOnly; SameSite=Strict$/);
  });

  it("DB rows hold only hashes, salts, kdf params and envelopes (no authKey, no token)", async () => {
    const { account, cookie } = await signupAccount();
    const token = cookie.split("=")[1]!;
    const dump = await db.privileged.query(
      "select row_to_json(u)::text as j from public.users u where id = $1 union all select row_to_json(s)::text from public.sessions s where user_id = $1",
      [account.userId],
    );
    const text = dump.rows.map((r) => String(r.j)).join("\n");
    const hex = (b64url: string) => Buffer.from(b64url, "base64url").toString("hex");
    for (const secret of [account.authKey, account.recoveryAuthKey, token]) {
      expect(text).not.toContain(secret);
      expect(text).not.toContain(hex(secret));
    }
    const row = await db.privileged.query<{ ah: number; as: number; th: number }>(
      `select octet_length(u.auth_hash) as ah, octet_length(u.auth_salt) as as, octet_length(s.token_hash) as th
         from public.users u join public.sessions s on s.user_id = u.id where u.id = $1`,
      [account.userId],
    );
    expect(row.rows[0]).toEqual({ ah: 32, as: 16, th: 32 });
  });

  it("error bodies and logs never contain submitted secrets (canary)", async () => {
    const email = "canary-secret-7f3a.person@example.test";
    const authKey = b64(32);
    await routes.login.POST(req("/api/auth/login", { body: { email, authKey } }));
    await routes.recoverStart.POST(req("/api/auth/recover/start", { body: { email, recoveryAuthKey: authKey } }));
    const bodies = [
      await (await routes.login.POST(req("/api/auth/login", { body: { email, authKey } }))).text(),
      await (await routes.login.POST(req("/api/auth/login", { body: `{"email":"${email}","authKey":"${authKey}"` }))).text(),
      await (await routes.reauth.POST(req("/api/auth/reauth", { body: { authKey } }))).text(),
    ];
    for (const t of [...bodies, logs.text()]) {
      expect(t).not.toContain(email);
      expect(t).not.toContain(authKey);
      expect(t.toLowerCase()).not.toContain("canary-secret");
    }
  });
});
