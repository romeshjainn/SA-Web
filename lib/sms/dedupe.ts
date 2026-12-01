import type { SmsMessage, SmsRecord } from "@/lib/sms/types";
import { normalizeSms } from "@/lib/sms/classify";
import { issuerOfSender } from "@/lib/sms/senders";

const REFERENCE_WINDOW_MS = 3 * 86_400_000;
const REPEAT_WINDOW_MS = 3 * 60_000;
const STATED = ["balance", "outstanding", "available"] as const;

export async function fingerprintOf({ address, body, date }: SmsMessage) {
  const source = `${issuerOfSender(address)?.id ?? address}|${date}|${normalizeSms(body)}`;
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(source)));
  return Array.from(digest.slice(0, 16), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export const sameTarget = (a: SmsRecord, b: SmsRecord) => a.target.type === b.target.type && a.target.id === b.target.id;

function isDuplicate(a: SmsRecord, b: SmsRecord) {
  if (a.fingerprint === b.fingerprint) return true;
  if (!a.direction || a.direction !== b.direction || a.amount !== b.amount || !sameTarget(a, b)) return false;
  const gap = Math.abs(a.at - b.at);
  if (a.reference && b.reference) return a.reference === b.reference && gap <= REFERENCE_WINDOW_MS;
  const differ = STATED.some((key) => a[key] !== undefined && b[key] !== undefined && a[key] !== b[key]);
  return !differ && gap <= REPEAT_WINDOW_MS;
}

function merge(existing: SmsRecord, next: SmsRecord): SmsRecord {
  const addsStated = STATED.some((key) => existing[key] === undefined && next[key] !== undefined);
  return {
    ...existing,
    at: addsStated ? Math.max(existing.at, next.at) : existing.at,
    balance: existing.balance ?? next.balance,
    outstanding: existing.outstanding ?? next.outstanding,
    available: existing.available ?? next.available,
    reference: existing.reference ?? next.reference,
    counterparty: existing.counterparty ?? next.counterparty,
  };
}

export function addRecord(records: SmsRecord[], next: SmsRecord): SmsRecord[] {
  const index = records.findIndex((record) => isDuplicate(record, next));
  if (index < 0) return [...records, next];
  return records.map((record, at) => (at === index ? merge(record, next) : record));
}
