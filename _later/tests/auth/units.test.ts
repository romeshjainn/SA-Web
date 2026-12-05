/** Pure helpers of core/auth/server: cookies, UA labels, pepper config, fake KDF, verifier. */
import { randomBytes } from "node:crypto";
import { buildClearedSessionCookie, buildSessionCookie, cookieSettingsFor, fakeKdf, sessionLabelFromUserAgent } from "@/core/auth/server";
import { checkVerifier, createVerifier } from "@/core/auth/server/verifier";
import { ConfigError, parseServerConfig } from "@/core/config";

jest.setTimeout(60_000);

describe("session cookie", () => {
  it("production: __Host- prefix, Secure, HttpOnly, SameSite=Strict, Path=/", () => {
    const s = cookieSettingsFor("production");
    expect(buildSessionCookie("tok", s)).toBe("__Host-pv_session=tok; Path=/; Max-Age=604800; HttpOnly; SameSite=Strict; Secure");
    expect(buildClearedSessionCookie(s)).toBe("__Host-pv_session=; Path=/; Max-Age=0; HttpOnly; SameSite=Strict; Secure");
  });

  it("development/test: pv_session without Secure (http://localhost)", () => {
    for (const env of ["development", "test"]) {
      expect(buildSessionCookie("tok", cookieSettingsFor(env))).toBe("pv_session=tok; Path=/; Max-Age=604800; HttpOnly; SameSite=Strict");
    }
  });
});

describe("sessionLabelFromUserAgent", () => {
  it.each([
    ["Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36", "Chrome on Windows"],
    ["Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36 Edg/140.0", "Edge on Windows"],
    ["Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15", "Safari on macOS"],
    ["Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1", "Safari on iOS"],
    ["Mozilla/5.0 (Android 15; Mobile; rv:140.0) Gecko/140.0 Firefox/140.0", "Firefox on Android"],
    ["Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0", "Firefox on Linux"],
    ["curl/8.0", "Unknown device"],
    ["", "Unknown device"],
  ])("%s → %s", (ua, label) => {
    expect(sessionLabelFromUserAgent(ua)).toBe(label);
  });

  it("never returns more than the coarse label (no versions)", () => {
    expect(sessionLabelFromUserAgent(null)).toBe("Unknown device");
    expect(sessionLabelFromUserAgent("x".repeat(10_000))).toBe("Unknown device");
  });
});

describe("PV_SERVER_PEPPER / PV_TRUST_PROXY config", () => {
  const good = randomBytes(32).toString("base64");

  it("accepts base64 / base64url of >= 32 bytes and never echoes the value", () => {
    expect(parseServerConfig({ PV_SERVER_PEPPER: good }).serverPepper).toBe(good);
    expect(parseServerConfig({ PV_SERVER_PEPPER: randomBytes(48).toString("base64url") }).serverPepper).toBeDefined();
    for (const bad of [randomBytes(31).toString("base64"), "not base64 !!", "Q0FOQVJZ"]) {
      let err: unknown;
      try {
        parseServerConfig({ PV_SERVER_PEPPER: bad });
      } catch (e) {
        err = e;
      }
      expect(err).toBeInstanceOf(ConfigError);
      expect((err as ConfigError).problems).toEqual(["PV_SERVER_PEPPER: must be base64 of at least 32 random bytes"]);
      expect((err as Error).message).not.toContain(bad);
    }
  });

  it("is absent unless set; trustProxy only for exactly 1", () => {
    const c = parseServerConfig({});
    expect(c.serverPepper).toBeUndefined();
    expect(c.trustProxy).toBeUndefined();
    expect(parseServerConfig({ PV_TRUST_PROXY: "1" }).trustProxy).toBe(true);
    expect(parseServerConfig({ PV_TRUST_PROXY: "0" }).trustProxy).toBeUndefined();
    expect(() => parseServerConfig({ PV_TRUST_PROXY: "yes" })).toThrow(ConfigError);
  });
});

describe("fakeKdf", () => {
  it("is deterministic per (pepper, email), default params, 16-byte salt", () => {
    const p = randomBytes(32);
    const k = fakeKdf(p, "a@example.test");
    expect(k).toEqual({ alg: "argon2id", v: 19, m: 65536, t: 3, p: 1, salt: expect.stringMatching(/^[A-Za-z0-9_-]{22}$/) });
    expect(fakeKdf(p, "a@example.test")).toEqual(k);
    expect(fakeKdf(p, "b@example.test").salt).not.toBe(k.salt);
    expect(fakeKdf(randomBytes(32), "a@example.test").salt).not.toBe(k.salt);
  });
});

describe("scrypt verifier", () => {
  it("verifies the right key, rejects others, and never accepts with dummy material", async () => {
    const key = randomBytes(32);
    const v = await createVerifier(key);
    expect(v.hash).toHaveLength(32);
    expect(v.salt).toHaveLength(16);
    expect(await checkVerifier(key, v)).toBe(true);
    expect(await checkVerifier(randomBytes(32), v)).toBe(false);
    expect(await checkVerifier(key, undefined)).toBe(false);
    expect(await checkVerifier(key, { hash: v.hash.subarray(0, 16), salt: v.salt })).toBe(false);
  });

  it("caps concurrency (many parallel derivations still complete)", async () => {
    const keys = Array.from({ length: 12 }, () => randomBytes(32));
    const results = await Promise.all(keys.map((k) => createVerifier(k)));
    expect(results).toHaveLength(12);
  });
});
