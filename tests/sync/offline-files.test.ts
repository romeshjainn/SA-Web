import "fake-indexeddb/auto";
import { randomUUID } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import { sha256Hex } from "@/lib/crypto/aead";
import { createSyncEngine, type SyncEngine } from "@/lib/sync/engine";
import { SyncError } from "@/lib/sync/errors";
import { openLocalDb } from "@/lib/sync/local-db";
import { checkSpace, downloadOfflineFiles, summarizeOfflineFiles, type OfflineFile } from "@/lib/sync/offline-files";
import { FakeRemote } from "./fake-remote";

const engines: SyncEngine[] = [];

afterEach(async () => {
  await Promise.all(engines.splice(0).map((engine) => engine.stop()));
});

async function setup(count: number) {
  const userId = randomUUID();
  const engine = createSyncEngine({
    userId,
    supabase: new FakeRemote().client(),
    offlineEnabled: true,
    persistOfflineFlag: false,
    realtime: false,
    keyringCache: null,
  });
  engines.push(engine);
  await engine.syncNow();
  const blobs = new Map<string, Uint8Array>();
  const files: OfflineFile[] = [];
  for (let i = 0; i < count; i++) {
    const id = randomUUID();
    const data = new Uint8Array(100 + i).fill(i + 1);
    blobs.set(id, data);
    files.push({ id, sha256: await sha256Hex(data), sizeBytes: data.byteLength });
  }
  const fetched: string[] = [];
  const fetchCiphertext = async (file: OfflineFile) => {
    fetched.push(file.id);
    return new Uint8Array(blobs.get(file.id)!);
  };
  return { userId, engine, files, blobs, fetched, fetchCiphertext };
}

describe("downloadOfflineFiles", () => {
  it("downloads every file with progress, then only verifies on the next run", async () => {
    const { engine, files, fetched, fetchCiphertext } = await setup(3);
    const progress: number[] = [];
    const result = await downloadOfflineFiles({ files, engine, fetchCiphertext, onProgress: (p) => progress.push(p.done) });
    expect(result).toMatchObject({ downloaded: 3, verified: 0, failures: [], aborted: false });
    expect(progress).toEqual([0, 1, 2, 3]);
    expect(summarizeOfflineFiles(files, await engine.cachedAttachmentIds())).toMatchObject({ total: 3, cached: 3 });

    fetched.length = 0;
    const again = await downloadOfflineFiles({ files, engine, fetchCiphertext });
    expect(again).toMatchObject({ downloaded: 0, verified: 3 });
    expect(fetched).toEqual([]);
  });

  it("replaces a corrupted cached copy and removes files deleted from the account", async () => {
    const { userId, engine, files, fetchCiphertext } = await setup(2);
    await downloadOfflineFiles({ files, engine, fetchCiphertext });
    const db = openLocalDb(userId);
    const record = (await db.getAttachment(files[0].id))!;
    await db.putAttachment({ ...record, data: new Uint8Array(record.size).fill(9) });
    db.close();
    await engine.cacheAttachment("stale-file", new Uint8Array([1]));

    const result = await downloadOfflineFiles({ files, engine, fetchCiphertext });
    expect(result).toMatchObject({ downloaded: 1, verified: 1, repaired: 1, removed: 1 });
    expect([...(await engine.cachedAttachmentIds())].sort()).toEqual(files.map((f) => f.id).sort());
  });

  it("rejects a download whose hash does not match", async () => {
    const { engine, files } = await setup(1);
    const result = await downloadOfflineFiles({ files, engine, fetchCiphertext: async () => new Uint8Array([7, 7, 7]) });
    expect(result.failures).toEqual([{ id: files[0].id, reason: "integrity" }]);
    expect(await engine.cachedAttachmentIds()).toEqual(new Set());
  });

  it("stops at the first storage quota error and reports network failures per file", async () => {
    const { engine, files, fetchCiphertext } = await setup(3);
    let call = 0;
    const result = await downloadOfflineFiles({
      files,
      engine: {
        ...engine,
        cachedAttachmentIds: () => engine.cachedAttachmentIds(),
        getCachedAttachment: (id, sha) => engine.getCachedAttachment(id, sha),
        removeCachedAttachment: (id) => engine.removeCachedAttachment(id),
        cacheAttachment: async (id, data) => {
          call++;
          if (call === 2) throw new SyncError("local_quota");
          return engine.cacheAttachment(id, data);
        },
      },
      fetchCiphertext,
    });
    expect(result).toMatchObject({ downloaded: 1, stoppedForQuota: true });
    expect(result.failures).toEqual([{ id: files[1].id, reason: "quota" }]);

    const flaky = await downloadOfflineFiles({
      files,
      engine,
      fetchCiphertext: async (file) => {
        if (file.id === files[2].id) throw new TypeError("Failed to fetch");
        return fetchCiphertext(file);
      },
    });
    expect(flaky.failures).toEqual([{ id: files[2].id, reason: "network" }]);
    expect(flaky.downloaded + flaky.verified).toBe(2);
  });

  it("stops when aborted", async () => {
    const { engine, files, fetchCiphertext } = await setup(3);
    const controller = new AbortController();
    const result = await downloadOfflineFiles({
      files,
      engine,
      signal: controller.signal,
      fetchCiphertext: async (file) => {
        controller.abort();
        return fetchCiphertext(file);
      },
    });
    expect(result).toMatchObject({ aborted: true, downloaded: 1 });
  });
});

describe("checkSpace", () => {
  it("needs headroom over the bytes to download", () => {
    expect(checkSpace(100, null)).toEqual({ ok: true });
    expect(checkSpace(100, { usageBytes: 0, quotaBytes: 0 })).toEqual({ ok: true });
    expect(checkSpace(100, { usageBytes: 0, quotaBytes: 1000 })).toEqual({ ok: true });
    expect(checkSpace(1000, { usageBytes: 500, quotaBytes: 1000 })).toEqual({ ok: false, neededBytes: 1000, availableBytes: 500 });
  });
});
