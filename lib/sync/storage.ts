export type StorageEstimateResult = {
  usageBytes: number;
  quotaBytes: number;
  persisted: boolean | null;
};

function storageManager(): StorageManager | null {
  if (typeof navigator === "undefined" || !navigator.storage) return null;
  return navigator.storage;
}

export async function estimateStorage(): Promise<StorageEstimateResult | null> {
  const manager = storageManager();
  if (!manager || typeof manager.estimate !== "function") return null;
  try {
    const estimate = await manager.estimate();
    let persisted: boolean | null = null;
    if (typeof manager.persisted === "function") {
      persisted = await manager.persisted().catch(() => null);
    }
    return {
      usageBytes: estimate.usage ?? 0,
      quotaBytes: estimate.quota ?? 0,
      persisted,
    };
  } catch {
    return null;
  }
}

export async function requestPersistentStorage(): Promise<boolean> {
  const manager = storageManager();
  if (!manager || typeof manager.persist !== "function") return false;
  try {
    return await manager.persist();
  } catch {
    return false;
  }
}
