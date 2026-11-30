export const SHARE_TOKEN_BYTES = 32;
export const SHARE_KEY_BYTES = 32;
export const SHARE_TOKEN_LENGTH = 43;

export const SHARE_MIN_EXPIRY_MS = 3_600_000;
export const SHARE_MAX_EXPIRY_MS = 90 * 86_400_000;
export const SHARE_EXPIRY_CLOCK_SKEW_MS = 5 * 60_000;

export const SHARE_MAX_VIEWS = 1000;
export const SHARE_PASSWORD_MIN_LENGTH = 8;
export const SHARE_PASSWORD_MAX_LENGTH = 128;

export const SHARE_MAX_DOCUMENTS = 20;
export const SHARE_MAX_FILES = 50;
export const SHARE_MAX_FILE_BYTES = 25 * 1024 * 1024;
export const SHARE_MAX_BUNDLE_BYTES = 2 * 1024 * 1024;

export const SHARE_BUCKET = "shares";
export const SHARE_BUNDLE_OBJECT = "bundle.json";
export const SHARE_SIGNED_URL_TTL_SECONDS = 60;

export const SHARE_RATE_LIMITS = {
  ip: { max: 60, windowSeconds: 300 },
  token: { max: 30, windowSeconds: 300 },
  password: { max: 8, windowSeconds: 900 },
  create: { max: 30, windowSeconds: 3600 },
} as const;

export const SHARE_PURGE_GRACE = "30 days";

export const SHARE_FILE_MIME_TYPES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "image/heic",
] as const;

export type ShareFileMime = (typeof SHARE_FILE_MIME_TYPES)[number];
