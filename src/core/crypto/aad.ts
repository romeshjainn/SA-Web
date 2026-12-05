/**
 * Additional authenticated data (CRYPTO_ARCHITECTURE.md §2–3). Components may not contain "|",
 * so every AAD has exactly one parse and record AADs (7 fields) never equal wrap AADs (6 fields).
 */
import { utf8Encode } from "./encoding";
import { CryptoError } from "./errors";
import type { Bytes, RecordAadFields, WrapKind } from "./types";

const MAX_COMPONENT = 200;
const FORBIDDEN = /[|\u0000-\u001f\u007f]/;

function component(v: unknown): string {
  if (typeof v !== "string" || v.length === 0 || v.length > MAX_COMPONENT || FORBIDDEN.test(v) || !v.isWellFormed()) {
    throw new CryptoError("invalid_input");
  }
  return v;
}

function nonNegativeInt(v: unknown, min: number): number {
  if (typeof v !== "number" || !Number.isSafeInteger(v) || v < min) throw new CryptoError("invalid_input");
  return v;
}

/** UTF-8("pv|v1|" + purpose + "|" + ownerId + "|" + recordType + "|" + recordId + "|" + revision). */
export function buildAad(ctx: RecordAadFields): Bytes {
  if (typeof ctx !== "object" || ctx === null) throw new CryptoError("invalid_input");
  const parts = [
    component(ctx.purpose),
    component(ctx.ownerId),
    component(ctx.recordType),
    component(ctx.recordId),
    String(nonNegativeInt(ctx.revision, 0)),
  ];
  return utf8Encode(`pv|v1|${parts.join("|")}`);
}

/** UTF-8("pv|v1|vk|" + kind + "|" + userId + "|" + keyVersion), keyVersion ≥ 1. */
export function buildVaultKeyWrapAad(kind: WrapKind, userId: string, keyVersion: number): Bytes {
  if (kind !== "mp" && kind !== "rk") throw new CryptoError("invalid_input");
  return utf8Encode(`pv|v1|vk|${kind}|${component(userId)}|${nonNegativeInt(keyVersion, 1)}`);
}
