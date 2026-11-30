import { afterEach, describe, expect, it, vi } from "vitest";
import { keyringAad } from "@/lib/crypto/aad";
import { generateVaultKey, wrapKey } from "@/lib/crypto/keys";
import { randomToken } from "@/lib/crypto/random";
import type { KdfParams } from "@/lib/crypto/types";
import { createBackup, restoreBackup } from "@/lib/backup";
import { unlockExtractableVaultKey, type BackupClient } from "@/components/settings/backup-service";

const kdfControl = vi.hoisted(() => ({ fail: false }));

vi.mock("@/lib/crypto/kdf", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/crypto/kdf")>();
  return {
    ...original,
    deriveMasterKey: (...args: Parameters<typeof original.deriveMasterKey>) =>
      kdfControl.fail ? Promise.reject(new RangeError("WebAssembly.Memory(): could not allocate memory")) : original.deriveMasterKey(...args),
  };
});

const { deriveMasterKey } = await import("@/lib/crypto/kdf");

const USER = "7f0c1f7e-5d7a-4f43-9d6b-0b1a2c3d4e5f";
const PASSWORD = "Correct-Horse-42!";

async function seed() {
  const kdf: KdfParams = { alg: "argon2id", v: 19, memoryKiB: 19456, iterations: 2, parallelism: 1, salt: randomToken(16) };
  const vaultKey = await generateVaultKey();
  const wrapped = await wrapKey(vaultKey, await deriveMasterKey(PASSWORD, kdf), keyringAad(USER, "master"));
  return { vaultKey, keyring: { user_id: USER, kdf, wrapped_key: wrapped } };
}

function keyringClient(keyring: unknown): BackupClient {
  const builder = {
    select: () => builder,
    eq: () => builder,
    maybeSingle: () => builder,
    then: (resolve: (value: { data: unknown; error: null }) => void) => resolve({ data: keyring, error: null }),
  };
  return { from: () => builder, rpc: async () => ({ data: true, error: null }) } as unknown as BackupClient;
}

afterEach(() => {
  kdfControl.fail = false;
});

describe("key derivation failures", { timeout: 30_000 }, () => {
  it("are not reported as a wrong master password when unlocking for a backup", async () => {
    const seeded = await seed();
    const client = keyringClient(seeded.keyring);
    kdfControl.fail = true;
    await expect(unlockExtractableVaultKey(client, USER, PASSWORD)).rejects.toMatchObject({ code: "key_derivation_failed" });
    kdfControl.fail = false;
    await expect(unlockExtractableVaultKey(client, USER, PASSWORD)).resolves.toMatchObject({ keyring: seeded.keyring });
    await expect(unlockExtractableVaultKey(client, USER, "wrong password")).rejects.toMatchObject({ code: "wrong_password" });
  });

  it("are not reported as a wrong backup password when restoring", async () => {
    const seeded = await seed();
    const { text } = await createBackup({
      userId: USER,
      vaultKey: seeded.vaultKey,
      keyring: { kdf: seeded.keyring.kdf, wrapped_key: seeded.keyring.wrapped_key },
      rows: [],
    });
    const writer = { writeItem: async () => undefined, writeAttachment: async () => undefined };
    kdfControl.fail = true;
    await expect(restoreBackup({ text, password: PASSWORD, userId: USER, vaultKey: seeded.vaultKey, writer })).rejects.toMatchObject({
      code: "key_derivation_failed",
    });
    kdfControl.fail = false;
    await expect(restoreBackup({ text, password: PASSWORD, userId: USER, vaultKey: seeded.vaultKey, writer })).resolves.toMatchObject({ complete: true });
  });
});
