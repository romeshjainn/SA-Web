import { CryptoError } from "@/core/crypto/errors";
import { importRootKey } from "@/core/crypto/hkdf";
import {
  createKeyringFromVaultKey,
  getKeyring,
  isKeyringUnlocked,
  lockKeyring,
  requireKeyring,
  setKeyring,
  subscribeKeyringLock,
} from "@/core/crypto/keyring";
import { randomBytes } from "@/core/crypto/random";
import { decryptRecord, encryptRecord, MAX_RECORD_PLAINTEXT_BYTES } from "@/core/crypto/records";
import type { RecordAadFields, VaultKeyring } from "@/core/crypto/types";
import { CANARY, caught, expectNoCanary } from "./helpers";

async function newKeyring(): Promise<VaultKeyring> {
  return createKeyringFromVaultKey(await importRootKey(randomBytes(32)));
}

const ctxA: RecordAadFields = { purpose: "record", ownerId: "user-a", recordType: "note", recordId: "rec-a", revision: 3 };
const ctxB: RecordAadFields = { ...ctxA, recordId: "rec-b" };
const body = { title: "Synthetic note", secret: CANARY, n: 42, nested: { ok: true } };

async function expectFail(p: Promise<unknown>, code = "decryption_failed"): Promise<void> {
  const err = await caught(() => p);
  expect(err).toBeInstanceOf(CryptoError);
  expect((err as CryptoError).code).toBe(code);
  expectNoCanary((err as Error).message);
}

afterEach(() => lockKeyring());

describe("VaultKeyring", () => {
  it("derives non-extractable AES-GCM subkeys with purpose-specific usages", async () => {
    const kr = await newKeyring();
    expect(kr.unlocked).toBe(true);
    const iwk = kr.subkey("item-wrap");
    expect(iwk.extractable).toBe(false);
    expect(iwk.algorithm).toMatchObject({ name: "AES-GCM", length: 256 });
    expect([...iwk.usages].sort()).toEqual(["unwrapKey", "wrapKey"]);
    for (const p of ["local-store", "search-index", "backup"] as const) {
      const k = kr.subkey(p);
      expect(k.extractable).toBe(false);
      expect([...k.usages].sort()).toEqual(["decrypt", "encrypt"]);
    }
    expect(() => kr.subkey("nope" as never)).toThrow(CryptoError);
  });

  it("wipe() locks it: subkey() throws 'locked'", async () => {
    const kr = await newKeyring();
    kr.wipe();
    expect(kr.unlocked).toBe(false);
    const err = (() => {
      try {
        kr.subkey("item-wrap");
      } catch (e) {
        return e;
      }
      return null;
    })();
    expect((err as CryptoError).code).toBe("locked");
  });

  it("cannot be serialised", async () => {
    const kr = await newKeyring();
    expect(() => JSON.stringify(kr)).toThrow(CryptoError);
    expect(String(kr)).toBe("[VaultKeyring]");
    expect(Object.keys(kr)).toEqual([]);
  });

  it("singleton: set, get, lock, subscribe; replacing wipes the previous keyring", async () => {
    const events: boolean[] = [];
    const unsubscribe = subscribeKeyringLock((u) => events.push(u));
    const a = await newKeyring();
    const b = await newKeyring();
    expect(getKeyring()).toBeNull();
    expect(() => requireKeyring()).toThrow(CryptoError);
    setKeyring(a);
    expect(getKeyring()).toBe(a);
    setKeyring(b);
    expect(a.unlocked).toBe(false);
    expect(isKeyringUnlocked()).toBe(true);
    lockKeyring();
    expect(b.unlocked).toBe(false);
    expect(getKeyring()).toBeNull();
    unsubscribe();
    setKeyring(await newKeyring());
    expect(events).toEqual([true, true, false]);
  });

  it("a throwing listener cannot prevent locking", async () => {
    const unsubscribe = subscribeKeyringLock(() => {
      throw new Error("listener failure");
    });
    const kr = await newKeyring();
    try {
      setKeyring(kr);
      lockKeyring();
      expect(kr.unlocked).toBe(false);
      expect(getKeyring()).toBeNull();
    } finally {
      unsubscribe();
    }
  });

  it("setKeyring refuses a locked keyring", async () => {
    const kr = await newKeyring();
    kr.wipe();
    expect(() => setKeyring(kr)).toThrow(CryptoError);
  });
});

