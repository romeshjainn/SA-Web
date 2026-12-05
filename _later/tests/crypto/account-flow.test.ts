/**
 * End-to-end account key flow with test-strength Argon2id params (production floor is bypassed only
 * via the NODE_ENV=test-guarded override in '@/core/crypto/testing').
 */
import * as cryptoIndex from "@/core/crypto";
import { CryptoError } from "@/core/crypto/errors";
import {
  createAccountKeys,
  deriveLoginMaterial,
  deriveRecoveryMaterial,
  regenerateRecoveryKey,
  rewrapForNewPassword,
  unwrapVaultKey,
} from "@/core/crypto/keys";
import { newKdfParams } from "@/core/crypto/kdf";
import { decryptRecord, encryptRecord } from "@/core/crypto/records";
import { disableWeakKdfForTests, enableWeakKdfForTests, newTestKdfParams } from "@/core/crypto/testing";
import type { RecordAadFields } from "@/core/crypto/types";
import { CANARY, caught, expectNoCanary, TEST_EMAIL, TEST_PASSWORD } from "./helpers";

beforeAll(() => enableWeakKdfForTests());
afterAll(() => disableWeakKdfForTests());

const NEW_PASSWORD = `a different synthetic passphrase ${CANARY}-2`;

async function expectCode(p: Promise<unknown>, code: string): Promise<void> {
  const err = await caught(() => p);
  expect(err).toBeInstanceOf(CryptoError);
  expect((err as CryptoError).code).toBe(code);
  expectNoCanary((err as Error).message, [TEST_PASSWORD, NEW_PASSWORD]);
}

