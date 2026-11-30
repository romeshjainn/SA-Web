import "fake-indexeddb/auto";
import { randomUUID } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createSyncEngine, type SyncEngine, type SyncEngineOptions } from "@/lib/sync/engine";
import { classifySyncError } from "@/lib/sync/errors";
import { openLocalDb } from "@/lib/sync/local-db";
import type { RemoteChangeBatch, SecurityResetReason } from "@/lib/sync/types";
import { FakeRemote, isoAt, makeEnvelope } from "./fake-remote";

const engines: SyncEngine[] = [];

function makeEngine(remote: FakeRemote, opts: Partial<SyncEngineOptions> = {}) {
  const keyringCache = { delete: vi.fn(async () => undefined) };
  const engine = createSyncEngine({
    userId: randomUUID(),
    supabase: remote.client(),
    offlineEnabled: false,
    persistOfflineFlag: false,
    realtime: false,
    backoffBaseMs: 5,
    backoffMaxMs: 10,
    debounceMs: 5,
    keyringCache,
    ...opts,
  });
  engines.push(engine);
  const resets: SecurityResetReason[] = [];
  engine.onSecurityReset((reason) => resets.push(reason));
  return { engine, keyringCache, resets };
}

const tick = (ms = 40) => new Promise((resolve) => setTimeout(resolve, ms));

afterEach(async () => {
  await Promise.all(engines.splice(0).map((engine) => engine.stop()));
});

describe("session revocation", () => {
  it("stops syncing, wipes the offline mirror, files and cached keys, and keeps pending changes", async () => {
    const remote = new FakeRemote();
    const userId = randomUUID();
    const { engine, keyringCache, resets } = makeEngine(remote, { userId, offlineEnabled: true });
    await engine.enqueue({ id: "a", collection: "notes", envelope: makeEnvelope() });
    expect(await engine.syncNow()).toMatchObject({ state: "idle", offlineReady: true });
    expect(await engine.cacheAttachment("file-1", new Uint8Array([1, 2, 3]))).toBe(true);
    await engine.cacheKeyring({
      kdf: { alg: "argon2id", v: 19, memoryKiB: 1024, iterations: 1, parallelism: 1, salt: "c2FsdHNhbHRzYWx0" },
      wrapped_key: makeEnvelope(),
      wrapped_key_recovery: null,
      key_version: 1,
      updated_at: isoAt(0),
    });

    remote.sessionActive = false;
    await engine.enqueue({ id: "b", collection: "notes", envelope: makeEnvelope() });
    const status = await engine.syncNow();
    expect(status).toMatchObject({ state: "error", errorCode: "session_revoked", pending: 1, offlineReady: false });
    expect(resets).toEqual(["session_revoked"]);
    expect(keyringCache.delete).toHaveBeenCalledWith(userId);

    const db = openLocalDb(userId);
    try {
      expect((await db.readSyncMeta()).ready).toBe(false);
      expect((await db.readMirror()).rows).toEqual([]);
      expect(await db.getAttachment("file-1")).toBeNull();
      expect(await db.getKeyring()).toBeNull();
      expect((await db.readOutbox()).entries.map((entry) => entry.id)).toEqual(["b"]);
    } finally {
      db.close();
    }

    const calls = remote.calls.rpc + remote.calls.select + remote.calls.keyring;
    await engine.enqueue({ id: "c", collection: "notes", envelope: makeEnvelope() });
    engine.start();
    await tick();
    expect(remote.calls.rpc + remote.calls.select + remote.calls.keyring).toBe(calls);
    expect(engine.status.errorCode).toBe("session_revoked");
  });

  it("treats a VAULT_SESSION_REVOKED push error as signed out instead of a rejected change", async () => {
    const remote = new FakeRemote();
    const { engine, resets } = makeEngine(remote, { securityChecks: false });
    await engine.enqueue({ id: "a", collection: "notes", envelope: makeEnvelope() });
    remote.sessionActive = false;
    expect(await engine.syncNow()).toMatchObject({ state: "error", errorCode: "session_revoked", pending: 1, failed: 0 });
    expect(resets).toEqual(["session_revoked"]);
    const rpcCalls = remote.calls.rpc;
    await tick();
    expect(remote.calls.rpc).toBe(rpcCalls);
  });

  it("resumes after a manual sync once the session is valid again", async () => {
    const remote = new FakeRemote();
    const { engine } = makeEngine(remote);
    remote.sessionActive = false;
    await engine.enqueue({ id: "a", collection: "notes", envelope: makeEnvelope() });
    expect((await engine.syncNow()).errorCode).toBe("session_revoked");
    remote.sessionActive = true;
    expect(await engine.syncNow()).toMatchObject({ state: "idle", pending: 0 });
    expect(remote.rows.has("a")).toBe(true);
  });

  it("does not retry an expired session on a timer", async () => {
    const remote = new FakeRemote();
    const { engine } = makeEngine(remote, { securityChecks: false });
    await engine.enqueue({ id: "a", collection: "notes", envelope: makeEnvelope() });
    remote.failNext("rpc", 1, { kind: "error", error: { message: "JWT expired", code: "PGRST303" }, status: 401 });
    engine.start();
    await vi.waitFor(() => expect(engine.status.errorCode).toBe("auth"));
    const calls = remote.calls.rpc;
    await tick(60);
    expect(remote.calls.rpc).toBe(calls);
    expect(await engine.syncNow()).toMatchObject({ state: "idle", pending: 0 });
  });

  it("classifies storage quota errors from the browser", () => {
    expect(classifySyncError(new DOMException("full", "QuotaExceededError")).code).toBe("local_quota");
    expect(classifySyncError({ message: "VAULT_SESSION_REVOKED", code: "42501" }).code).toBe("session_revoked");
    expect(classifySyncError({ message: "VAULT_SESSION_REVOKED" })).toMatchObject({ code: "session_revoked", permanent: false });
  });
});

