import { describe, expect, it } from "vitest";
import { BACKOFF_STORAGE_KEY, backoffDelayMs, createAttemptLimiter } from "@/lib/vault/backoff";
import { MemoryStorage } from "./fixtures";

describe("backoff schedule", () => {
  it("doubles from 1s and caps at 30s", () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7, 50, 10_000].map(backoffDelayMs)).toEqual([
      0, 1000, 2000, 4000, 8000, 16000, 30000, 30000, 30000, 30000,
    ]);
  });

  it("treats invalid failure counts as no delay", () => {
    expect(backoffDelayMs(-1)).toBe(0);
    expect(backoffDelayMs(Number.NaN)).toBe(0);
  });
});

describe("attempt limiter", () => {
  it("blocks until the delay elapses and never locks out permanently", () => {
    let now = 0;
    const limiter = createAttemptLimiter({ storage: new MemoryStorage(), now: () => now });
    expect(limiter.remainingMs()).toBe(0);
    for (let i = 0; i < 20; i++) {
      limiter.recordFailure();
      expect(limiter.remainingMs()).toBe(backoffDelayMs(i + 1));
      now += backoffDelayMs(i + 1);
      expect(limiter.remainingMs()).toBe(0);
      expect(limiter.retryAt()).toBeNull();
    }
    expect(limiter.failures()).toBe(20);
    limiter.reset();
    expect(limiter.failures()).toBe(0);
  });

  it("persists across instances and survives storage being cleared mid-session", () => {
    const now = 100;
    const storage = new MemoryStorage();
    const a = createAttemptLimiter({ storage, now: () => now });
    a.recordFailure();
    a.recordFailure();
    const b = createAttemptLimiter({ storage, now: () => now });
    expect(b.failures()).toBe(2);
    expect(b.retryAt()).toBe(2100);
    storage.clear();
    expect(a.failures()).toBe(2);
    expect(a.remainingMs()).toBe(2000);
  });

  it("ignores corrupt or future-dated stored state safely", () => {
    const now = 1000;
    const storage = new MemoryStorage();
    storage.setItem(BACKOFF_STORAGE_KEY, "{not json");
    expect(createAttemptLimiter({ storage, now: () => now }).failures()).toBe(0);
    storage.setItem(BACKOFF_STORAGE_KEY, JSON.stringify({ failures: 3, lastFailureAt: 10 ** 12 }));
    const limiter = createAttemptLimiter({ storage, now: () => now });
    expect(limiter.failures()).toBe(3);
    expect(limiter.remainingMs()).toBe(4000);
  });

  it("works without storage", () => {
    let now = 0;
    const limiter = createAttemptLimiter({ storage: null, now: () => now });
    expect(limiter.recordFailure()).toBe(1000);
    expect(limiter.remainingMs()).toBe(1000);
    now = 1000;
    expect(limiter.remainingMs()).toBe(0);
  });
});
