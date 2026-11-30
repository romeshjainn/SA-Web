import "fake-indexeddb/auto";
import { afterEach, describe, expect, it } from "vitest";
import { createBackup, restoreBackup, type RestoreWriter } from "@/lib/backup";
import { createSyncEngine, type SyncEngine } from "@/lib/sync/engine";
import type { Contact, Credential, NoteItem, Preferences, VaultDocument } from "@/lib/types";
import { createVaultStore, type VaultStore, type VaultStoreSnapshot } from "@/lib/vault-store-core";
import { createFakeServices } from "../store/fake-engine";
import { FakeRemote } from "../sync/fake-remote";
import { PASSWORD, createTestVault, type TestVault } from "./fixtures";

const engines: SyncEngine[] = [];
const stores: VaultStore[] = [];

afterEach(async () => {
  await Promise.all(stores.splice(0).map((store) => store.dispose()));
  await Promise.all(engines.splice(0).map((engine) => engine.stop()));
});

const contact: Contact = { id: "ct-1", kind: "email", value: "me@example.com", label: "Personal" } as unknown as Contact;

const doc: VaultDocument = {
  id: "doc-1",
  type: "custom",
  customTypeLabel: "Gym membership",
  title: "Gym card",
  holder: "A. Person",
  number: "000123",
  issuer: "Gym",
  issuedOn: "2025-01-01",
  values: {},
  customFields: [{ id: "cf-1", label: "Locker", value: "007" }],
  files: [],
  updatedAt: "2026-11-01T10:00:00.000Z",
  tags: ["health", "monthly"],
  reminderDays: 30,
  favorite: true,
  links: [{ collection: "contacts", id: "ct-1" }],
} as unknown as VaultDocument;

const note: NoteItem = {
  id: "nt-1",
  type: "checklist",
  title: "Renewal steps",
  tags: ["todo"],
  pinned: true,
  createdAt: "2026-11-01T10:00:00.000Z",
  updatedAt: "2026-11-01T10:00:00.000Z",
  archived: false,
  favorite: true,
  category: "Admin",
  checklist: [
    { id: "c1", text: "Find old card", done: true },
    { id: "c2", text: "Pay fee", done: false },
  ],
  links: [{ collection: "documents", id: "doc-1" }],
} as unknown as NoteItem;

const login: Credential = {
  id: "cr-1",
  title: "Gym portal",
  username: "member0042",
  password: "s3cret-pass",
  contactId: "ct-1",
} as unknown as Credential;

function openVault(vault: TestVault, remote: FakeRemote) {
  const engine = createSyncEngine({
    userId: vault.userId,
    supabase: remote.client(),
    offlineEnabled: false,
    persistOfflineFlag: false,
    realtime: false,
    keyringCache: null,
  });
  engines.push(engine);
  const store = createVaultStore({ userId: vault.userId, vaultKey: vault.vaultKey, engine, services: createFakeServices() });
  stores.push(store);
  return { engine, store };
}

function sourceRows(remote: FakeRemote) {
  return [...remote.rows.values()].map((row) => ({
    id: row.id,
    collection: row.collection,
    envelope: row.envelope,
    deleted: row.deleted,
    client_updated_at: row.client_updated_at,
  }));
}

function serverWriter(remote: FakeRemote, failOn?: Set<string>): RestoreWriter {
  return {
    async writeItem(item) {
      if (failOn?.has(item.id)) throw new Error("network dropped");
      const result = remote.upsert({
        p_id: item.id,
        p_collection: item.collection,
        p_envelope: item.envelope,
        p_base_revision: remote.rows.get(item.id)?.revision ?? 0,
        p_deleted: false,
        p_client_updated_at: item.clientUpdatedAt,
      });
      if (result.status !== "ok") throw new Error("conflict");
    },
    async writeAttachment() {
      throw new Error("no attachments in this drill");
    },
  };
}

function comparable(snapshot: VaultStoreSnapshot) {
  const { state, meta } = snapshot;
  return {
    contacts: state.contacts,
    documents: state.documents,
    notes: state.notes,
    credentials: state.credentials,
    preferences: state.preferences,
    profileName: state.profile.name,
    createdAt: Object.fromEntries(Object.entries(meta).map(([id, m]) => [id, m.createdAt])),
  };
}

