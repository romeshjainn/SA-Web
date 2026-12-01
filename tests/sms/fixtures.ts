import type { SmsMessage, SmsRecord, SmsState } from "@/lib/sms/types";

export const NOW = Date.parse("2026-12-01T12:00:00+05:30");
export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;

export const sms = (address: string, body: string, date = NOW): SmsMessage => ({ address, body, date });

let count = 0;

export const record = (extra: Partial<SmsRecord> = {}): SmsRecord => ({
  fingerprint: `fp-${++count}`,
  target: { type: "bank", id: "a1" },
  at: NOW,
  ...extra,
});

export const state = (extra: Partial<SmsState> = {}): SmsState => ({
  v: 1,
  startedAt: NOW - HOUR,
  processed: 0,
  updates: 0,
  seen: {},
  records: [],
  derived: {},
  ...extra,
});
