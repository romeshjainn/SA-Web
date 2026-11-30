import { describe, expect, it } from "vitest";
import { fileAad, fileKeyAad, itemAad, keyringAad } from "@/lib/crypto/aad";
import { decryptBytes, decryptJson, encryptBytes, encryptJson, sha256Hex } from "@/lib/crypto/aead";
import { fromBase64Url, toBase64Url, utf8Encode } from "@/lib/crypto/encoding";
import { VaultCryptoError } from "@/lib/crypto/errors";
import { generateVaultKey } from "@/lib/crypto/keys";
import { randomBytes } from "@/lib/crypto/random";
import type { Envelope } from "@/lib/crypto/types";

const USER = "6f1c2c1e-8a7b-4c1d-9e2f-1a2b3c4d5e6f";
const AAD = itemAad(USER, "credentials", "item-1");

function flip(b64: string, index = 0): string {
  const bytes = fromBase64Url(b64);
  bytes[index] ^= 0x01;
  return toBase64Url(bytes);
}

describe("aad", () => {
  it("builds namespaced, distinct strings", () => {
    expect(AAD).toBe(`vault:v1:${USER}:item:credentials:item-1`);
    expect(fileAad(USER, "a")).toBe(`vault:v1:${USER}:file:a`);
    expect(fileKeyAad(USER, "a")).toBe(`vault:v1:${USER}:filekey:a`);
    expect(keyringAad(USER, "master")).toBe(`vault:v1:${USER}:keyring:master`);
    expect(keyringAad(USER, "master")).not.toBe(keyringAad(USER, "recovery"));
  });
});

describe("encryptJson / decryptJson", () => {
  it("round-trips JSON values", async () => {
    const key = await generateVaultKey();
    const value = { title: "Bank", tags: ["a", "ü"], n: 4821, nested: { ok: true, none: null } };
    const env = await encryptJson(key, value, AAD);
    expect(env.v).toBe(1);
    expect(fromBase64Url(env.iv)).toHaveLength(12);
    expect(JSON.stringify(env)).not.toContain("Bank");
    await expect(decryptJson(key, env, AAD)).resolves.toEqual(value);
  });

  it("fails with VaultCryptoError on wrong key, wrong AAD and tampering", async () => {
    const key = await generateVaultKey();
    const other = await generateVaultKey();
    const env = await encryptJson(key, { secret: "x" }, AAD);
    const lastCtByte = fromBase64Url(env.ct).length - 1;
    await expect(decryptJson(other, env, AAD)).rejects.toBeInstanceOf(VaultCryptoError);
    await expect(decryptJson(key, env, itemAad(USER, "credentials", "item-2"))).rejects.toBeInstanceOf(
      VaultCryptoError,
    );
    await expect(decryptJson(key, env, itemAad("other-user", "credentials", "item-1"))).rejects.toBeInstanceOf(
      VaultCryptoError,
    );
    await expect(decryptJson(key, env, itemAad(USER, "notes", "item-1"))).rejects.toBeInstanceOf(VaultCryptoError);
    await expect(decryptJson(key, { ...env, ct: flip(env.ct) }, AAD)).rejects.toBeInstanceOf(VaultCryptoError);
    await expect(decryptJson(key, { ...env, ct: flip(env.ct, lastCtByte) }, AAD)).rejects.toBeInstanceOf(
      VaultCryptoError,
    );
    await expect(decryptJson(key, { ...env, iv: flip(env.iv) }, AAD)).rejects.toBeInstanceOf(VaultCryptoError);
  });

  it("rejects malformed envelopes without leaking data", async () => {
    const key = await generateVaultKey();
    const env = await encryptJson(key, { secret: "hunter2" }, AAD);
    const bad: unknown[] = [
      null,
      "string",
      { ...env, v: 2 },
      { ...env, iv: toBase64Url(randomBytes(8)) },
      { ...env, ct: toBase64Url(randomBytes(4)) },
      { ...env, ct: "***" },
      { iv: env.iv, ct: env.ct },
    ];
    for (const candidate of bad) {
      const error = await decryptJson(key, candidate as Envelope, AAD).catch((e: unknown) => e);
      expect(error).toBeInstanceOf(VaultCryptoError);
      expect((error as Error).message).not.toContain("hunter2");
    }
  });

  it("uses a fresh IV for every encryption", async () => {
    const key = await generateVaultKey();
    const ivs = new Set<string>();
    const cts = new Set<string>();
    for (let i = 0; i < 500; i++) {
      const env = await encryptJson(key, { same: "value" }, AAD);
      ivs.add(env.iv);
      cts.add(env.ct);
    }
    expect(ivs.size).toBe(500);
    expect(cts.size).toBe(500);
  });

  it("refuses non-serializable values", async () => {
    const key = await generateVaultKey();
    await expect(encryptJson(key, undefined, AAD)).rejects.toBeInstanceOf(TypeError);
  });
});

describe("encryptBytes / decryptBytes", () => {
  it("round-trips bytes with iv||ct layout", async () => {
    const key = await generateVaultKey();
    const aad = fileAad(USER, "att-1");
    const data = randomBytes(100_000);
    const sealed = await encryptBytes(key, data, aad);
    expect(sealed.length).toBe(12 + data.length + 16);
    await expect(decryptBytes(key, sealed, aad)).resolves.toEqual(data);
    const empty = await encryptBytes(key, new Uint8Array(0), aad);
    await expect(decryptBytes(key, empty, aad)).resolves.toHaveLength(0);
  });

  it("fails with VaultCryptoError on tampering, wrong AAD, wrong key and truncation", async () => {
    const key = await generateVaultKey();
    const aad = fileAad(USER, "att-1");
    const sealed = await encryptBytes(key, utf8Encode("file contents"), aad);
    const tampered = sealed.slice();
    tampered[20] ^= 0x80;
    await expect(decryptBytes(key, tampered, aad)).rejects.toBeInstanceOf(VaultCryptoError);
    await expect(decryptBytes(key, sealed, fileAad(USER, "att-2"))).rejects.toBeInstanceOf(VaultCryptoError);
    await expect(decryptBytes(await generateVaultKey(), sealed, aad)).rejects.toBeInstanceOf(VaultCryptoError);
    await expect(decryptBytes(key, sealed.slice(0, 20), aad)).rejects.toBeInstanceOf(VaultCryptoError);
    await expect(decryptBytes(key, sealed.slice(0, sealed.length - 1), aad)).rejects.toBeInstanceOf(
      VaultCryptoError,
    );
  });

  it("uses unique IVs", async () => {
    const key = await generateVaultKey();
    const seen = new Set<string>();
    for (let i = 0; i < 300; i++) {
      const sealed = await encryptBytes(key, new Uint8Array([1]), "a");
      seen.add(toBase64Url(sealed.slice(0, 12)));
    }
    expect(seen.size).toBe(300);
  });
});

describe("sha256Hex", () => {
  it("matches known vectors", async () => {
    expect(await sha256Hex(new Uint8Array(0))).toBe(
      "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    );
    expect(await sha256Hex(utf8Encode("abc"))).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });
});
