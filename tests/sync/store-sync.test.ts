import { afterEach, describe, expect, it } from "vitest";
import { generateVaultKey } from "@/lib/crypto/keys";
import type { RemoteChangeBatch, SyncConflict } from "@/lib/sync/types";
import type { NoteItem } from "@/lib/types";
import { createVaultStore, type VaultStore } from "@/lib/vault-store-core";
import { createFakeEngine, createFakeServices, encryptedRow, USER_ID, type FakeEngine } from "../store/fake-engine";

const stores: VaultStore[] = [];

afterEach(async () => {
  await Promise.all(stores.splice(0).map((store) => store.dispose()));
});

const note = (id: string, title = "Note"): NoteItem => ({ id, title, body: "" }) as unknown as NoteItem;

async function setup(engine: FakeEngine = createFakeEngine()) {
  const vaultKey = await generateVaultKey();
  const listeners: ((batch: RemoteChangeBatch) => void)[] = [];
  const original = engine.onRemoteChanges;
  engine.onRemoteChanges = (listener) => {
    listeners.push(listener);
    return original(listener);
  };
  const store = createVaultStore({ userId: USER_ID, vaultKey, engine, services: createFakeServices(), finalizeDelayMs: 0 });
  stores.push(store);
  await store.hydrate();
  const conflict = (batch: Partial<RemoteChangeBatch>) =>
    listeners.forEach((listener) => listener({ source: "conflict", rows: [], conflicts: [], ...batch }));
  return { store, engine, vaultKey, conflict };
}

const conflictOf = (id: string, extra: Partial<SyncConflict> = {}): SyncConflict => ({
  id,
  collection: "notes",
  winner: "server",
  localClientUpdatedAt: null,
  serverClientUpdatedAt: null,
  serverRevision: 2,
  ...extra,
});

describe("optimistic writes", () => {
  it("rolls an edit back when it can't be saved on this device", async () => {
    const { store, engine } = await setup();
    store.save("notes", note("n1", "First"));
    await store.flush();
    const enqueue = engine.enqueue;
    engine.enqueue = async () => {
      throw new Error("disk full");
    };
    store.save("notes", note("n1", "Second"));
    store.save("notes", note("n2", "New"));
    expect(store.getSnapshot().state.notes.map((n) => n.title).sort()).toEqual(["New", "Second"]);
    await store.flush();
    expect(store.getSnapshot().state.notes.map((n) => n.title)).toEqual(["First"]);
    expect(store.getSnapshot().localError).toContain("undone");
    engine.enqueue = enqueue;
  });

  it("keeps a newer successful edit when an older write fails", async () => {
    const { store, engine } = await setup();
    const enqueue = engine.enqueue;
    let first = true;
    engine.enqueue = async (change) => {
      if (first) {
        first = false;
        throw new Error("transient");
      }
      return enqueue(change);
    };
    store.save("notes", note("n1", "A"));
    store.save("notes", note("n1", "B"));
    await store.flush();
    expect(store.getSnapshot().state.notes.map((n) => n.title)).toEqual(["B"]);
  });

  it("marks access-only writes so the engine can treat their conflicts as minor", async () => {
    const { store, engine } = await setup();
    store.save("notes", note("n1"));
    await store.flush();
    store.markAccessed("notes", "n1");
    await store.flush();
    expect(engine.enqueued.at(-1)).toMatchObject({ id: "n1", touch: true });
    expect(engine.enqueued[0].touch).toBeUndefined();
  });
});

describe("conflict notices", () => {
  it("counts visible conflicts, ignores minor ones and records whether the loser was preserved", async () => {
    const { store, conflict } = await setup();
    conflict({ conflicts: [conflictOf("a", { minor: true })] });
    expect(store.getSnapshot().conflicts).toBe(0);
    conflict({ conflicts: [conflictOf("a", { preserved: true }), conflictOf("b", { winner: "local" }), conflictOf("c")] });
    const snapshot = store.getSnapshot();
    expect(snapshot.conflicts).toBe(3);
    expect(snapshot.recentConflicts).toEqual([
      { id: "a", collection: "notes", winner: "server", preserved: true },
      { id: "b", collection: "notes", winner: "local", preserved: true },
      { id: "c", collection: "notes", winner: "server", preserved: false },
    ]);
  });

  it("applies the winning row that arrives with the conflict", async () => {
    const { store, vaultKey, conflict } = await setup();
    store.save("notes", note("n1", "Mine"));
    await store.flush();
    const row = await encryptedRow(vaultKey, "notes", note("n1", "Theirs") as unknown as Record<string, unknown>);
    conflict({ rows: [row], conflicts: [conflictOf("n1", { preserved: true })] });
    await expect.poll(() => store.getSnapshot().state.notes[0]?.title).toBe("Theirs");
    expect(store.getSnapshot().conflicts).toBe(1);
  });
});

describe("ending a session", () => {
  it("wipes decrypted data from memory and refuses further writes", async () => {
    const { store, engine, vaultKey } = await setup(createFakeEngine());
    const row = await encryptedRow(vaultKey, "notes", note("n1", "Secret") as unknown as Record<string, unknown>);
    engine.emitRemote([row]);
    await expect.poll(() => store.getSnapshot().state.notes.length).toBe(1);
    store.endSession();
    const snapshot = store.getSnapshot();
    expect(snapshot).toMatchObject({ phase: "error", sessionEnded: true });
    expect(snapshot.state.notes).toEqual([]);
    const before = engine.enqueued.length;
    store.save("notes", note("n2"));
    await store.flush();
    expect(engine.enqueued.length).toBe(before);
    engine.emitRemote([await encryptedRow(vaultKey, "notes", note("n3") as unknown as Record<string, unknown>)]);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(store.getSnapshot().state.notes).toEqual([]);
  });
});