describe("record encryption", () => {
  it("round-trips and hides plaintext", async () => {
    const kr = await newKeyring();
    const ct = await encryptRecord({ keyring: kr, ctx: ctxA, plaintext: body });
    expect(ct.v).toBe(1);
    expectNoCanary(ct, ["Synthetic note"]);
    expect(await decryptRecord({ keyring: kr, ctx: ctxA, ciphertext: ct })).toEqual(body);
  });

  it("uses a fresh DEK and IVs on every write", async () => {
    const kr = await newKeyring();
    const a = await encryptRecord({ keyring: kr, ctx: ctxA, plaintext: body });
    const b = await encryptRecord({ keyring: kr, ctx: ctxA, plaintext: body });
    expect(a.dek.ct).not.toBe(b.dek.ct);
    expect(a.body.ct).not.toBe(b.body.ct);
    expect(a.dek.iv).not.toBe(b.dek.iv);
    expect(a.body.iv).not.toBe(b.body.iv);
  });

  it("fails when moved to another record, owner, type, purpose or revision (rollback)", async () => {
    const kr = await newKeyring();
    const ct = await encryptRecord({ keyring: kr, ctx: ctxA, plaintext: body });
    for (const ctx of [
      ctxB,
      { ...ctxA, ownerId: "user-b" },
      { ...ctxA, recordType: "password" },
      { ...ctxA, purpose: "share" },
      { ...ctxA, revision: 4 },
      { ...ctxA, revision: 2 },
    ]) {
      await expectFail(decryptRecord({ keyring: kr, ctx, ciphertext: ct }));
    }
  });

  it("fails when DEK wraps or bodies are swapped between records", async () => {
    const kr = await newKeyring();
    const a = await encryptRecord({ keyring: kr, ctx: ctxA, plaintext: body });
    const b = await encryptRecord({ keyring: kr, ctx: ctxB, plaintext: { other: 1 } });
    await expectFail(decryptRecord({ keyring: kr, ctx: ctxA, ciphertext: { ...a, dek: b.dek } }));
    await expectFail(decryptRecord({ keyring: kr, ctx: ctxA, ciphertext: { ...a, body: b.body } }));
    await expectFail(decryptRecord({ keyring: kr, ctx: ctxB, ciphertext: { ...b, dek: a.dek } }));
  });

  it("fails under a different vault key, and on malformed payloads", async () => {
    const kr = await newKeyring();
    const ct = await encryptRecord({ keyring: kr, ctx: ctxA, plaintext: body });
    await expectFail(decryptRecord({ keyring: await newKeyring(), ctx: ctxA, ciphertext: ct }));
    for (const bad of [null, {}, { ...ct, v: 2 }, { v: 1, dek: ct.dek }, { ...ct, extra: true }, "x"]) {
      await expectFail(decryptRecord({ keyring: kr, ctx: ctxA, ciphertext: bad }));
    }
  });

  it("enforces the plaintext size limit and rejects non-JSON values", async () => {
    const kr = await newKeyring();
    const big = { s: "a".repeat(MAX_RECORD_PLAINTEXT_BYTES) };
    await expectFail(encryptRecord({ keyring: kr, ctx: ctxA, plaintext: big }), "payload_too_large");
    await expectFail(encryptRecord({ keyring: kr, ctx: ctxA, plaintext: undefined }), "invalid_input");
    await expectFail(encryptRecord({ keyring: kr, ctx: ctxA, plaintext: { n: BigInt(1) } }), "invalid_input");
  });

  it("refuses to encrypt or decrypt with a locked keyring", async () => {
    const kr = await newKeyring();
    const ct = await encryptRecord({ keyring: kr, ctx: ctxA, plaintext: body });
    kr.wipe();
    await expectFail(encryptRecord({ keyring: kr, ctx: ctxA, plaintext: body }), "locked");
    await expectFail(decryptRecord({ keyring: kr, ctx: ctxA, ciphertext: ct }), "locked");
  });
});
