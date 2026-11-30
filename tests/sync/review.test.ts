import "fake-indexeddb/auto";
import { randomUUID } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createSyncEngine, type SyncEngine, type SyncEngineOptions } from "@/lib/sync/engine";
import { localDbName, openLocalDb } from "@/lib/sync/local-db";
import { getOfflineEnabled, OFFLINE_FLAG_KEY } from "@/lib/sync/offline-flag";
import { clearLocalDataOnSignOut } from "@/lib/sync/sign-out-cleanup";
import { FakeRemote, makeEnvelope } from "./fake-remote";

const engines: SyncEngine[] = [];

function makeEngine(remote: FakeRemote, userId: string, opts: Partial<SyncEngineOptions> = {}) {
  const engine = createSyncEngine({
    userId,
    supabase: remote.client(),
    offlineEnabled: false,
    persistOfflineFlag: false,
    realtime: false,
    backoffBaseMs: 5,
    backoffMaxMs: 20,
    debounceMs: 5,
    ...opts,
  });
  engines.push(engine);
  return engine;
}

async function dbExists(userId: string): Promise<boolean> {
  const list = await indexedDB.databases();
  return list.some((db) => db.name === localDbName(userId));
}

afterEach(async () => {
  await Promise.all(engines.splice(0).map((engine) => engine.stop()));
  vi.unstubAllGlobals();
});

describe("stopped engine", () => {
  it("does not sync or touch local storage after stop (vault locked mid-session)", async () => {
    const remote = new FakeRemote();
    const userId = randomUUID();
    const a = makeEngine(remote, userId, { offlineEnabled: true });
    a.start();
    await a.syncNow();
    expect(await a.cacheAttachment("att-1", new Uint8Array([1, 2, 3]))).toBe(true);
    await a.stop();

    const calls = remote.calls.rpc + remote.calls.select;
    await a.syncNow();
    expect(remote.calls.rpc + remote.calls.select).toBe(calls);
    expect(await a.cacheAttachment("att-2", new Uint8Array([4]))).toBe(false);
    expect(await a.getCachedAttachment("att-1")).toBeNull();
    expect(await a.getCachedKeyring()).toBeNull();
    await a.removeCachedAttachment("att-1");

    const db = openLocalDb(userId);
    expect(await db.getAttachment("att-1")).not.toBeNull();
    expect(await db.getAttachment("att-2")).toBeNull();
    db.close();
  });

  it("does not recreate a wiped database when offline mode is turned off after stop", async () => {
    const remote = new FakeRemote();
    const userId = randomUUID();
    const a = makeEngine(remote, userId, { offlineEnabled: true });
    await a.syncNow();
    await a.clearLocal({ force: true });
    await a.stop();
    expect(await dbExists(userId)).toBe(false);
    await a.setOfflineEnabled(false);
    expect(a.offlineEnabled).toBe(false);
    expect(await dbExists(userId)).toBe(false);
  });

  it("restarts cleanly after stop", async () => {
    const remote = new FakeRemote();
    const userId = randomUUID();
    const a = makeEngine(remote, userId);
    await a.stop();
    a.start();
    await a.enqueue({ id: "n-1", collection: "notes", envelope: makeEnvelope() });
    expect(await a.syncNow()).toMatchObject({ state: "idle", pending: 0 });
    expect(remote.rows.has("n-1")).toBe(true);
  });
});

describe("disabling offline mode", () => {
  it("stops mirror writes immediately and clears mirror, blobs and keyring while keeping the outbox", async () => {
    const remote = new FakeRemote();
    const userId = randomUUID();
    const a = makeEngine(remote, userId, { offlineEnabled: true });
    await a.enqueue({ id: "c-1", collection: "credentials", envelope: makeEnvelope() });
    await a.syncNow();
    await a.cacheAttachment("att-1", new Uint8Array([9, 9]));
    expect(
      await a.cacheKeyring({
        kdf: { alg: "argon2id", v: 19, memoryKiB: 65536, iterations: 3, parallelism: 1, salt: "AAAAAAAAAAAAAAAAAAAAAA" },
        wrapped_key: makeEnvelope(),
        wrapped_key_recovery: null,
        key_version: 1,
        updated_at: new Date().toISOString(),
      }),
    ).toBe(true);

    const offlineEngine = makeEngine(remote, userId, { offlineEnabled: true, isOnline: () => false });
    await offlineEngine.enqueue({ id: "c-2", collection: "credentials", envelope: makeEnvelope() });

    const disabling = a.setOfflineEnabled(false);
    expect(a.offlineEnabled).toBe(false);
    expect(await a.cacheAttachment("att-2", new Uint8Array([1]))).toBe(false);
    await disabling;

    const db = openLocalDb(userId);
    expect((await db.readMirror()).rows).toHaveLength(0);
    expect(await db.getAttachment("att-1")).toBeNull();
    expect(await db.getAttachment("att-2")).toBeNull();
    expect(await db.getKeyring()).toBeNull();
    expect((await db.readSyncMeta()).ready).toBe(false);
    db.close();
    expect(remote.rows.has("c-2")).toBe(true);
  });
});

