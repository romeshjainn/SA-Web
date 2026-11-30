import { describe, expect, it } from "vitest";
import { fileKeyAad, itemAad, keyringAad } from "@/lib/crypto/aad";
import { decryptJson, encryptJson } from "@/lib/crypto/aead";
import { fromBase64Url, toBase64Url } from "@/lib/crypto/encoding";
import { VaultCryptoError } from "@/lib/crypto/errors";
import { assertKdfParams, defaultKdfParams, deriveMasterKey, KDF_LIMITS } from "@/lib/crypto/kdf";
import {
  deriveRecoveryWrappingKey,
  generateRecoveryKey,
  generateVaultKey,
  parseRecoveryKey,
  unwrapKey,
  wrapKey,
} from "@/lib/crypto/keys";
import { randomBytes } from "@/lib/crypto/random";
import type { KdfParams } from "@/lib/crypto/types";
import { minimumKdfParams } from "./fixtures";

const USER = "6f1c2c1e-8a7b-4c1d-9e2f-1a2b3c4d5e6f";
const CROCKFORD_RE = /^[0-9A-HJKMNP-TV-Z]{4}(-[0-9A-HJKMNP-TV-Z]{4}){13}$/;

describe("kdf", () => {
  it("defaults to argon2id m=64MiB t=3 p=1 with a random 16-byte salt", () => {
    const a = defaultKdfParams();
    const b = defaultKdfParams();
    expect(a).toMatchObject({ alg: "argon2id", v: 19, memoryKiB: 65536, iterations: 3, parallelism: 1 });
    expect(fromBase64Url(a.salt)).toHaveLength(16);
    expect(a.salt).not.toBe(b.salt);
    expect(() => assertKdfParams(a)).not.toThrow();
  });

  it("derives the same key for the same password and params, different for others", async () => {
    const params = minimumKdfParams();
    const vk = await generateVaultKey();
    const aad = keyringAad(USER, "master");
    const mk = await deriveMasterKey("correct horse battery staple", params);
    expect(mk.extractable).toBe(false);
    expect(mk.usages.sort()).toEqual(["unwrapKey", "wrapKey"]);
    const env = await wrapKey(vk, mk, aad);

    const again = await deriveMasterKey("correct horse battery staple", params);
    await expect(unwrapKey(env, again, aad)).resolves.toBeDefined();

    const wrong = await deriveMasterKey("correct horse battery stapl", params);
    await expect(unwrapKey(env, wrong, aad)).rejects.toBeInstanceOf(VaultCryptoError);

    const otherSalt = await deriveMasterKey("correct horse battery staple", minimumKdfParams());
    await expect(unwrapKey(env, otherSalt, aad)).rejects.toBeInstanceOf(VaultCryptoError);
  });

  it("normalizes unicode passwords so composed and decomposed forms match", async () => {
    const params = minimumKdfParams();
    const vk = await generateVaultKey();
    const env = await wrapKey(vk, await deriveMasterKey("café", params), "a");
    await expect(unwrapKey(env, await deriveMasterKey("café", params), "a")).resolves.toBeDefined();
  });

  it("works with the default params", async () => {
    const params = defaultKdfParams();
    const vk = await generateVaultKey();
    const env = await wrapKey(vk, await deriveMasterKey("pw", params), "a");
    await expect(unwrapKey(env, await deriveMasterKey("pw", params), "a")).resolves.toBeDefined();
  });

  it("rejects weak, oversized or malformed params from an untrusted keyring", async () => {
    const bad: unknown[] = [
      minimumKdfParams({ memoryKiB: KDF_LIMITS.minMemoryKiB - 1 }),
      minimumKdfParams({ memoryKiB: 1024 }),
      minimumKdfParams({ iterations: 1 }),
      minimumKdfParams({ parallelism: 0 }),
      minimumKdfParams({ memoryKiB: KDF_LIMITS.maxMemoryKiB + 1 }),
      minimumKdfParams({ iterations: 1000 }),
      minimumKdfParams({ parallelism: 64 }),
      minimumKdfParams({ memoryKiB: 19456.5 }),
      minimumKdfParams({ salt: toBase64Url(randomBytes(8)) }),
      minimumKdfParams({ salt: "not base64!" }),
      { ...minimumKdfParams(), alg: "argon2i" },
      { ...minimumKdfParams(), v: 16 },
      { ...minimumKdfParams(), memoryKiB: "65536" },
      null,
    ];
    for (const params of bad) {
      expect(() => assertKdfParams(params)).toThrow(VaultCryptoError);
      const error = await deriveMasterKey("pw", params as KdfParams).catch((e: unknown) => e);
      expect(error).toBeInstanceOf(VaultCryptoError);
      expect((error as VaultCryptoError).code).toBe("invalid_kdf_params");
    }
    expect(() => assertKdfParams(minimumKdfParams())).not.toThrow();
  });

  it("rejects an empty password", async () => {
    await expect(deriveMasterKey("", minimumKdfParams())).rejects.toBeInstanceOf(VaultCryptoError);
  });
});

