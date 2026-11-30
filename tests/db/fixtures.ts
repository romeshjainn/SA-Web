import { randomBytes, randomUUID } from "node:crypto";

export type TestEnvelope = { v: 1; iv: string; ct: string };

export function envelope(size = 32): TestEnvelope {
  return {
    v: 1,
    iv: randomBytes(12).toString("base64url"),
    ct: randomBytes(size).toString("base64url"),
  };
}

export function kdf() {
  return {
    alg: "argon2id",
    v: 19,
    memoryKiB: 65536,
    iterations: 3,
    parallelism: 1,
    salt: randomBytes(16).toString("base64url"),
  };
}

export function sha256Hex(): string {
  return randomBytes(32).toString("hex");
}

export function tokenHash(): string {
  return randomBytes(32).toString("hex");
}

export function hoursFromNow(hours: number): string {
  return new Date(Date.now() + hours * 3_600_000).toISOString();
}

export { randomUUID };

export const PERMISSION_DENIED = /permission denied/;
export const RLS_VIOLATION = /row-level security/;
