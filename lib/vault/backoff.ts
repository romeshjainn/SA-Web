export const BACKOFF_BASE_MS = 1000;
export const BACKOFF_MAX_MS = 30_000;
export const BACKOFF_STORAGE_KEY = "vault:unlock-backoff";

export function backoffDelayMs(failures: number): number {
  if (!Number.isFinite(failures) || failures <= 0) return 0;
  const exponent = Math.min(Math.floor(failures) - 1, 30);
  return Math.min(BACKOFF_BASE_MS * 2 ** exponent, BACKOFF_MAX_MS);
}

export type BackoffStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

type BackoffRecord = { failures: number; lastFailureAt: number };

export type AttemptLimiter = {
  failures(): number;
  retryAt(): number | null;
  remainingMs(): number;
  recordFailure(): number;
  reset(): void;
};

export function createAttemptLimiter(options: { storage?: BackoffStorage | null; now?: () => number } = {}): AttemptLimiter {
  const now = options.now ?? Date.now;
  const storage = options.storage ?? null;
  let memory: BackoffRecord = read();

  function read(): BackoffRecord {
    try {
      const raw = storage?.getItem(BACKOFF_STORAGE_KEY);
      if (!raw) return { failures: 0, lastFailureAt: 0 };
      const parsed = JSON.parse(raw) as Partial<BackoffRecord>;
      const failures = Number.isInteger(parsed.failures) && (parsed.failures as number) > 0 ? (parsed.failures as number) : 0;
      const lastFailureAt = typeof parsed.lastFailureAt === "number" && Number.isFinite(parsed.lastFailureAt) ? parsed.lastFailureAt : 0;
      return { failures: Math.min(failures, 1000), lastFailureAt: Math.min(lastFailureAt, now()) };
    } catch {
      return { failures: 0, lastFailureAt: 0 };
    }
  }

  function current(): BackoffRecord {
    const stored = read();
    if (stored.failures > memory.failures || stored.lastFailureAt > memory.lastFailureAt) memory = stored;
    return memory;
  }

  function write(record: BackoffRecord) {
    memory = record;
    try {
      if (record.failures === 0) storage?.removeItem(BACKOFF_STORAGE_KEY);
      else storage?.setItem(BACKOFF_STORAGE_KEY, JSON.stringify(record));
    } catch {}
  }

  function retryAt() {
    const record = current();
    if (record.failures === 0) return null;
    const at = record.lastFailureAt + backoffDelayMs(record.failures);
    return at > now() ? at : null;
  }

  return {
    failures: () => current().failures,
    retryAt,
    remainingMs() {
      const at = retryAt();
      return at === null ? 0 : Math.max(0, at - now());
    },
    recordFailure() {
      const record = current();
      const failures = record.failures + 1;
      write({ failures, lastFailureAt: now() });
      return backoffDelayMs(failures);
    },
    reset() {
      write({ failures: 0, lastFailureAt: 0 });
    },
  };
}
