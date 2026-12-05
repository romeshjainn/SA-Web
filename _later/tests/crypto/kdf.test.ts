import { base64UrlDecode, base64UrlEncode, utf8Encode } from "@/core/crypto/encoding";
import { CryptoError } from "@/core/crypto/errors";
import {
  assertKdfAcceptable,
  DEFAULT_KDF,
  deriveMasterRootKey,
  KDF_FLOOR,
  kdfNeedsUpgrade,
  newKdfParams,
  normaliseEmail,
  normalisePassword,
} from "@/core/crypto/kdf";
import { disableWeakKdfForTests, enableWeakKdfForTests, newTestKdfParams } from "@/core/crypto/testing";
import type { KdfParams } from "@/core/crypto/types";
import { caught, toHex } from "./helpers";

afterEach(() => disableWeakKdfForTests());

describe("KDF parameters", () => {
  it("has the documented default and floor", () => {
    expect(DEFAULT_KDF).toEqual({ alg: "argon2id", v: 19, m: 65536, t: 3, p: 1 });
    expect(KDF_FLOOR).toMatchObject({ mMin: 47104, tMin: 2, pMin: 1, pMax: 4 });
  });

  it("newKdfParams uses the default with a fresh 16-byte salt", () => {
    const a = newKdfParams();
    const b = newKdfParams();
    expect(a).toMatchObject(DEFAULT_KDF);
    expect(base64UrlDecode(a.salt).length).toBe(16);
    expect(a.salt).not.toBe(b.salt);
    expect(() => assertKdfAcceptable(a)).not.toThrow();
  });

  const ok = (): KdfParams => newKdfParams();
  it.each<[string, (k: KdfParams) => unknown]>([
    ["m below floor", (k) => ({ ...k, m: 47103 })],
    ["t below floor", (k) => ({ ...k, t: 1 })],
    ["p = 0", (k) => ({ ...k, p: 0 })],
    ["p = 5", (k) => ({ ...k, p: 5 })],
    ["m above 1 GiB", (k) => ({ ...k, m: 1048577 })],
    ["absurd t", (k) => ({ ...k, t: 1000 })],
    ["fractional m", (k) => ({ ...k, m: 65536.5 })],
    ["NaN t", (k) => ({ ...k, t: Number.NaN })],
    ["string m", (k) => ({ ...k, m: "65536" })],
    ["argon2i", (k) => ({ ...k, alg: "argon2i" })],
    ["version 16", (k) => ({ ...k, v: 16 })],
    ["15-byte salt", (k) => ({ ...k, salt: base64UrlEncode(new Uint8Array(15)) })],
    ["17-byte salt", (k) => ({ ...k, salt: base64UrlEncode(new Uint8Array(17)) })],
    ["padded salt", (k) => ({ ...k, salt: `${k.salt}==` })],
    ["missing salt", ({ alg, v, m, t, p }) => ({ alg, v, m, t, p })],
    ["null", () => null],
  ])("assertKdfAcceptable rejects %s (kdf_rejected)", (_label, mutate) => {
    const err = (() => {
      try {
        assertKdfAcceptable(mutate(ok()));
      } catch (e) {
        return e;
      }
      return null;
    })();
    expect(err).toBeInstanceOf(CryptoError);
    expect((err as CryptoError).code).toBe("kdf_rejected");
  });

  it("flags params below the current default for upgrade", () => {
    expect(kdfNeedsUpgrade(newKdfParams())).toBe(false);
    expect(kdfNeedsUpgrade({ ...newKdfParams(), m: 47104 })).toBe(true);
    expect(kdfNeedsUpgrade({ ...newKdfParams(), t: 2 })).toBe(true);
  });
});

describe("normalisation", () => {
  it("normalises email: trim + NFKC + lowercase", () => {
    expect(normaliseEmail("  Alice@EXAMPLE.test\t")).toBe("alice@example.test");
    expect(normaliseEmail("ａｌｉｃｅ@example.test")).toBe("alice@example.test"); // full-width → ASCII
    expect(() => normaliseEmail("   ")).toThrow(CryptoError);
  });

  it("normalises passwords with NFKC so equivalent inputs derive the same bytes", () => {
    expect(toHex(normalisePassword("café"))).toBe(toHex(normalisePassword("café")));
    expect(toHex(normalisePassword("ﬁsh"))).toBe(toHex(normalisePassword("fish"))); // ligature
    expect(toHex(normalisePassword("pässword"))).toBe(toHex(utf8Encode("pässword".normalize("NFKC"))));
  });

  it("rejects empty passwords and lone surrogates (lossy UTF-8)", () => {
    expect(() => normalisePassword("")).toThrow(CryptoError);
    expect(() => normalisePassword("ab\ud800cd")).toThrow(CryptoError);
  });
});

describe("deriveMasterRootKey policy", () => {
  it("refuses test-strength params unless the test override is enabled", async () => {
    const kdf = newTestKdfParams();
    const err = await caught(() => deriveMasterRootKey(utf8Encode("pw"), kdf, "a@example.test"));
    expect((err as CryptoError).code).toBe("kdf_rejected");
  });

  it("with the test override: derives, but assertKdfAcceptable still rejects the same params", async () => {
    enableWeakKdfForTests();
    const kdf = newTestKdfParams();
    expect(() => assertKdfAcceptable(kdf)).toThrow(CryptoError);
    const k = await deriveMasterRootKey(utf8Encode("pw"), kdf, "a@example.test");
    expect(k.length).toBe(32);
  });

  it("still rejects a malicious downgrade below the test floor even with the override", async () => {
    enableWeakKdfForTests();
    const err = await caught(() => deriveMasterRootKey(utf8Encode("pw"), { ...newTestKdfParams(), m: 8 }, "a@example.test"));
    expect((err as CryptoError).code).toBe("kdf_rejected");
  });

  it("binds the salt to the email: same server salt, different emails → different keys", async () => {
    enableWeakKdfForTests();
    const kdf = newTestKdfParams();
    const pw = utf8Encode("pw");
    const a = await deriveMasterRootKey(pw, kdf, "a@example.test");
    const a2 = await deriveMasterRootKey(pw, kdf, " A@Example.Test ");
    const b = await deriveMasterRootKey(pw, kdf, "b@example.test");
    expect(toHex(a)).toBe(toHex(a2));
    expect(toHex(a)).not.toBe(toHex(b));
  });

  it("does not mutate the caller's password buffer", async () => {
    enableWeakKdfForTests();
    const pw = utf8Encode("pw-bytes");
    await deriveMasterRootKey(pw, newTestKdfParams(), "a@example.test");
    expect(Array.from(pw)).toEqual(Array.from(utf8Encode("pw-bytes")));
  });

  it("enableWeakKdfForTests refuses to run outside NODE_ENV=test", () => {
    const env = process.env as Record<string, string | undefined>;
    const prev = env.NODE_ENV;
    env.NODE_ENV = "production";
    try {
      expect(() => enableWeakKdfForTests()).toThrow(CryptoError);
    } finally {
      env.NODE_ENV = prev;
    }
  });
});
