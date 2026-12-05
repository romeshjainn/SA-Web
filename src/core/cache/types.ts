/** Cache lifecycle contract (Phase 04): explicit populate / invalidate / expire / wipe. */
export interface CachePolicy {
  /** Keep encrypted cache after lock (offline access) or wipe it. */
  onLock: "keep_encrypted" | "wipe";
  /** Logout always wipes; listed for explicitness. */
  onLogout: "wipe";
  /** Max age before a cached record is revalidated, ms. */
  maxAgeMs: number;
}

export interface Cache<T> {
  get(key: string): T | undefined;
  set(key: string, value: T): void;
  invalidate(key?: string): void;
  wipe(): void;
}
