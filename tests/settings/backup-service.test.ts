import { describe, expect, it } from "vitest";
import { itemAad, keyringAad } from "@/lib/crypto/aad";
import { decryptJson, encryptJson } from "@/lib/crypto/aead";
import { deriveMasterKey } from "@/lib/crypto/kdf";
import { generateVaultKey, wrapKey } from "@/lib/crypto/keys";
import { randomToken } from "@/lib/crypto/random";
import type { Envelope, KdfParams } from "@/lib/crypto/types";
import type { RestoredAttachment } from "@/lib/backup";
import {
  BackupServiceError,
  createRestoreWriter,
  exportBackup,
  fetchItemRows,
  fetchStorageUsage,
  restoreFromBackup,
  unlockExtractableVaultKey,
  type BackupClient,
} from "@/components/settings/backup-service";

const USER = "7f0c1f7e-5d7a-4f43-9d6b-0b1a2c3d4e5f";
const TARGET = "11111111-2222-4333-8444-555555555555";
const PASSWORD = "Correct-Horse-42!";

type Row = Record<string, unknown>;
type Tables = Record<string, Row[]>;

function fastKdf(): KdfParams {
  return { alg: "argon2id", v: 19, memoryKiB: 19456, iterations: 2, parallelism: 1, salt: randomToken(16) };
}

function fakeClient(tables: Tables, rpcResult?: (args: Row) => { data: unknown; error: unknown }) {
  const rpcCalls: Row[] = [];
  const client = {
    from(table: string) {
      let rows = [...(tables[table] ?? [])];
      let single = false;
      const builder = {
        select: () => builder,
        eq(column: string, value: unknown) {
          rows = rows.filter((row) => row[column] === value);
          return builder;
        },
        gt(column: string, value: number) {
          rows = rows.filter((row) => (row[column] as number) > value);
          return builder;
        },
        order(column: string) {
          rows.sort((a, b) => (a[column] as number | string) > (b[column] as number | string) ? 1 : -1);
          return builder;
        },
        limit(count: number) {
          rows = rows.slice(0, count);
          return builder;
        },
        range(from: number, to: number) {
          rows = rows.slice(from, to + 1);
          return builder;
        },
        maybeSingle() {
          single = true;
          return builder;
        },
        then(resolve: (value: { data: unknown; error: null }) => void) {
          resolve({ data: single ? (rows[0] ?? null) : rows, error: null });
        },
      };
      return builder;
    },
    async rpc(_name: string, args: Row) {
      rpcCalls.push(args);
      return rpcResult ? rpcResult(args) : { data: { status: "ok", revision: 1, seq: 1 }, error: null };
    },
  };
  return { client: client as unknown as BackupClient, rpcCalls };
}

async function seedVault(userId: string, password: string) {
  const kdf = fastKdf();
  const vaultKey = await generateVaultKey();
  const masterKey = await deriveMasterKey(password, kdf);
  const wrapped = await wrapKey(vaultKey, masterKey, keyringAad(userId, "master"));
  return { kdf, vaultKey, keyring: { user_id: userId, kdf, wrapped_key: wrapped } };
}

describe("unlockExtractableVaultKey", () => {
  it("unwraps an extractable key with the right password and rejects a wrong one", async () => {
    const seeded = await seedVault(USER, PASSWORD);
    const { client } = fakeClient({ vault_keyring: [seeded.keyring] });
    const { vaultKey } = await unlockExtractableVaultKey(client, USER, PASSWORD);
    expect(vaultKey.extractable).toBe(true);
    await expect(unlockExtractableVaultKey(client, USER, "wrong password")).rejects.toMatchObject({ code: "wrong_password" });
  });

  it("reports a missing keyring", async () => {
    const { client } = fakeClient({ vault_keyring: [] });
    await expect(unlockExtractableVaultKey(client, USER, PASSWORD)).rejects.toBeInstanceOf(BackupServiceError);
  });
});

describe("row fetching", () => {
  it("pages vault items by seq", async () => {
    const items = Array.from({ length: 1203 }, (_, index) => ({ id: `i${index}`, seq: index + 1, revision: 1, deleted: false }));
    const { client } = fakeClient({ vault_items: items });
    const rows = await fetchItemRows(client);
    expect(rows).toHaveLength(1203);
    expect(new Set(rows.map((row) => row.id)).size).toBe(1203);
  });

  it("sums only live attachments for storage usage", async () => {
    const { client } = fakeClient({
      attachments: [
        { id: "a", size_bytes: 1000, deleted: false },
        { id: "b", size_bytes: 500, deleted: true },
        { id: "c", size_bytes: 24, deleted: false },
      ],
    });
    expect(await fetchStorageUsage(client)).toEqual({ bytes: 1024, files: 2 });
  });
});

