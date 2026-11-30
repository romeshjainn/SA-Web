import { afterEach, describe, expect, it } from "vitest";
import { decryptJson } from "@/lib/crypto/aead";
import { itemAad } from "@/lib/crypto/aad";
import { generateVaultKey } from "@/lib/crypto/keys";
import type { Envelope } from "@/lib/crypto/types";
import type { ItemRef } from "@/lib/types";
import { buildRelationIndex, relatedOf } from "@/lib/relations";
import { createVaultStore, type VaultStore } from "@/lib/vault-store-core";
import { createFakeEngine, createFakeServices, encryptedRow, USER_ID, type FakeEngine } from "./fake-engine";
import { account, contact, debitCard, doc, note, vehicle } from "../relations/fixtures";

let store: VaultStore | null = null;

afterEach(async () => {
  await store?.dispose();
  store = null;
});

const ref = (collection: ItemRef["collection"], id: string): ItemRef => ({ collection, id });

async function setup(rows: Awaited<ReturnType<typeof encryptedRow>>[], key: CryptoKey) {
  const engine = createFakeEngine(rows);
  store = createVaultStore({ userId: USER_ID, vaultKey: key, engine, services: createFakeServices(), finalizeDelayMs: 0 });
  await store.hydrate();
  return { engine, store };
}

async function lastPayload(key: CryptoKey, engine: FakeEngine, id: string) {
  const change = [...engine.enqueued].reverse().find((entry) => entry.id === id);
  expect(change?.envelope).toBeTruthy();
  return decryptJson<{ data: Record<string, unknown> }>(key, change!.envelope as Envelope, itemAad(USER_ID, change!.collection, id));
}

describe("vault store links", () => {
  it("links items on the owner through the encrypted write path", async () => {
    const key = await generateVaultKey();
    const { engine, store } = await setup(
      [await encryptedRow(key, "notes", note("n1")), await encryptedRow(key, "documents", doc("d1")), await encryptedRow(key, "vehicles", vehicle("v1"))],
      key
    );

    const added = store.link(ref("notes", "n1"), [ref("documents", "d1"), ref("vehicles", "v1"), ref("documents", "d1"), ref("notes", "n1")]);
    expect(added).toBe(2);
    expect(store.getSnapshot().state.notes[0].links).toEqual([ref("documents", "d1"), ref("vehicles", "v1")]);
    await store.flush();

    expect(engine.enqueued).toHaveLength(1);
    expect(JSON.stringify(engine.enqueued[0])).not.toContain("documents");
    const payload = await lastPayload(key, engine, "n1");
    expect(payload.data.links).toEqual([ref("documents", "d1"), ref("vehicles", "v1")]);

    const index = buildRelationIndex(store.getSnapshot().state);
    expect(relatedOf(index, ref("documents", "d1")).map((r) => r.ref)).toEqual([ref("notes", "n1")]);
  });

  it("ignores missing owners, missing or mismatched targets and existing reverse links", async () => {
    const key = await generateVaultKey();
    const { engine, store } = await setup(
      [
        await encryptedRow(key, "notes", note("n1")),
        await encryptedRow(key, "documents", doc("d1", { links: [ref("notes", "n1")] })),
        await encryptedRow(key, "contacts", contact("c1")),
      ],
      key
    );

    expect(store.link(ref("notes", "missing"), [ref("documents", "d1")])).toBe(0);
    expect(store.link(ref("documents", "n1"), [ref("contacts", "c1")])).toBe(0);
    expect(store.link(ref("notes", "n1"), [ref("documents", "gone"), ref("notes", "c1"), ref("documents", "d1")])).toBe(0);
    await store.flush();
    expect(engine.enqueued).toHaveLength(0);
    expect(store.getSnapshot().state.notes[0].links).toBeUndefined();
  });

  it("unlinks from whichever side owns the link and undo restores it on the current item", async () => {
    const key = await generateVaultKey();
    const { engine, store } = await setup(
      [
        await encryptedRow(key, "notes", note("n1")),
        await encryptedRow(key, "documents", doc("d1", { links: [ref("notes", "n1"), ref("contacts", "c1")] })),
        await encryptedRow(key, "contacts", contact("c1")),
      ],
      key
    );

    const undo = store.unlink(ref("notes", "n1"), ref("documents", "d1"));
    expect(store.getSnapshot().state.documents[0].links).toEqual([ref("contacts", "c1")]);
    expect(relatedOf(buildRelationIndex(store.getSnapshot().state), ref("notes", "n1"))).toEqual([]);

    store.save("documents", { ...store.getSnapshot().state.documents[0], title: "Renamed" });
    undo();
    undo();
    await store.flush();

    const restored = store.getSnapshot().state.documents[0];
    expect(restored.title).toBe("Renamed");
    expect(restored.links).toEqual([ref("contacts", "c1"), ref("notes", "n1")]);
    expect((await lastPayload(key, engine, "d1")).data.links).toEqual([ref("contacts", "c1"), ref("notes", "n1")]);
  });

  it("removes the links key entirely when the last link goes", async () => {
    const key = await generateVaultKey();
    const { store } = await setup(
      [await encryptedRow(key, "notes", note("n1", { links: [ref("contacts", "c1")] })), await encryptedRow(key, "contacts", contact("c1"))],
      key
    );
    store.unlink(ref("contacts", "c1"), ref("notes", "n1"));
    expect("links" in store.getSnapshot().state.notes[0]).toBe(false);
  });

  it("does nothing when unlinking an implicit-only or unknown relation", async () => {
    const key = await generateVaultKey();
    const { engine, store } = await setup(
      [await encryptedRow(key, "bankAccounts", account("a1")), await encryptedRow(key, "debitCards", debitCard("dc1", "a1"))],
      key
    );
    const undo = store.unlink(ref("debitCards", "dc1"), ref("bankAccounts", "a1"));
    undo();
    store.unlink(ref("notes", "missing"), ref("documents", "missing"));
    await store.flush();
    expect(engine.enqueued).toHaveLength(0);
    expect(store.getSnapshot().state.debitCards[0].accountId).toBe("a1");
  });
});