describe("wrapKey / unwrapKey", () => {
  it("round-trips a vault key and keeps it usable", async () => {
    const vk = await generateVaultKey();
    const wrapping = await generateVaultKey();
    const aad = keyringAad(USER, "master");
    const env = await wrapKey(vk, wrapping, aad);
    expect(env.v).toBe(1);

    const unwrapped = await unwrapKey(env, wrapping, aad);
    expect(unwrapped.extractable).toBe(false);
    const item = await encryptJson(vk, { a: 1 }, itemAad(USER, "notes", "n1"));
    await expect(decryptJson(unwrapped, item, itemAad(USER, "notes", "n1"))).resolves.toEqual({ a: 1 });

    const extractable = await unwrapKey(env, wrapping, aad, { extractable: true });
    expect(extractable.extractable).toBe(true);
    const raw = new Uint8Array(await crypto.subtle.exportKey("raw", extractable));
    expect(raw).toEqual(new Uint8Array(await crypto.subtle.exportKey("raw", vk)));
  });

  it("wraps file keys with a vault key", async () => {
    const vk = await generateVaultKey();
    const fk = await generateVaultKey();
    const aad = fileKeyAad(USER, "att");
    const env = await wrapKey(fk, vk, aad);
    const back = await unwrapKey(env, vk, aad);
    const sealed = await encryptJson(fk, "x", "f");
    await expect(decryptJson(back, sealed, "f")).resolves.toBe("x");
  });

  it("fails with VaultCryptoError on wrong key, AAD or tampering", async () => {
    const vk = await generateVaultKey();
    const wrapping = await generateVaultKey();
    const aad = keyringAad(USER, "master");
    const env = await wrapKey(vk, wrapping, aad);
    const ct = fromBase64Url(env.ct);
    ct[3] ^= 0xff;

    await expect(unwrapKey(env, await generateVaultKey(), aad)).rejects.toBeInstanceOf(VaultCryptoError);
    await expect(unwrapKey(env, wrapping, keyringAad(USER, "recovery"))).rejects.toBeInstanceOf(VaultCryptoError);
    await expect(unwrapKey(env, wrapping, keyringAad("someone-else", "master"))).rejects.toBeInstanceOf(
      VaultCryptoError,
    );
    await expect(unwrapKey({ ...env, ct: toBase64Url(ct) }, wrapping, aad)).rejects.toBeInstanceOf(VaultCryptoError);
    await expect(unwrapKey({ ...env, iv: "short" }, wrapping, aad)).rejects.toBeInstanceOf(VaultCryptoError);
  });

  it("rejects wrapped keys that are not 256-bit", async () => {
    const wrapping = await generateVaultKey();
    const small = await crypto.subtle.generateKey({ name: "AES-GCM", length: 128 }, true, ["encrypt"]);
    const env = await wrapKey(small, wrapping, "a");
    await expect(unwrapKey(env, wrapping, "a")).rejects.toBeInstanceOf(VaultCryptoError);
  });

  it("uses a fresh IV per wrap", async () => {
    const vk = await generateVaultKey();
    const wrapping = await generateVaultKey();
    const ivs = new Set<string>();
    for (let i = 0; i < 100; i++) ivs.add((await wrapKey(vk, wrapping, "a")).iv);
    expect(ivs.size).toBe(100);
  });
});