describe("restore drill: create, export, wipe, restore, compare", { timeout: 30_000 }, () => {
  it("round-trips every item including links, tags, checklists and custom labels, and resumes an interrupted restore", async () => {
    const vault = await createTestVault();
    const original = new FakeRemote();
    const source = openVault(vault, original);
    await source.store.hydrate();
    source.store.save("contacts", contact);
    source.store.save("documents", doc);
    source.store.save("notes", note);
    source.store.save("credentials", login);
    source.store.updateProfile({ name: "A. Person" });
    source.store.setPreference("maskByDefault", false as Preferences["maskByDefault"]);
    await source.store.flush();
    expect(await source.engine.syncNow()).toMatchObject({ state: "idle", pending: 0 });
    const before = comparable(source.store.getSnapshot());
    expect(before.documents[0]).toMatchObject({ tags: ["health", "monthly"], links: [{ collection: "contacts", id: "ct-1" }] });
    expect(before.notes[0].checklist).toHaveLength(2);

    const backup = await createBackup({ userId: vault.userId, vaultKey: vault.vaultKey, keyring: vault.keyring, rows: sourceRows(original) });
    expect(backup.failures).toEqual([]);
    expect(backup.summary.itemCount).toBe(6);
    expect(backup.text).not.toContain("Renewal steps");
    expect(backup.text).not.toContain("s3cret-pass");

    const wiped = new FakeRemote();
    const interrupted = await restoreBackup({
      text: backup.text,
      password: PASSWORD,
      userId: vault.userId,
      vaultKey: vault.vaultKey,
      writer: serverWriter(wiped, new Set(["nt-1", "cr-1"])),
    });
    expect(interrupted).toMatchObject({ complete: false, items: { restored: 4, skipped: 0, failed: 2 } });
    expect(interrupted.failures.map((f) => [f.id, f.reason]).sort()).toEqual([
      ["cr-1", "write_failed"],
      ["nt-1", "write_failed"],
    ]);

    const resumed = await restoreBackup({
      text: backup.text,
      password: PASSWORD,
      userId: vault.userId,
      vaultKey: vault.vaultKey,
      existing: { itemIds: [...wiped.rows.keys()] },
      writer: serverWriter(wiped),
    });
    expect(resumed).toMatchObject({ complete: true, items: { restored: 2, skipped: 4, failed: 0 } });
    expect(wiped.rows.size).toBe(6);
    expect([...wiped.rows.values()].every((row) => row.revision === 1)).toBe(true);

    const restored = openVault(vault, wiped);
    await restored.store.hydrate();
    expect(restored.store.getSnapshot().phase).toBe("ready");
    expect(comparable(restored.store.getSnapshot())).toEqual(before);

    const overwrite = await restoreBackup({
      text: backup.text,
      password: PASSWORD,
      userId: vault.userId,
      vaultKey: vault.vaultKey,
      mode: "overwrite",
      existing: { itemIds: [...wiped.rows.keys()] },
      writer: serverWriter(wiped),
    });
    expect(overwrite).toMatchObject({ complete: true, items: { restored: 6, skipped: 0, failed: 0 } });
    expect(wiped.rows.size).toBe(6);
    await restored.engine.syncNow();
    expect(comparable(restored.store.getSnapshot())).toEqual(before);
  });

  it("refuses a backup with the wrong password or a modified body before writing anything", async () => {
    const vault = await createTestVault();
    const remote = new FakeRemote();
    const { store, engine } = openVault(vault, remote);
    await store.hydrate();
    store.save("notes", note);
    await store.flush();
    await engine.syncNow();
    const backup = await createBackup({ userId: vault.userId, vaultKey: vault.vaultKey, keyring: vault.keyring, rows: sourceRows(remote) });
    const target = new FakeRemote();
    const args = { userId: vault.userId, vaultKey: vault.vaultKey, writer: serverWriter(target) };
    await expect(restoreBackup({ ...args, text: backup.text, password: "wrong password!" })).rejects.toMatchObject({ code: "wrong_password" });
    const parsed = JSON.parse(backup.text);
    parsed.createdAt = "2020-01-01T00:00:00.000Z";
    await expect(restoreBackup({ ...args, text: JSON.stringify(parsed), password: PASSWORD })).rejects.toMatchObject({ code: "tampered" });
    await expect(restoreBackup({ ...args, text: backup.text.slice(0, 200), password: PASSWORD })).rejects.toMatchObject({ code: "corrupted" });
    await expect(restoreBackup({ ...args, text: JSON.stringify({ ...parsed, version: 2 }), password: PASSWORD })).rejects.toMatchObject({
      code: "unsupported_version",
    });
    expect(target.rows.size).toBe(0);
  });

  it("aborts the whole restore on a fatal writer error such as an ended session", async () => {
    const vault = await createTestVault();
    const remote = new FakeRemote();
    const { store, engine } = openVault(vault, remote);
    await store.hydrate();
    store.save("notes", note);
    store.save("contacts", contact);
    await store.flush();
    await engine.syncNow();
    const backup = await createBackup({ userId: vault.userId, vaultKey: vault.vaultKey, keyring: vault.keyring, rows: sourceRows(remote) });
    let writes = 0;
    const fatal = Object.assign(new Error("Your session ended."), { fatal: true });
    await expect(
      restoreBackup({
        text: backup.text,
        password: PASSWORD,
        userId: vault.userId,
        vaultKey: vault.vaultKey,
        writer: {
          async writeItem() {
            writes++;
            throw fatal;
          },
          async writeAttachment() {},
        },
      }),
    ).rejects.toBe(fatal);
    expect(writes).toBe(1);
  });
});
