import "fake-indexeddb/auto";
import { randomUUID } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sha256Hex } from "@/lib/crypto/aead";
import { StorageFullError, UploadError } from "@/lib/files/errors";
import type { QueuedUpload } from "@/lib/files/upload-store";
import { createSyncEngine, type SyncEngine, type SyncEngineOptions } from "@/lib/sync/engine";
import { subscribeOfflineEnabled } from "@/lib/sync/offline-flag";
import { FakeRemote, makeEnvelope } from "./fake-remote";

const engines: SyncEngine[] = [];

function makeEngine(remote: FakeRemote, userId: string, opts: Partial<SyncEngineOptions> = {}) {
  const engine = createSyncEngine({
    userId,
    supabase: remote.client(),
    offlineEnabled: true,
    persistOfflineFlag: false,
    realtime: false,
    ...opts,
  });
  engines.push(engine);
  return engine;
}

async function makeUpload(): Promise<QueuedUpload> {
  const ciphertext = new Uint8Array([1, 2, 3, 4]);
  return {
    id: randomUUID(),
    itemId: null,
    sizeBytes: 4,
    sha256: await sha256Hex(ciphertext),
    wrappedKey: makeEnvelope(),
    ciphertext,
    queuedAt: new Date().toISOString(),
  };
}

function enqueueDocument(engine: SyncEngine, id: string, attachmentIds: string[] = []) {
  return engine.enqueue({ id, collection: "documents", envelope: makeEnvelope(), attachmentIds });
}

afterEach(async () => {
  await Promise.all(engines.splice(0).map((engine) => engine.stop()));
});

describe("offline mode switch", () => {
  it("does not loop when a flag listener applies the change to the engine", async () => {
    const store = new Map<string, string>();
    vi.stubGlobal("window", Object.assign(new EventTarget(), { localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) } }));
    try {
      const engine = makeEngine(new FakeRemote(), randomUUID(), { offlineEnabled: false, persistOfflineFlag: true, isOnline: () => false });
      let calls = 0;
      const unsubscribe = subscribeOfflineEnabled((enabled) => {
        if (engine.offlineEnabled === enabled || ++calls > 5) return;
        void engine.setOfflineEnabled(enabled);
      });
      await engine.setOfflineEnabled(true);
      unsubscribe();
      expect(calls).toBe(1);
      expect(engine.offlineEnabled).toBe(true);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("queued files", () => {
  it("survives a restart, opens offline and uploads before its document on reconnect", async () => {
    const remote = new FakeRemote();
    const userId = randomUUID();
    const upload = await makeUpload();
    const first = makeEngine(remote, userId, { isOnline: () => false });
    expect(await first.enqueueUpload(upload)).toBe(true);
    await enqueueDocument(first, "doc", [upload.id]);
    expect(first.status.pending).toBe(2);
    await first.stop();

    const order: string[] = [];
    const uploadQueued = vi.fn(async () => {
      order.push(remote.rows.has("doc") ? "document first" : "file first");
    });
    const second = makeEngine(remote, userId, { uploadQueued });
    expect(await second.getCachedAttachment(upload.id)).toEqual(upload.ciphertext);
    const status = await second.syncNow();
    expect(order).toEqual(["file first"]);
    expect(remote.rows.has("doc")).toBe(true);
    expect(status).toMatchObject({ state: "idle", pending: 0, failed: 0 });
    expect(await second.getCachedAttachment(upload.id, upload.sha256)).toEqual(upload.ciphertext);
    await second.syncNow();
    expect(uploadQueued).toHaveBeenCalledTimes(1);
  });

  it("keeps the file and its document when the upload fails, but still syncs other changes", async () => {
    const remote = new FakeRemote();
    const upload = await makeUpload();
    let fail = true;
    const engine = makeEngine(remote, randomUUID(), {
      uploadQueued: async () => {
        if (fail) throw new UploadError("network");
      },
    });
    await engine.enqueueUpload(upload);
    await enqueueDocument(engine, "doc", [upload.id]);
    await enqueueDocument(engine, "note");
    expect(await engine.syncNow()).toMatchObject({ state: "offline", pending: 2 });
    expect([...remote.rows.keys()]).toEqual(["note"]);
    fail = false;
    expect(await engine.syncNow()).toMatchObject({ state: "idle", pending: 0 });
    expect(remote.rows.has("doc")).toBe(true);
  });

  it("reports a full account and retries on a manual sync", async () => {
    const remote = new FakeRemote();
    const uploadQueued = vi.fn(async () => {
      throw new StorageFullError();
    });
    const engine = makeEngine(remote, randomUUID(), { uploadQueued });
    await engine.enqueueUpload(await makeUpload());
    expect(await engine.syncNow()).toMatchObject({ state: "error", failed: 1, errorCode: "quota_exceeded" });
    await engine.syncNow();
    expect(uploadQueued).toHaveBeenCalledTimes(2);
  });

  it("refuses to clear a device that still holds queued files", async () => {
    const engine = makeEngine(new FakeRemote(), randomUUID(), { isOnline: () => false });
    await engine.enqueueUpload(await makeUpload());
    expect(await engine.clearLocal()).toMatchObject({ cleared: false, pendingChanges: 1 });
    expect(await engine.clearLocal({ force: true })).toMatchObject({ cleared: true });
    expect(engine.status.pending).toBe(0);
  });

  it("queues nothing while offline mode is off and can drop a queued file", async () => {
    const upload = await makeUpload();
    const off = makeEngine(new FakeRemote(), randomUUID(), { offlineEnabled: false });
    expect(await off.enqueueUpload(upload)).toBe(false);
    const on = makeEngine(new FakeRemote(), randomUUID(), { isOnline: () => false });
    await on.enqueueUpload(upload);
    expect(await on.removeUpload(upload.id)).toBe(true);
    expect(await on.removeUpload(upload.id)).toBe(false);
    expect(on.status.pending).toBe(0);
  });
});