describe("recovery key", () => {
  it("generates 32 random bytes displayed as grouped Crockford base32", () => {
    const { display, bytes } = generateRecoveryKey();
    expect(bytes).toHaveLength(32);
    expect(display).toMatch(CROCKFORD_RE);
    expect(parseRecoveryKey(display)).toEqual(bytes);
    expect(generateRecoveryKey().display).not.toBe(display);
  });

  it("parses tolerantly: case, spaces, dashes and confusable letters", () => {
    for (let i = 0; i < 50; i++) {
      const { display, bytes } = generateRecoveryKey();
      const compact = display.replace(/-/g, "");
      expect(parseRecoveryKey(display.toLowerCase())).toEqual(bytes);
      expect(parseRecoveryKey(`  ${compact.match(/.{1,5}/g)!.join(" ")}  `)).toEqual(bytes);
      expect(parseRecoveryKey(compact.replace(/1/g, "l").replace(/0/g, "O"))).toEqual(bytes);
      expect(parseRecoveryKey(compact.replace(/1/g, "I").replace(/0/g, "o"))).toEqual(bytes);
      expect(parseRecoveryKey(display.split("-").join(" - "))).toEqual(bytes);
    }
  });

  it("throws on checksum mismatch for every single-character typo", () => {
    const { display } = generateRecoveryKey();
    const compact = display.replace(/-/g, "");
    const alphabet = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
    for (let pos = 0; pos < compact.length; pos++) {
      const current = compact[pos];
      const replacement = alphabet[(alphabet.indexOf(current) + 1 + (pos % 31)) % alphabet.length];
      const typo = compact.slice(0, pos) + replacement + compact.slice(pos + 1);
      const error = (() => {
        try {
          parseRecoveryKey(typo);
          return null;
        } catch (e) {
          return e;
        }
      })();
      expect(error).toBeInstanceOf(VaultCryptoError);
      expect((error as VaultCryptoError).code).toBe("invalid_recovery_key");
    }
  });

  it("throws on bad format", () => {
    const { display } = generateRecoveryKey();
    const compact = display.replace(/-/g, "");
    for (const bad of ["", compact.slice(1), compact + "0", compact.slice(0, -1) + "U", compact.slice(0, -1) + "*"]) {
      expect(() => parseRecoveryKey(bad)).toThrow(VaultCryptoError);
    }
  });

  it("derives a recovery wrapping key that round-trips the vault key", async () => {
    const vk = await generateVaultKey();
    const { display, bytes } = generateRecoveryKey();
    const aad = keyringAad(USER, "recovery");
    const rk = await deriveRecoveryWrappingKey(bytes);
    expect(rk.extractable).toBe(false);
    const env = await wrapKey(vk, rk, aad);

    const rk2 = await deriveRecoveryWrappingKey(parseRecoveryKey(display));
    await expect(unwrapKey(env, rk2, aad)).resolves.toBeDefined();

    const other = await deriveRecoveryWrappingKey(generateRecoveryKey().bytes);
    await expect(unwrapKey(env, other, aad)).rejects.toBeInstanceOf(VaultCryptoError);
  });

  it("rejects recovery key material of the wrong length", async () => {
    await expect(deriveRecoveryWrappingKey(randomBytes(16))).rejects.toBeInstanceOf(VaultCryptoError);
  });
});
