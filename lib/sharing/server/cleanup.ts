import "server-only";
import { createLogger } from "@/lib/security/logger";
import { SHARE_PURGE_GRACE } from "../constants";
import { removeShareFolder, type VaultSupabaseClient } from "../storage";

const log = createLogger("shares.cleanup");

const RECENTLY_ENDED_WINDOW_MS = 3 * 86_400_000;
const BATCH = 500;
const ORPHAN_GRACE = "2 days";
const ORPHAN_BATCH = 1000;
const ORPHAN_MAX_BATCHES = 5;

export type StorageObjectRef = { bucket_id: string; name: string };

export type CleanupStore = {
  recentlyEndedShares(since: Date, until: Date): Promise<{ id: string; user_id: string }[]>;
  purgeShares(grace: string): Promise<{ share_id: string; user_id: string }[]>;
  removeContent(userId: string, shareId: string): Promise<number>;
  orphanObjects(grace: string, limit: number): Promise<StorageObjectRef[]>;
  removeObjects(bucket: string, names: string[]): Promise<number>;
  purgeRevisions(): Promise<number>;
  purgeRateLimits(): Promise<number>;
  purgeSecurityEvents(): Promise<number>;
};

export type CleanupReport = {
  sharesEnded: number;
  sharesPurged: number;
  objectsRemoved: number;
  storageFailures: number;
  orphansRemoved: number;
  revisionsPurged: number;
  rateLimitsPurged: number;
  securityEventsPurged: number;
};

export async function runCleanup(store: CleanupStore, now: Date = new Date()): Promise<CleanupReport> {
  const report: CleanupReport = {
    sharesEnded: 0,
    sharesPurged: 0,
    objectsRemoved: 0,
    storageFailures: 0,
    orphansRemoved: 0,
    revisionsPurged: 0,
    rateLimitsPurged: 0,
    securityEventsPurged: 0,
  };

  const removeAll = async (targets: { shareId: string; userId: string }[]) => {
    for (const target of targets) {
      try {
        report.objectsRemoved += await store.removeContent(target.userId, target.shareId);
      } catch (error) {
        report.storageFailures += 1;
        log.error("share content removal failed", { shareId: target.shareId, error });
      }
    }
  };

  const ended = await store.recentlyEndedShares(new Date(now.getTime() - RECENTLY_ENDED_WINDOW_MS), now);
  report.sharesEnded = ended.length;
  await removeAll(ended.map((row) => ({ shareId: row.id, userId: row.user_id })));

  const purged = await store.purgeShares(SHARE_PURGE_GRACE);
  report.sharesPurged = purged.length;
  await removeAll(purged.map((row) => ({ shareId: row.share_id, userId: row.user_id })));

  for (let batch = 0; batch < ORPHAN_MAX_BATCHES; batch += 1) {
    let orphans: StorageObjectRef[];
    try {
      orphans = await store.orphanObjects(ORPHAN_GRACE, ORPHAN_BATCH);
    } catch (error) {
      report.storageFailures += 1;
      log.error("orphan storage listing failed", { error });
      break;
    }
    const byBucket = new Map<string, string[]>();
    for (const object of orphans) byBucket.set(object.bucket_id, [...(byBucket.get(object.bucket_id) ?? []), object.name]);
    let removedThisBatch = 0;
    for (const [bucket, names] of byBucket) {
      try {
        removedThisBatch += await store.removeObjects(bucket, names);
      } catch (error) {
        report.storageFailures += 1;
        log.error("orphan storage removal failed", { bucket, count: names.length, error });
      }
    }
    report.orphansRemoved += removedThisBatch;
    if (orphans.length < ORPHAN_BATCH || removedThisBatch === 0) break;
  }

  report.revisionsPurged = await store.purgeRevisions();
  report.rateLimitsPurged = await store.purgeRateLimits();
  report.securityEventsPurged = await store.purgeSecurityEvents();
  return report;
}

export function createSupabaseCleanupStore(admin: VaultSupabaseClient): CleanupStore {
  return {
    async recentlyEndedShares(since, until) {
      const sinceIso = since.toISOString();
      const untilIso = until.toISOString();
      const { data, error } = await admin
        .from("shares")
        .select("id, user_id")
        .or(
          `and(expires_at.gte."${sinceIso}",expires_at.lte."${untilIso}"),and(revoked_at.gte."${sinceIso}",revoked_at.lte."${untilIso}")`,
        )
        .limit(BATCH);
      if (error) throw new Error("Ended share listing failed.", { cause: error });
      return data;
    },
    async purgeShares(grace) {
      const { data, error } = await admin.rpc("purge_expired_shares", { p_grace: grace, p_limit: 1000 });
      if (error) throw new Error("Share purge failed.", { cause: error });
      return data ?? [];
    },
    removeContent: (userId, shareId) => removeShareFolder(admin, userId, shareId),
    async orphanObjects(grace, limit) {
      const { data, error } = await admin.rpc("list_orphan_storage_objects", { p_grace: grace, p_limit: limit });
      if (error) throw new Error("Orphan storage listing failed.", { cause: error });
      return data ?? [];
    },
    async removeObjects(bucket, names) {
      const { data, error } = await admin.storage.from(bucket).remove(names);
      if (error) throw new Error("Orphan storage removal failed.", { cause: error });
      return data.length;
    },
    async purgeRevisions() {
      const { data, error } = await admin.rpc("purge_old_revisions", {});
      if (error) throw new Error("Revision purge failed.", { cause: error });
      return Number(data ?? 0);
    },
    async purgeRateLimits() {
      const { data, error } = await admin.rpc("purge_rate_limits", {});
      if (error) throw new Error("Rate limit purge failed.", { cause: error });
      return Number(data ?? 0);
    },
    async purgeSecurityEvents() {
      const { data, error } = await admin.rpc("purge_security_events", {});
      if (error) throw new Error("Security event purge failed.", { cause: error });
      return Number(data ?? 0);
    },
  };
}