describe("vault store link cascade on delete", () => {
  it("strips links to a removed item from other items and undo restores them", async () => {
    const key = await generateVaultKey();
    const { engine, store } = await setup(
      [
        await encryptedRow(key, "documents", doc("d1")),
        await encryptedRow(key, "notes", note("n1", { links: [ref("documents", "d1"), ref("contacts", "c1")] })),
        await encryptedRow(key, "vehicles", vehicle("v1", { links: [ref("documents", "d1")] })),
        await encryptedRow(key, "contacts", contact("c1")),
      ],
      key
    );

    const undo = store.remove("documents", "d1");
    await store.flush();
    let state = store.getSnapshot().state;
    expect(state.documents).toEqual([]);
    expect(state.notes[0].links).toEqual([ref("contacts", "c1")]);
    expect("links" in state.vehicles[0]).toBe(false);
    expect(engine.enqueued.map((change) => `${change.id}:${change.deleted}`).sort()).toEqual(["d1:true", "n1:false", "v1:false"]);
    expect((await lastPayload(key, engine, "n1")).data.links).toEqual([ref("contacts", "c1")]);

    engine.enqueued.length = 0;
    undo();
    await store.flush();
    state = store.getSnapshot().state;
    expect(state.documents.map((d) => d.id)).toEqual(["d1"]);
    expect(state.notes[0].links).toEqual([ref("documents", "d1"), ref("contacts", "c1")]);
    expect(state.vehicles[0].links).toEqual([ref("documents", "d1")]);
    expect(engine.enqueued).toHaveLength(3);
  });

  it("strips links to items removed by an existing cascade", async () => {
    const key = await generateVaultKey();
    const { store } = await setup(
      [
        await encryptedRow(key, "bankAccounts", account("a1")),
        await encryptedRow(key, "debitCards", debitCard("dc1", "a1")),
        await encryptedRow(key, "notes", note("n1", { links: [ref("debitCards", "dc1"), ref("bankAccounts", "a1")] })),
      ],
      key
    );
    store.remove("bankAccounts", "a1");
    const state = store.getSnapshot().state;
    expect(state.debitCards).toEqual([]);
    expect("links" in state.notes[0]).toBe(false);
  });

  it("leaves items without links to the removed item untouched", async () => {
    const key = await generateVaultKey();
    const { engine, store } = await setup(
      [
        await encryptedRow(key, "notes", note("n1")),
        await encryptedRow(key, "documents", doc("d1")),
        await encryptedRow(key, "contacts", contact("c1", { links: [ref("documents", "d1")] })),
        await encryptedRow(key, "vehicles", vehicle("v1")),
      ],
      key
    );
    const vehicleBefore = store.getSnapshot().state.vehicles[0];
    const contactBefore = store.getSnapshot().state.contacts[0];
    store.remove("notes", "n1");
    await store.flush();
    const state = store.getSnapshot().state;
    expect(state.contacts[0]).toBe(contactBefore);
    expect(state.vehicles[0]).toBe(vehicleBefore);
    expect(engine.enqueued.map((change) => change.id)).toEqual(["n1"]);
  });

  it("keeps working when a remote tombstone leaves a dangling link", async () => {
    const key = await generateVaultKey();
    const { engine, store } = await setup(
      [await encryptedRow(key, "notes", note("n1", { links: [ref("documents", "d1")] })), await encryptedRow(key, "documents", doc("d1"))],
      key
    );
    engine.emitRemote([{ ...engine.rows.get("d1")!, deleted: true, envelope: null, revision: 2 }]);
    await expect.poll(() => store.getSnapshot().state.documents.length).toBe(0);
    const state = store.getSnapshot().state;
    expect(relatedOf(buildRelationIndex(state), ref("notes", "n1"))).toEqual([]);
    expect(store.link(ref("notes", "n1"), [ref("documents", "d1")])).toBe(0);
    expect(() => store.unlink(ref("notes", "n1"), ref("documents", "d1"))).not.toThrow();
    expect("links" in store.getSnapshot().state.notes[0]).toBe(false);
  });
});