describe("createRestoreWriter", () => {
  const item = { id: "doc-1", collection: "documents" as const, envelope: { v: 1, iv: "a", ct: "b" } as Envelope, clientUpdatedAt: "2026-01-01T00:00:00.000Z", exists: true };

  it("uses the stored revision as the base, or 0 for new items", async () => {
    const { client, rpcCalls } = fakeClient({});
    const writer = createRestoreWriter(client, USER, new Map([["doc-1", 4]]));
    await writer.writeItem(item);
    await writer.writeItem({ ...item, id: "doc-2", exists: false });
    expect(rpcCalls.map((call) => call.p_base_revision)).toEqual([4, 0]);
    expect(rpcCalls[0]).toMatchObject({ p_id: "doc-1", p_collection: "documents", p_deleted: false });
  });

  it("throws on conflicts and maps quota errors", async () => {
    const conflict = fakeClient({}, () => ({ data: { status: "conflict" }, error: null }));
    await expect(createRestoreWriter(conflict.client, USER, new Map()).writeItem(item)).rejects.toThrow();
    const quota = fakeClient({}, () => ({ data: null, error: { message: "VAULT_QUOTA_EXCEEDED: over" } }));
    await expect(createRestoreWriter(quota.client, USER, new Map()).writeItem(item)).rejects.toThrow("VAULT_QUOTA_EXCEEDED");
  });

  it("treats an existing attachment as present", async () => {
    const { client } = fakeClient({});
    const attachment = { id: "a", exists: true } as RestoredAttachment;
    await expect(createRestoreWriter(client, USER, new Map()).writeAttachment(attachment)).resolves.toBeUndefined();
  });

  it("refuses to keep an existing attachment when the backup copy was re-keyed", async () => {
    const { client } = fakeClient({});
    const attachment = { id: "a", exists: true, rekeyed: true } as RestoredAttachment;
    await expect(createRestoreWriter(client, USER, new Map()).writeAttachment(attachment)).rejects.toThrow();
  });
});

describe("export and restore round trip", () => {
  it("exports items and restores them re-encrypted for another account", async () => {
    const source = await seedVault(USER, PASSWORD);
    const values = [
      { id: "doc-1", collection: "documents", data: { title: "Passport" } },
      { id: "note-1", collection: "notes", data: { body: "hello" } },
    ];
    const rows = await Promise.all(
      values.map(async (value, index) => ({
        id: value.id,
        collection: value.collection,
        envelope: await encryptJson(source.vaultKey, value.data, itemAad(USER, value.collection, value.id)),
        deleted: false,
        client_updated_at: "2026-11-01T00:00:00.000Z",
        revision: 1,
        seq: index + 1,
      })),
    );
    rows.push({ id: "gone", collection: "notes", envelope: null as unknown as Envelope, deleted: true, client_updated_at: null as unknown as string, revision: 3, seq: 9 });
    const { client } = fakeClient({ vault_keyring: [source.keyring], vault_items: rows, attachments: [] });

    const phases: string[] = [];
    const result = await exportBackup({ supabase: client, userId: USER, password: PASSWORD, onProgress: (p) => phases.push(p.phase) });
    expect(result.summary.itemCount).toBe(2);
    expect(result.failures).toEqual([]);
    expect(phases).toContain("items");
    expect(result.text).not.toContain("Passport");

    const target = await seedVault(TARGET, "Target-Password-9");
    const targetKey = await crypto.subtle.importKey("raw", await crypto.subtle.exportKey("raw", target.vaultKey), "AES-GCM", false, ["encrypt", "decrypt"]);
    const restore = fakeClient({ vault_items: [{ id: "note-1", collection: "notes", deleted: false, revision: 7, seq: 1 }], attachments: [] });

    const skip = await restoreFromBackup({ supabase: restore.client, userId: TARGET, vaultKey: targetKey, text: result.text, password: PASSWORD, mode: "skip-existing" });
    expect(skip.items).toEqual({ restored: 1, skipped: 1, failed: 0 });
    expect(skip.complete).toBe(true);
    const written = restore.rpcCalls[0];
    expect(written.p_id).toBe("doc-1");
    expect(written.p_base_revision).toBe(0);
    await expect(decryptJson(targetKey, written.p_envelope as Envelope, itemAad(TARGET, "documents", "doc-1"))).resolves.toEqual({ title: "Passport" });

    const overwrite = fakeClient({ vault_items: [{ id: "note-1", collection: "notes", deleted: false, revision: 7, seq: 1 }], attachments: [] });
    const replaced = await restoreFromBackup({ supabase: overwrite.client, userId: TARGET, vaultKey: targetKey, text: result.text, password: PASSWORD, mode: "overwrite" });
    expect(replaced.items.restored).toBe(2);
    expect(overwrite.rpcCalls.find((call) => call.p_id === "note-1")?.p_base_revision).toBe(7);

    await expect(
      restoreFromBackup({ supabase: restore.client, userId: TARGET, vaultKey: targetKey, text: result.text, password: "nope", mode: "skip-existing" }),
    ).rejects.toMatchObject({ code: "wrong_password" });
  });
});
