import { describe, expect, it } from "vitest";
import { itemAad, keyringAad } from "@/lib/crypto/aad";
import { encryptJson } from "@/lib/crypto/aead";
import { deriveMasterKey } from "@/lib/crypto/kdf";
import { generateVaultKey, wrapKey } from "@/lib/crypto/keys";
import { randomToken } from "@/lib/crypto/random";
import type { KdfParams } from "@/lib/crypto/types";
import { exportBackup, restoreFromBackup, type BackupClient } from "@/components/settings/backup-service";

const USER = "7f0c1f7e-5d7a-4f43-9d6b-0b1a2c3d4e5f";
const PASSWORD = "Correct-Horse-42!";

type Row = Record<string, unknown>;
type Call = { name: string; args: Row };

function fakeClient(tables: Record<string, Row[]>, rpc: (name: string, args: Row) => { data: unknown; error: unknown }) {
  const calls: Call[] = [];
  const client = {
    from(table: string) {
      let rows = [...(tables[table] ?? [])];
      let single = false;
      const builder = {
        select: () => builder,
        eq: (column: string, value: unknown) => ((rows = rows.filter((row) => row[column] === value)), builder),
        gt: (column: string, value: number) => ((rows = rows.filter((row) => (row[column] as number) > value)), builder),
        order: () => builder,
        limit: (count: number) => ((rows = rows.slice(0, count)), builder),
        range: (from: number, to: number) => ((rows = rows.slice(from, to + 1)), builder),
        maybeSingle: () => ((single = true), builder),
        then: (resolve: (value: { data: unknown; error: null }) => void) => resolve({ data: single ? (rows[0] ?? null) : rows, error: null }),
      };
      return builder;
    },
    async rpc(name: string, args: Row = {}) {
      calls.push({ name, args });
      return rpc(name, args);
    },
  };
  return { client: client as unknown as BackupClient, calls };
}

async function seed() {
  const kdf: KdfParams = { alg: "argon2id", v: 19, memoryKiB: 19456, iterations: 2, parallelism: 1, salt: randomToken(16) };
  const vaultKey = await generateVaultKey();
  const wrapped = await wrapKey(vaultKey, await deriveMasterKey(PASSWORD, kdf), keyringAad(USER, "master"));
  const envelope = await encryptJson(vaultKey, { v: 1, data: { id: "n1" }, createdAt: "2026-11-01T00:00:00.000Z" }, itemAad(USER, "notes", "n1"));
  return {
    vaultKey,
    keyring: { user_id: USER, kdf, wrapped_key: wrapped },
    items: [{ id: "n1", collection: "notes", envelope, deleted: false, client_updated_at: null, revision: 1, seq: 1 }],
  };
}

const ok = (name: string) =>
  name === "vault_upsert_item"
    ? { data: { status: "ok", revision: 1, seq: 2 }, error: null }
    : name === "vault_session_active"
      ? { data: true, error: null }
      : { data: true, error: null };

describe("backup service security events", { timeout: 30_000 }, () => {
  it("records backup_exported after an export and backup_restored after a restore that wrote something", async () => {
    const seeded = await seed();
    const source = fakeClient({ vault_keyring: [seeded.keyring], vault_items: seeded.items, attachments: [] }, ok);
    const result = await exportBackup({ supabase: source.client, userId: USER, password: PASSWORD });
    expect(source.calls.filter((c) => c.name === "record_security_event").map((c) => c.args.p_kind)).toEqual(["backup_exported"]);

    const target = fakeClient({ vault_items: [], attachments: [] }, ok);
    const report = await restoreFromBackup({
      supabase: target.client,
      userId: USER,
      vaultKey: seeded.vaultKey,
      text: result.text,
      password: PASSWORD,
      mode: "skip-existing",
    });
    expect(report.items.restored).toBe(1);
    expect(target.calls.filter((c) => c.name === "record_security_event").map((c) => c.args.p_kind)).toEqual(["backup_restored"]);

    const again = fakeClient({ vault_items: [{ id: "n1", collection: "notes", deleted: false, revision: 1, seq: 1 }], attachments: [] }, ok);
    await restoreFromBackup({ supabase: again.client, userId: USER, vaultKey: seeded.vaultKey, text: result.text, password: PASSWORD, mode: "skip-existing" });
    expect(again.calls.some((c) => c.name === "record_security_event")).toBe(false);
  });

  it("does not fail an export when the event can't be recorded", async () => {
    const seeded = await seed();
    const { client } = fakeClient({ vault_keyring: [seeded.keyring], vault_items: seeded.items, attachments: [] }, (name) =>
      name === "record_security_event" ? { data: null, error: { message: "rate limited" } } : ok(name),
    );
    await expect(exportBackup({ supabase: client, userId: USER, password: PASSWORD })).resolves.toMatchObject({ summary: { itemCount: 1 } });
  });

  it("reports an ended session instead of a missing keyring, and aborts a restore on a revoked session", async () => {
    const seeded = await seed();
    const revoked = fakeClient({ vault_keyring: [], vault_items: [], attachments: [] }, (name) =>
      name === "vault_session_active" ? { data: false, error: null } : ok(name),
    );
    await expect(exportBackup({ supabase: revoked.client, userId: USER, password: PASSWORD })).rejects.toMatchObject({ code: "session_ended" });

    const source = fakeClient({ vault_keyring: [seeded.keyring], vault_items: seeded.items, attachments: [] }, ok);
    const { text } = await exportBackup({ supabase: source.client, userId: USER, password: PASSWORD });
    const target = fakeClient({ vault_items: [], attachments: [] }, (name) =>
      name === "vault_upsert_item" ? { data: null, error: { message: "VAULT_SESSION_REVOKED", code: "42501" } } : ok(name),
    );
    await expect(
      restoreFromBackup({ supabase: target.client, userId: USER, vaultKey: seeded.vaultKey, text, password: PASSWORD, mode: "skip-existing" }),
    ).rejects.toMatchObject({ code: "session_ended" });
  });
});
