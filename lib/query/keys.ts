export const QUERY_KEYS = {
  securityOverview: "security/overview",
  devices: "security/devices",
  shares: "shares",
} as const;

export const STALE_MS = {
  securityOverview: 5 * 60_000,
  devices: 5 * 60_000,
  shares: 2 * 60_000,
} as const;