describe("security epoch", () => {
  it("records the first epoch without a reset and clears cached keys when it increases", async () => {
    const remote = new FakeRemote();
    const userId = randomUUID();
    const { engine, keyringCache, resets } = makeEngine(remote, { userId, offlineEnabled: true });
    await engine.enqueue({ id: "a", collection: "notes", envelope: makeEnvelope() });
    await engine.syncNow();
    expect(resets).toEqual([]);
    expect(keyringCache.delete).not.toHaveBeenCalled();

    remote.keyring = { unlock_epoch: 2 };
    expect(await engine.syncNow()).toMatchObject({ state: "idle", offlineReady: true });
    expect(resets).toEqual(["keyring_changed"]);
    expect(keyringCache.delete).toHaveBeenCalledWith(userId);
    expect((await engine.loadLocal()).map((row) => row.id)).toEqual(["a"]);

    await engine.syncNow();
    expect(resets).toEqual(["keyring_changed"]);
  });

  it("detects an epoch change that happened while this device was closed", async () => {
    const remote = new FakeRemote();
    const userId = randomUUID();
    const first = makeEngine(remote, { userId, offlineEnabled: true });
    await first.engine.syncNow();
    await first.engine.stop();
    remote.keyring = { unlock_epoch: 3 };
    const second = makeEngine(remote, { userId, offlineEnabled: true });
    await second.engine.syncNow();
    expect(second.resets).toEqual(["keyring_changed"]);
  });

  it("throttles automatic checks but forces one on manual sync and keyring realtime events", async () => {
    const remote = new FakeRemote();
    const { engine } = makeEngine(remote, { realtime: true, intervalMs: 15, securityCheckMs: 60_000 });
    engine.start();
    await vi.waitFor(() => expect(engine.status.lastSyncAt).toBeDefined());
    await tick(80);
    expect(remote.calls.keyring).toBe(1);
    await engine.syncNow();
    expect(remote.calls.keyring).toBe(2);
    remote.emitRealtime();
    await vi.waitFor(() => expect(remote.calls.keyring).toBe(3));
  });

  it("ignores a keyring check that fails for a non-auth reason", async () => {
    const remote = new FakeRemote();
    remote.keyringFailure = { message: "column does not exist", code: "42703", status: 400 };
    const { engine } = makeEngine(remote);
    await engine.enqueue({ id: "a", collection: "notes", envelope: makeEnvelope() });
    expect(await engine.syncNow()).toMatchObject({ state: "idle", pending: 0 });
  });

  it("does not treat a vault without a keyring yet as revoked", async () => {
    const remote = new FakeRemote();
    remote.keyring = null;
    const { engine, resets } = makeEngine(remote);
    expect(await engine.syncNow()).toMatchObject({ state: "idle" });
    expect(remote.calls.sessionCheck).toBe(1);
    expect(resets).toEqual([]);
  });
});

describe("conflicts and failed changes", () => {
  it("marks access-only conflicts as minor and does not preserve them as revisions", async () => {
    const remote = new FakeRemote();
    const { engine } = makeEngine(remote);
    const batches: RemoteChangeBatch[] = [];
    engine.onRemoteChanges((batch) => batches.push(batch));
    await engine.enqueue({ id: "k", collection: "notes", envelope: makeEnvelope(), clientUpdatedAt: isoAt(0) });
    await engine.syncNow();
    const remoteEnv = makeEnvelope("remote");
    remote.writeFromOtherDevice("k", "notes", { envelope: remoteEnv, clientUpdatedAt: isoAt(5) });
    await engine.enqueue({ id: "k", collection: "notes", envelope: makeEnvelope(), clientUpdatedAt: isoAt(0), touch: true });
    await engine.syncNow();
    expect(remote.rows.get("k")).toMatchObject({ revision: 2, envelope: remoteEnv });
    expect(batches.flatMap((b) => b.conflicts)).toEqual([expect.objectContaining({ id: "k", winner: "server", minor: true })]);
    expect(batches.flatMap((b) => b.conflicts)[0]?.preserved).toBeUndefined();
  });

  it("discards rejected changes and hands back the server version or a tombstone", async () => {
    const remote = new FakeRemote();
    const { engine } = makeEngine(remote);
    const batches: RemoteChangeBatch[] = [];
    engine.onRemoteChanges((batch) => batches.push(batch));
    const original = makeEnvelope("orig");
    await engine.enqueue({ id: "known", collection: "notes", envelope: original });
    await engine.syncNow();

    const rejected = { kind: "error" as const, error: { message: "VAULT_ENVELOPE_REQUIRED", code: "22023" }, status: 400 };
    remote.failNext("rpc", 2, rejected);
    await engine.enqueue({ id: "known", collection: "notes", envelope: makeEnvelope() });
    await engine.enqueue({ id: "fresh", collection: "notes", envelope: makeEnvelope() });
    expect(await engine.syncNow()).toMatchObject({ state: "error", failed: 2 });

    expect(await engine.discardFailedChanges()).toBe(2);
    expect(engine.status).toMatchObject({ state: "idle", failed: 0, pending: 0 });
    const discard = batches.find((b) => b.source === "discard");
    expect(discard?.rows).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: "known", envelope: original, deleted: false }),
        expect.objectContaining({ id: "fresh", envelope: null, deleted: true }),
      ]),
    );
    expect((await engine.loadLocal()).map((row) => row.id)).toEqual(["known"]);
    expect(await engine.discardFailedChanges()).toBe(0);
  });
});
