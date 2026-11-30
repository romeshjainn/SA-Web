import { describe, expect, it } from "vitest";
import { fromBase64Url, toBase64Url, utf8Decode, utf8Encode } from "@/lib/crypto/encoding";
import { VaultCryptoError } from "@/lib/crypto/errors";
import { randomBytes, randomId, randomToken } from "@/lib/crypto/random";

describe("encoding", () => {
  it("round-trips base64url for all lengths", () => {
    for (let n = 0; n < 70; n++) {
      const bytes = randomBytes(n);
      const encoded = toBase64Url(bytes);
      expect(encoded).toMatch(/^[A-Za-z0-9_-]*$/);
      expect(fromBase64Url(encoded)).toEqual(bytes);
    }
  });

  it("matches the standard base64url alphabet", () => {
    expect(toBase64Url(new Uint8Array([0xfb, 0xff, 0xbf]))).toBe("-_-_");
    expect(toBase64Url(utf8Encode("hi"))).toBe("aGk");
  });

  it("rejects malformed base64url", () => {
    for (const bad of ["a", "ab=c", "a+b/", "abc$", "aGk="]) {
      expect(() => fromBase64Url(bad)).toThrow(VaultCryptoError);
    }
    expect(() => fromBase64Url("aGk")).not.toThrow();
    expect(() => fromBase64Url("aGl")).toThrow(VaultCryptoError);
  });

  it("round-trips utf8 and rejects invalid sequences", () => {
    const text = "Vault ✓ 日本 \u{1f510}";
    expect(utf8Decode(utf8Encode(text))).toBe(text);
    expect(() => utf8Decode(new Uint8Array([0xff, 0xfe]))).toThrow(VaultCryptoError);
  });
});

describe("random", () => {
  it("produces bytes of the requested length, including more than 64KiB", () => {
    expect(randomBytes(0)).toHaveLength(0);
    const big = randomBytes(70_000);
    expect(big).toHaveLength(70_000);
    expect(big.subarray(66_000).some((b) => b !== 0)).toBe(true);
    expect(() => randomBytes(-1)).toThrow(RangeError);
  });

  it("produces distinct tokens and uuid v4 ids", () => {
    expect(fromBase64Url(randomToken())).toHaveLength(32);
    expect(fromBase64Url(randomToken(16))).toHaveLength(16);
    expect(randomToken()).not.toBe(randomToken());
    expect(randomId()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });
});
