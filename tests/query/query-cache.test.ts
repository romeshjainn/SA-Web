import "fake-indexeddb/auto";
import { randomUUID } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { generateVaultKey } from "@/lib/crypto/keys";
import { createEncryptedPersister } from "@/lib/query/persist";
import { createQueryCache, invalidateQueries, type QueryCache } from "@/lib/query/query-cache";
import { createSyncEngine, type SyncEngine } from "@/lib/sync/engine";
import { openLocalDb } from "@/lib/sync/local-db";
import { FakeRemote } from "../sync/fake-remote";

const caches: QueryCache[] = [];
const engines: SyncEngine[] = [];
const STALE = { staleMs: 1_000 };

function makeCache(options: Parameters<typeof createQueryCache>[0] = {}) {
  const cache = createQueryCache(options);
  caches.push(cache);
  return cache;
}

function makeEngine(userId: string, persistMirror = true) {
  const engine = createSyncEngine({
    userId,
    supabase: new FakeRemote().client(),
    offlineEnabled: false,
    persistMirror,
    persistOfflineFlag: false,
    realtime: false,
    keyringCache: null,
  });
  engines.push(engine);
  return engine;
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

afterEach(async () => {
  for (const cache of caches.splice(0)) cache.dispose();
  await Promise.all(engines.splice(0).map((engine) => engine.stop()));
});

describe("query cache", () => {
  it("fetches once, reuses fresh data and refetches after the policy expires", async () => {
    let now = 1_000;
    const cache = makeCache({ now: () => now });
    const load = vi.fn(async () => "v");
    expect(await cache.fetch("k", load, STALE)).toBe("v");
    now += 999;
    await cache.fetch("k", load, STALE);
    expect(load).toHaveBeenCalledTimes(1);
    now += 1;
    await cache.fetch("k", load, STALE);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("shares one request between simultaneous callers", async () => {
    const cache = makeCache();
    const gate = deferred<string>();
    const load = vi.fn(() => gate.promise);
    const both = Promise.all([cache.fetch("k", load, STALE), cache.fetch("k", load, STALE), cache.fetch("k", load, { ...STALE, force: true })]);
    gate.resolve("one");
    expect(await both).toEqual(["one", "one", "one"]);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("keeps cached data when a refresh fails", async () => {
    const cache = makeCache();
    await cache.fetch("k", async () => "kept", STALE);
    await expect(cache.fetch("k", () => Promise.reject(new Error("down")), { ...STALE, force: true })).rejects.toThrow("down");
    expect(cache.getSnapshot("k")).toMatchObject({ data: "kept", fetching: false, error: expect.any(Error) });
    await cache.fetch("k", async () => "new", { ...STALE, force: true });
    expect(cache.getSnapshot("k")).toMatchObject({ data: "new", error: null });
  });

  it("invalidates only matching keys", async () => {
    const cache = makeCache();
    const loads = { "a/1": vi.fn(async () => 1), "a/2": vi.fn(async () => 2), ab: vi.fn(async () => 3) };
    const all = () => Promise.all(Object.entries(loads).map(([key, load]) => cache.fetch(key, load, { staleMs: 60_000 })));
    await all();
    cache.invalidate("a");
    await all();
    expect(loads["a/1"]).toHaveBeenCalledTimes(2);
    expect(loads["a/2"]).toHaveBeenCalledTimes(2);
    expect(loads.ab).toHaveBeenCalledTimes(1);
    invalidateQueries("ab");
    await all();
    expect(loads.ab).toHaveBeenCalledTimes(2);
    expect(loads["a/1"]).toHaveBeenCalledTimes(2);
  });

  it("never lets a response that started before a mutation overwrite it", async () => {
    const cache = makeCache();
    await cache.fetch("k", async () => ["a", "b"], STALE);
    const gate = deferred<string[]>();
    const slow = cache.fetch("k", () => gate.promise, { ...STALE, force: true });
    await settle();
    cache.setData<string[]>("k", (list) => list.filter((item) => item !== "a"));
    gate.resolve(["a", "b"]);
    await slow;
    expect(cache.getSnapshot("k")).toMatchObject({ data: ["b"], stale: true, fetching: false });
  });

  it("drops everything on dispose, including late responses", async () => {
    const cache = makeCache();
    const gate = deferred<string>();
    const late = cache.fetch("k", () => gate.promise, STALE);
    await settle();
    cache.dispose();
    gate.resolve("secret");
    await late;
    expect(cache.getSnapshot("k").data).toBeUndefined();
    await expect(cache.fetch("k", async () => "x", STALE)).rejects.toThrow();
  });
});

describe("encrypted persistence", () => {
  it("survives a reload without a request and stores no plaintext", async () => {
    const userId = randomUUID();
    const vaultKey = await generateVaultKey();
    const engine = makeEngine(userId);
    const first = makeCache({ persister: createEncryptedPersister({ storage: engine, userId, vaultKey }) });
    await first.fetch("devices", async () => [{ label: "Chrome on Windows" }], { staleMs: 60_000 });
    await settle();
    const stored = await engine.readQuery("devices");
    expect(Object.keys(stored as object).sort()).toEqual(["ct", "iv", "v"]);
    expect(JSON.stringify(stored)).not.toContain("Chrome");
    first.dispose();
    await engine.stop();

    const reloaded = makeCache({ persister: createEncryptedPersister({ storage: makeEngine(userId), userId, vaultKey }) });
    const load = vi.fn(async () => []);
    expect(await reloaded.fetch("devices", load, { staleMs: 60_000 })).toEqual([{ label: "Chrome on Windows" }]);
    expect(load).not.toHaveBeenCalled();
  });

  it("ignores and removes entries written with another key", async () => {
    const userId = randomUUID();
    const engine = makeEngine(userId);
    const first = makeCache({ persister: createEncryptedPersister({ storage: engine, userId, vaultKey: await generateVaultKey() }) });
    await first.fetch("k", async () => "old", { staleMs: 60_000 });
    await settle();
    const other = makeCache({ persister: createEncryptedPersister({ storage: engine, userId, vaultKey: await generateVaultKey() }) });
    expect(await other.fetch("k", async () => "new", { staleMs: 60_000 })).toBe("new");
  });

  it("invalidates persisted entries that aren't in memory", async () => {
    const userId = randomUUID();
    const vaultKey = await generateVaultKey();
    const engine = makeEngine(userId);
    await engine.writeQuery("security/overview", { v: 1, iv: "x", ct: "y" });
    await engine.writeQuery("shares", { v: 1, iv: "x", ct: "y" });
    const cache = makeCache({ persister: createEncryptedPersister({ storage: engine, userId, vaultKey }) });
    cache.invalidate("security");
    await settle();
    expect(await engine.readQuery("security/overview")).toBeNull();
    expect(await engine.readQuery("shares")).not.toBeNull();
  });

  it("is wiped with the mirror and unreachable once the engine stops", async () => {
    const userId = randomUUID();
    const engine = makeEngine(userId);
    await engine.writeQuery("shares", { v: 1, iv: "x", ct: "y" });
    const db = openLocalDb(userId);
    await db.clearMirror();
    expect(await db.getQuery("shares")).toBeNull();
    await engine.stop();
    await engine.writeQuery("shares", { v: 1, iv: "x", ct: "y" });
    expect(await db.getQuery("shares")).toBeNull();
    db.close();
  });
});
