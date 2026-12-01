const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

export const SMS_SYNC = {
  overlapMs: 60 * MINUTE,
  firstSyncMs: 30 * DAY,
  resumeThrottleMs: MINUTE,
  pageSize: 200,
  maxPages: 50,
  seenRetentionMs: 3 * DAY,
  recordRetentionMs: 120 * DAY,
  remoteWaitMs: 8_000,
};

export type SmsSyncConfig = typeof SMS_SYNC;
