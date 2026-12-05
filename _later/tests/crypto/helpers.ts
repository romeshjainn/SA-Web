/** Shared helpers for crypto tests. Synthetic data only. */
import type { Bytes } from "@/core/crypto/types";

export const CANARY = "CANARY-SECRET-7f3a";
export const TEST_EMAIL = "alice.synthetic@example.test";
export const TEST_PASSWORD = `correct horse battery staple ${CANARY}`;

export function hex(s: string): Bytes {
  const clean = s.replace(/\s+/g, "");
  if (clean.length % 2 !== 0) throw new Error("odd hex");
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  return out;
}

export function toHex(b: Uint8Array): string {
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}

/** Runs `fn` and returns the thrown error (fails the test if nothing was thrown). */
export async function caught(fn: () => unknown): Promise<unknown> {
  try {
    await fn();
  } catch (e) {
    return e;
  }
  throw new Error("expected function to throw");
}

/** Asserts that no secret canary appears anywhere in the value's JSON or string form. */
export function expectNoCanary(value: unknown, extra: string[] = []): void {
  const text = typeof value === "string" ? value : `${JSON.stringify(value)} ${String(value)}`;
  for (const needle of [CANARY, ...extra]) expect(text.includes(needle)).toBe(false);
}