describe("outbox durability", () => {
  it("keeps pending ciphertext across a reload and pushes it exactly once", async () => {
    const remote = new FakeRemote();
    const userId = randomUUID();
    const before = makeEngine(remote, userId, { isOnline: () => false });
    await before.enqueue({ id: "p-1", collection: "credentials", envelope: makeEnvelope("first") });
    const latest = makeEnvelope("second");
    await before.enqueue({ id: "p-1", collection: "credentials", envelope: latest });
    await before.stop();

    const after = makeEngine(remote, userId);
    const rows = await after.loadLocal();
    expect(rows).toEqual([expect.objectContaining({ id: "p-1", pending: true })]);
    expect(JSON.stringify(rows)).not.toContain("plaintext");
    expect(await after.syncNow()).toMatchObject({ state: "idle", pending: 0 });
    expect(remote.rows.get("p-1")).toMatchObject({ revision: 1, envelope: latest });
    expect(remote.calls.rpc).toBe(1);
  });
});

describe("offline flag", () => {
  it("accepts the legacy 'true' value written by the session module", () => {
    const store = new Map<string, string>([[OFFLINE_FLAG_KEY, "true"]]);
    vi.stubGlobal("window", {
      localStorage: { getItem: (k: string) => store.get(k) ?? null },
    });
    expect(getOfflineEnabled()).toBe(true);
  });
});

describe("sign-out cleanup", () => {
  it("flushes pending changes, deletes the local database and clears keyring and shell caches", async () => {
    const remote = new FakeRemote();
    const userId = randomUUID();
    const a = makeEngine(remote, userId, { offlineEnabled: true });
    await a.syncNow();
    await a.enqueue({ id: "s-1", collection: "notes", envelope: makeEnvelope() });
    const clearKeyring = vi.fn(async () => undefined);
    const disableShell = vi.fn(async () => undefined);

    const result = await clearLocalDataOnSignOut({ userId, supabase: remote.client(), engine: a, clearKeyring, disableShell });

    expect(result).toEqual({ removed: true, keptPendingChanges: 0 });
    expect(remote.rows.has("s-1")).toBe(true);
    expect(await dbExists(userId)).toBe(false);
    expect(clearKeyring).toHaveBeenCalledWith(userId);
    expect(disableShell).toHaveBeenCalled();
    expect(await a.cacheAttachment("late", new Uint8Array([1]))).toBe(false);
  });

  it("keeps unsynced changes when offline but removes the offline copy", async () => {
    const remote = new FakeRemote();
    const userId = randomUUID();
    const a = makeEngine(remote, userId, { offlineEnabled: true });
    await a.enqueue({ id: "seed", collection: "notes", envelope: makeEnvelope() });
    await a.syncNow();
    await a.cacheAttachment("att-1", new Uint8Array([7]));
    const offline = makeEngine(remote, userId, { isOnline: () => false });
    await offline.enqueue({ id: "o-1", collection: "notes", envelope: makeEnvelope() });
    await offline.stop();

    const result = await clearLocalDataOnSignOut({
      userId,
      supabase: remote.client(),
      engine: a,
      isOnline: () => false,
      clearKeyring: async () => undefined,
      disableShell: async () => undefined,
    });

    expect(result).toEqual({ removed: false, keptPendingChanges: 1 });
    const db = openLocalDb(userId);
    expect((await db.readMirror()).rows).toHaveLength(0);
    expect(await db.getAttachment("att-1")).toBeNull();
    expect((await db.readOutbox()).entries.map((e) => e.id)).toEqual(["o-1"]);
    db.close();
  });

  it("does not block sign-out when the flush hangs", async () => {
    const remote = new FakeRemote();
    const userId = randomUUID();
    const pending = makeEngine(remote, userId, { isOnline: () => false });
    await pending.enqueue({ id: "h-1", collection: "notes", envelope: makeEnvelope() });
    await pending.stop();
    const hanging = { ...remote.client(), rpc: () => new Promise<never>(() => undefined) } as unknown as ReturnType<FakeRemote["client"]>;

    const started = Date.now();
    const result = await clearLocalDataOnSignOut({
      userId,
      supabase: hanging,
      flushTimeoutMs: 50,
      clearKeyring: async () => undefined,
      disableShell: async () => undefined,
    });
    expect(Date.now() - started).toBeLessThan(5_000);
    expect(result).toEqual({ removed: false, keptPendingChanges: 1 });
  });
});