describe("account key flow", () => {
  it("create → login → unlock → records → change password → recover → regenerate RK", async () => {
    // Sign-up
    const acct = await createAccountKeys({ email: TEST_EMAIL, password: TEST_PASSWORD, kdf: newTestKdfParams() });
    expect(acct.userId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(acct.keyVersion).toBe(1);
    expect(acct.authKey).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(acct.recoveryAuthKey).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(acct.authKey).not.toBe(acct.recoveryAuthKey);
    expect(acct.recoveryKey).toMatch(/^([0-9A-HJKMNP-TV-Z]{4}-){12}[0-9A-HJKMNP-TV-Z]{4}$/);
    const serverPayload = {
      userId: acct.userId,
      kdf: acct.kdf,
      authKey: acct.authKey,
      recoveryAuthKey: acct.recoveryAuthKey,
      wrapMP: acct.wrapMP,
      wrapRK: acct.wrapRK,
      keyVersion: acct.keyVersion,
    };
    expectNoCanary(serverPayload, [TEST_PASSWORD, acct.recoveryKey, acct.recoveryKey.replace(/-/g, "")]);

    const ctx: RecordAadFields = { purpose: "record", ownerId: acct.userId, recordType: "note", recordId: "r1", revision: 1 };
    const record = await encryptRecord({ keyring: acct.keyring, ctx, plaintext: { secret: CANARY } });
    acct.keyring.wipe();

    // Login on another device: same authKey, unwrap VK, read the record.
    const login = await deriveLoginMaterial({ email: ` ${TEST_EMAIL.toUpperCase()} `, password: TEST_PASSWORD, kdf: acct.kdf });
    expect(login.authKey).toBe(acct.authKey);
    expect(login.mpKek.kind).toBe("mp");
    expect(login.mpKek.key.extractable).toBe(false);
    const kr1 = await unwrapVaultKey(login.mpKek, acct.wrapMP, { userId: acct.userId, keyVersion: 1 });
    expect(await decryptRecord({ keyring: kr1, ctx, ciphertext: record })).toEqual({ secret: CANARY });

    // Wrong password: different authKey AND unwrap fails closed.
    const wrong = await deriveLoginMaterial({ email: TEST_EMAIL, password: `${TEST_PASSWORD}x`, kdf: acct.kdf });
    expect(wrong.authKey).not.toBe(acct.authKey);
    await expectCode(unwrapVaultKey(wrong.mpKek, acct.wrapMP, { userId: acct.userId, keyVersion: 1 }), "decryption_failed");

    // Wrap bound to userId, keyVersion and kind.
    await expectCode(
      unwrapVaultKey(login.mpKek, acct.wrapMP, { userId: "00000000-0000-4000-8000-000000000000", keyVersion: 1 }),
      "decryption_failed",
    );
    await expectCode(unwrapVaultKey(login.mpKek, acct.wrapMP, { userId: acct.userId, keyVersion: 2 }), "decryption_failed");
    await expectCode(unwrapVaultKey(login.mpKek, acct.wrapRK, { userId: acct.userId, keyVersion: 1 }), "decryption_failed");

    // Change master password: new salt, new authKey, new wrapMP; VK (and data) unchanged.
    const changed = await rewrapForNewPassword({
      currentKek: login.mpKek,
      currentWrap: acct.wrapMP,
      userId: acct.userId,
      keyVersion: 1,
      email: TEST_EMAIL,
      newPassword: NEW_PASSWORD,
      kdf: newTestKdfParams(),
    });
    expect(changed.kdf.salt).not.toBe(acct.kdf.salt);
    expect(changed.authKey).not.toBe(acct.authKey);
    const login2 = await deriveLoginMaterial({ email: TEST_EMAIL, password: NEW_PASSWORD, kdf: changed.kdf });
    expect(login2.authKey).toBe(changed.authKey);
    const kr2 = await unwrapVaultKey(login2.mpKek, changed.wrapMP, { userId: acct.userId, keyVersion: 1 });
    expect(await decryptRecord({ keyring: kr2, ctx, ciphertext: record })).toEqual({ secret: CANARY });
    // Old password cannot open the new wrap.
    const oldOnNew = await deriveLoginMaterial({ email: TEST_EMAIL, password: TEST_PASSWORD, kdf: changed.kdf });
    await expectCode(unwrapVaultKey(oldOnNew.mpKek, changed.wrapMP, { userId: acct.userId, keyVersion: 1 }), "decryption_failed");

    // Recovery with the recovery key (typed sloppily).
    const typed = acct.recoveryKey.toLowerCase().replace(/-/g, " ");
    const rec = await deriveRecoveryMaterial(typed);
    expect(rec.recoveryAuthKey).toBe(acct.recoveryAuthKey);
    expect(rec.rkKek.kind).toBe("rk");
    const kr3 = await unwrapVaultKey(rec.rkKek, acct.wrapRK, { userId: acct.userId, keyVersion: 1 });
    expect(await decryptRecord({ keyring: kr3, ctx, ciphertext: record })).toEqual({ secret: CANARY });
    const recovered = await rewrapForNewPassword({
      currentKek: rec.rkKek,
      currentWrap: acct.wrapRK,
      userId: acct.userId,
      keyVersion: 1,
      email: TEST_EMAIL,
      newPassword: NEW_PASSWORD,
      kdf: newTestKdfParams(),
    });
    const login3 = await deriveLoginMaterial({ email: TEST_EMAIL, password: NEW_PASSWORD, kdf: recovered.kdf });
    const kr4 = await unwrapVaultKey(login3.mpKek, recovered.wrapMP, { userId: acct.userId, keyVersion: 1 });
    expect(await decryptRecord({ keyring: kr4, ctx, ciphertext: record })).toEqual({ secret: CANARY });

    // Regenerate the recovery key: old RK no longer opens the new wrapRK.
    const regen = await regenerateRecoveryKey({ currentKek: login3.mpKek, currentWrap: recovered.wrapMP, userId: acct.userId, keyVersion: 1 });
    expect(regen.recoveryKey).not.toBe(acct.recoveryKey);
    await expectCode(unwrapVaultKey(rec.rkKek, regen.wrapRK, { userId: acct.userId, keyVersion: 1 }), "decryption_failed");
    const rec2 = await deriveRecoveryMaterial(regen.recoveryKey);
    expect(rec2.recoveryAuthKey).toBe(regen.recoveryAuthKey);
    const kr5 = await unwrapVaultKey(rec2.rkKek, regen.wrapRK, { userId: acct.userId, keyVersion: 1 });
    expect(await decryptRecord({ keyring: kr5, ctx, ciphertext: record })).toEqual({ secret: CANARY });

    // Wrong recovery key fails closed.
    await expectCode(deriveRecoveryMaterial("0000"), "invalid_recovery_key");
  }, 60_000);

  it("accepts a caller-supplied userId and rejects malformed ones", async () => {
    const userId = "5b0e7b39-3a7c-4f42-9d4e-1f2a3b4c5d6e";
    const acct = await createAccountKeys({ email: TEST_EMAIL, password: TEST_PASSWORD, userId, kdf: newTestKdfParams() });
    expect(acct.userId).toBe(userId);
    for (const bad of ["not-a-uuid", "5B0E7B39-3A7C-4F42-9D4E-1F2A3B4C5D6E", `${userId}|x`]) {
      await expectCode(createAccountKeys({ email: TEST_EMAIL, password: TEST_PASSWORD, userId: bad, kdf: newTestKdfParams() }), "invalid_input");
    }
  });

  it("refuses a server-supplied KDF downgrade (production floor) at login", async () => {
    disableWeakKdfForTests();
    try {
      const weak = { ...newKdfParams(), m: 1024, t: 1 };
      await expectCode(deriveLoginMaterial({ email: TEST_EMAIL, password: TEST_PASSWORD, kdf: weak }), "kdf_rejected");
      await expectCode(createAccountKeys({ email: TEST_EMAIL, password: TEST_PASSWORD, kdf: newTestKdfParams() }), "kdf_rejected");
    } finally {
      enableWeakKdfForTests();
    }
  });

  it("validates the KDF runner output length", async () => {
    const runner = async () => new Uint8Array(16);
    await expectCode(deriveLoginMaterial({ email: TEST_EMAIL, password: TEST_PASSWORD, kdf: newTestKdfParams(), runner }), "kdf_failed");
  });

  it("wipes the normalised password buffer handed to the runner", async () => {
    let seen: Uint8Array | null = null;
    const runner = async (pw: Uint8Array<ArrayBuffer>) => {
      seen = pw;
      return new Uint8Array(32).fill(1);
    };
    await deriveLoginMaterial({ email: TEST_EMAIL, password: TEST_PASSWORD, kdf: newTestKdfParams(), runner });
    expect(seen).not.toBeNull();
    expect(seen!.every((b) => b === 0)).toBe(true);
  });

  it("the package index does not expose test-only or low-level internals", () => {
    const names = Object.keys(cryptoIndex);
    for (const forbidden of ["enableWeakKdfForTests", "newTestKdfParams", "runArgon2id", "deriveMasterRootKeyInWorker"]) {
      expect(names).not.toContain(forbidden);
    }
    expect(names).toEqual(expect.arrayContaining(["createAccountKeys", "encryptRecord", "seal", "open", "lockKeyring"]));
  });
});
