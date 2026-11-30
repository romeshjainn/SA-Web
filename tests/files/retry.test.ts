import { describe, expect, it, vi } from "vitest";
import { backoffDelay, withRetry } from "@/lib/files/retry";

describe("withRetry", () => {
  it("retries until success with exponential delays", async () => {
    const delays: number[] = [];
    let calls = 0;
    const result = await withRetry(
      async () => {
        calls++;
        if (calls < 3) throw new Error("transient");
        return "ok";
      },
      { sleep: async (ms) => void delays.push(ms), random: () => 1, baseDelayMs: 100, maxDelayMs: 10_000 },
    );
    expect(result).toBe("ok");
    expect(calls).toBe(3);
    expect(delays).toEqual([100, 200]);
  });

  it("gives up after the retry budget and rethrows the last error", async () => {
    const fn = vi.fn(async () => {
      throw new Error("down");
    });
    await expect(withRetry(fn, { retries: 2, sleep: async () => undefined })).rejects.toThrow("down");
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it("does not retry non-retryable errors", async () => {
    const fn = vi.fn(async () => {
      throw new Error("fatal");
    });
    await expect(withRetry(fn, { shouldRetry: () => false, sleep: async () => undefined })).rejects.toThrow("fatal");
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("stops when aborted", async () => {
    const controller = new AbortController();
    const fn = vi.fn(async () => {
      controller.abort();
      throw new Error("x");
    });
    await expect(withRetry(fn, { signal: controller.signal, sleep: async () => undefined })).rejects.toMatchObject({ name: "AbortError" });
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("caps backoff and applies jitter in the upper half", () => {
    expect(backoffDelay(10, 500, 8000, () => 0)).toBe(4000);
    expect(backoffDelay(10, 500, 8000, () => 1)).toBe(8000);
    expect(backoffDelay(0, 500, 8000, () => 0.5)).toBe(375);
  });
});
