/**
 * The whole auth flow as the production runtime login `vault_runtime` (no table privileges):
 * proves pre-session operations work only through the SECURITY DEFINER functions and post-session
 * ones through withUser + RLS. Pattern from tests/data/roles.test.ts. The dev pepper fallback
 * (app_secrets via the privileged path) is unavailable to vault_runtime, so PV_SERVER_PEPPER is set,
 * exactly as production requires.
 */
process.env.PV_TRUST_PROXY = "1";
process.env.PV_SERVER_PEPPER = Buffer.alloc(32, 7).toString("base64");

import { setDbForTesting } from "@/core/auth/server";
import { createTestDb } from "@/core/data/server/testing";
import type { PgliteDb } from "@/core/data/server/pglite";
import { captureLogs, type CapturedLogs } from "@/core/logging/testing";
import { b64, envelope, json, kdf, newAccount, reauthenticate, req, routes, sessionCookie } from "./helpers";

jest.setTimeout(120_000);

let db: PgliteDb;
let logs: CapturedLogs;

beforeAll(async () => {
  db = await createTestDb();
  await db.privileged.query("SET SESSION AUTHORIZATION vault_runtime");
  const who = await db.privileged.query("select current_user as u");
  expect(who.rows[0]).toEqual({ u: "vault_runtime" });
  setDbForTesting(db);
  logs = captureLogs();
});

afterAll(async () => {
  logs.restore();
  setDbForTesting(undefined);
  await db.close();
});

it("the connection role itself can read none of the auth tables", async () => {
  for (const t of ["users", "sessions", "auth_rate_limits", "recovery_tokens", "app_secrets"]) {
    await expect(db.privileged.query(`select 1 from public.${t}`)).rejects.toThrow(/permission denied/);
  }
});

it("vault_runtime cannot call the definer functions without SET ROLE vault_app", async () => {
  await expect(db.privileged.query("select public.auth_prelogin_material('a@example.test')")).rejects.toThrow(/permission denied/);
});

it("full flow works through definer functions + RLS only", async () => {
  const a = newAccount("runtime");
  const signup = await routes.signup.POST(req("/api/auth/signup", { body: a }));
  expect(signup.status).toBe(201);

  expect(await json(await routes.prelogin.POST(req("/api/auth/prelogin", { body: { email: a.email } })))).toEqual({ kdf: a.kdf });
  const fake = await json<{ kdf: { salt: string } }>(
    await routes.prelogin.POST(req("/api/auth/prelogin", { body: { email: "nobody@example.test" } })),
  );
  expect(fake.kdf.salt).toMatch(/^[A-Za-z0-9_-]{22}$/);

  expect((await routes.login.POST(req("/api/auth/login", { body: { email: a.email, authKey: b64(32) } }))).status).toBe(401);
  const login = await routes.login.POST(req("/api/auth/login", { body: { email: a.email, authKey: a.authKey } }));
  expect(login.status).toBe(200);
  const cookie = sessionCookie(login)!;

  expect((await routes.session.GET(req("/api/auth/session", { cookie }))).status).toBe(200);
  expect(await json(await routes.keys.GET(req("/api/vault/keys", { cookie })))).toEqual({ kdf: a.kdf, wrapMP: a.wrapMP, keyVersion: 1 });
  expect((await routes.sessions.GET(req("/api/auth/sessions", { cookie }))).status).toBe(200);

  expect((await reauthenticate(cookie, a.authKey)).status).toBe(200);
  const newAuthKey = b64(32);
  const pw = await routes.password.POST(req("/api/auth/password", { cookie, body: { newKdf: kdf(), newAuthKey, newWrapMP: envelope() } }));
  expect(pw.status).toBe(200);

  const start = await routes.recoverStart.POST(req("/api/auth/recover/start", { body: { email: a.email, recoveryAuthKey: a.recoveryAuthKey } }));
  expect(start.status).toBe(200);
  const { recoveryToken } = await json<{ recoveryToken: string }>(start);
  const finish = await routes.recoverFinish.POST(
    req("/api/auth/recover/finish", {
      body: { recoveryToken, newKdf: kdf(), newAuthKey: b64(32), newWrapMP: envelope(), newRecoveryAuthKey: b64(32), newWrapRK: envelope() },
    }),
  );
  expect(finish.status).toBe(200);
  const rc = sessionCookie(finish)!;
  expect((await routes.session.GET(req("/api/auth/session", { cookie }))).status).toBe(401);

  expect((await routes.logout.POST(req("/api/auth/logout", { method: "POST", cookie: rc }))).status).toBe(204);
  expect((await routes.session.GET(req("/api/auth/session", { cookie: rc }))).status).toBe(401);
  expect(logs.text()).not.toContain("auth.internal_error");
});
