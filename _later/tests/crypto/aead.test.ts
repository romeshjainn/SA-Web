import { open, seal } from "@/core/crypto/aead";
import { buildAad, buildVaultKeyWrapAad } from "@/core/crypto/aad";
import { base64UrlDecode, base64UrlEncode, utf8Decode, utf8Encode } from "@/core/crypto/encoding";
import { CryptoError } from "@/core/crypto/errors";
import type { Envelope } from "@/core/crypto/types";
import { CANARY, caught, expectNoCanary } from "./helpers";

async function newKey(): Promise<CryptoKey> {
  return globalThis.crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

const AAD = utf8Encode("pv|v1|test|owner|note|rec-1|0");

function flipBit(b64: string, bit: number): string {
  const bytes = base64UrlDecode(b64);
  bytes[bit >> 3]! ^= 1 << (bit & 7);
  return base64UrlEncode(bytes);
}

async function expectDecryptionFailed(p: Promise<unknown>): Promise<void> {
  const err = await caught(() => p);
  expect(err).toBeInstanceOf(CryptoError);
  expect((err as CryptoError).code).toBe("decryption_failed");
  expectNoCanary((err as Error).message);
  expectNoCanary(String((err as Error).stack));
}

describe("seal/open", () => {
  it("round-trips and the envelope contains no plaintext", async () => {
    const key = await newKey();
    const env = await seal(key, utf8Encode(`secret ${CANARY}`), AAD);
    expect(env.v).toBe(1);
    expect(env.alg).toBe("A256GCM");
    expect(base64UrlDecode(env.iv).length).toBe(12);
    expectNoCanary(env);
    expect(utf8Decode(await open(key, env, AAD))).toBe(`secret ${CANARY}`);
  });

  it("fails on every single-bit flip of ct (incl. tag) and iv", async () => {
    const key = await newKey();
    const env = await seal(key, utf8Encode(CANARY), AAD);
    const ctBits = base64UrlDecode(env.ct).length * 8;
    for (let bit = 0; bit < ctBits; bit++) {
      await expectDecryptionFailed(open(key, { ...env, ct: flipBit(env.ct, bit) }, AAD));
    }
    for (let bit = 0; bit < 96; bit++) {
      await expectDecryptionFailed(open(key, { ...env, iv: flipBit(env.iv, bit) }, AAD));
    }
  });

  it("fails with a wrong AAD, a truncated/extended ct, or a different key", async () => {
    const key = await newKey();
    const env = await seal(key, utf8Encode(CANARY), AAD);
    await expectDecryptionFailed(open(key, env, utf8Encode("pv|v1|test|owner|note|rec-1|1")));
    const ct = base64UrlDecode(env.ct);
    await expectDecryptionFailed(open(key, { ...env, ct: base64UrlEncode(ct.subarray(0, ct.length - 1)) }, AAD));
    const longer = new Uint8Array(ct.length + 1);
    longer.set(ct);
    await expectDecryptionFailed(open(key, { ...env, ct: base64UrlEncode(longer) }, AAD));
    await expectDecryptionFailed(open(await newKey(), env, AAD));
  });

  it.each<[string, (e: Envelope) => unknown]>([
    ["unknown version", (e) => ({ ...e, v: 2 })],
    ["unknown alg", (e) => ({ ...e, alg: "A128GCM" })],
    ["alg none", (e) => ({ ...e, alg: "none" })],
    ["11-byte iv", (e) => ({ ...e, iv: base64UrlEncode(new Uint8Array(11)) })],
    ["13-byte iv", (e) => ({ ...e, iv: base64UrlEncode(new Uint8Array(13)) })],
    ["ct shorter than tag", (e) => ({ ...e, ct: base64UrlEncode(new Uint8Array(15)) })],
    ["padded base64", (e) => ({ ...e, iv: `${e.iv}=` })],
    ["standard base64 alphabet", (e) => ({ ...e, ct: e.ct.replace(/-/g, "+").replace(/_/g, "/") + "+" })],
    ["extra field", (e) => ({ ...e, extra: 1 })],
    ["missing field", (e) => ({ v: e.v, alg: e.alg, iv: e.iv })],
    ["null", () => null],
    ["string", (e) => JSON.stringify(e)],
    ["array", (e) => [e]],
  ])("rejects malformed envelope: %s", async (_label, mutate) => {
    const key = await newKey();
    const env = await seal(key, utf8Encode(CANARY), AAD);
    await expectDecryptionFailed(open(key, mutate(env), AAD));
  });

  it("rejects a non-canonical base64url encoding of an otherwise valid ct", async () => {
    const key = await newKey();
    // ct length 16 + 1 = 17 bytes → base64url length 23 (2 spare bits in the last char).
    const env = await seal(key, new Uint8Array([7]), AAD);
    const last = env.ct.at(-1)!;
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    const alt = alphabet[alphabet.indexOf(last) | 1]!;
    expect(alt).not.toBe(last);
    await expectDecryptionFailed(open(key, { ...env, ct: env.ct.slice(0, -1) + alt }, AAD));
  });

  it("requires a non-empty AAD for seal and open", async () => {
    const key = await newKey();
    expect(await caught(() => seal(key, utf8Encode("x"), new Uint8Array(0)))).toBeInstanceOf(CryptoError);
    const env = await seal(key, utf8Encode("x"), AAD);
    await expectDecryptionFailed(open(key, env, new Uint8Array(0)));
  });

  it("refuses non-AES-GCM keys", async () => {
    const hmac = await globalThis.crypto.subtle.generateKey({ name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const err = await caught(() => seal(hmac, utf8Encode("x"), AAD));
    expect((err as CryptoError).code).toBe("invalid_input");
  });

  it("never repeats an IV over 100 000 seals under one key", async () => {
    const key = await newKey();
    const seen = new Set<string>();
    const pt = new Uint8Array(1);
    for (let batch = 0; batch < 100; batch++) {
      const envs = await Promise.all(Array.from({ length: 1000 }, () => seal(key, pt, AAD)));
      for (const e of envs) seen.add(e.iv);
    }
    expect(seen.size).toBe(100_000);
  }, 120_000);
});

describe("AAD", () => {
  it("serialises exactly as documented", () => {
    const aad = buildAad({ purpose: "record", ownerId: "u1", recordType: "note", recordId: "r1", revision: 7 });
    expect(utf8Decode(aad)).toBe("pv|v1|record|u1|note|r1|7");
    expect(utf8Decode(buildVaultKeyWrapAad("mp", "8d0c1e9a-2b3c-4d5e-8f60-7a8b9c0d1e2f", 3))).toBe(
      "pv|v1|vk|mp|8d0c1e9a-2b3c-4d5e-8f60-7a8b9c0d1e2f|3",
    );
    expect(utf8Decode(buildVaultKeyWrapAad("rk", "8d0c1e9a-2b3c-4d5e-8f60-7a8b9c0d1e2f", 1))).toBe(
      "pv|v1|vk|rk|8d0c1e9a-2b3c-4d5e-8f60-7a8b9c0d1e2f|1",
    );
  });

  const base = { purpose: "record", ownerId: "u1", recordType: "note", recordId: "r1", revision: 0 };
  it.each<[string, Record<string, unknown>]>([
    ["pipe in recordId", { recordId: "r|1" }],
    ["pipe in ownerId", { ownerId: "u|1" }],
    ["empty purpose", { purpose: "" }],
    ["control char", { recordType: "no\nte" }],
    ["negative revision", { revision: -1 }],
    ["fractional revision", { revision: 1.5 }],
    ["string revision", { revision: "1" }],
    ["NaN revision", { revision: Number.NaN }],
    ["non-string id", { recordId: 5 }],
    ["overlong component", { recordId: "x".repeat(300) }],
  ])("rejects %s", (_label, patch) => {
    expect(() => buildAad({ ...base, ...patch } as never)).toThrow(CryptoError);
  });

  it("rejects bad vault-key wrap AAD inputs", () => {
    expect(() => buildVaultKeyWrapAad("xx" as never, "u", 1)).toThrow(CryptoError);
    expect(() => buildVaultKeyWrapAad("mp", "u|x", 1)).toThrow(CryptoError);
    expect(() => buildVaultKeyWrapAad("mp", "u", 0)).toThrow(CryptoError);
  });
});
