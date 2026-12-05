/**
 * Redaction engine for structured logs. Pure, dependency-free and isomorphic.
 * Never throws: every public function falls back to a fully redacted placeholder.
 */

export const REDACTED = "[REDACTED]";

/** Matched as a case-insensitive substring of the key name. */
const SENSITIVE_KEY_SUBSTRINGS = [
  "password",
  "passwd",
  "passphrase",
  "secret",
  "token",
  "key",
  "cvv",
  "cvc",
  "card",
  "aadhaar",
  "iban",
  "account",
  "ciphertext",
  "plaintext",
  "cleartext",
  "decrypted",
  "recovery",
  "authorization",
  "cookie",
  "database_url",
  "databaseurl",
  "connectionstring",
  "dsn",
  "session",
  "salt",
  "nonce",
  "credential",
  "private",
  "mnemonic",
  "payload",
  "email",
  "phone",
  "mobile",
];

/**
 * Short or ambiguous terms match only as a whole key segment (camelCase / snake_case / kebab-case
 * boundaries, or the whole key) to avoid redacting e.g. "mapping" (pin), "activity" (iv),
 * "bypass" (pass), "author" (auth), "seeded" (seed), "antibody" (body) or "adobe" (dob).
 */
const SENSITIVE_KEY_SEGMENTS = new Set([
  "pin",
  "otp",
  "pan",
  "iv",
  "ssn",
  "cvv2",
  "pwd",
  "pw",
  "pass",
  "auth",
  "bearer",
  "jwt",
  "seed",
  "dek",
  "kek",
  "body",
  "dob",
]);

/**
 * Keys (exact name, case-insensitive) that are removed from logged objects entirely, at any
 * depth: they conventionally hold decrypted vault content, which must never reach a log even as
 * a "[REDACTED]" marker. `recordId`, `fieldCount` etc. are unaffected.
 */
const DROPPED_KEYS = new Set(["plaintext", "decrypted", "record", "fields"]);

export interface RedactOptions {
  /** Maximum nesting depth before values are replaced with "[MaxDepth]". */
  maxDepth?: number;
  /** Maximum keys per object / items per array. */
  maxEntries?: number;
  /** Maximum total nodes visited per call. */
  maxNodes?: number;
  /** Maximum string length kept (longer strings are truncated). */
  maxStringLength?: number;
  /** Include (redacted) Error stacks. Never true in production. */
  includeStack?: boolean;
  /**
   * Production mode: database driver errors (those carrying a SQLSTATE `code`) are logged as
   * `{ name, code }` only; their message is dropped, not merely redacted.
   */
  production?: boolean;
}

const DEFAULTS: Required<RedactOptions> = {
  maxDepth: 8,
  maxEntries: 100,
  maxNodes: 2000,
  maxStringLength: 2048,
  includeStack: false,
  production: false,
};

function keySegments(key: string): string[] {
  return key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((s) => s.toLowerCase());
}

/** True when a property name indicates sensitive content. */
export function isSensitiveKey(key: string): boolean {
  const lower = key.toLowerCase();
  if (SENSITIVE_KEY_SUBSTRINGS.some((s) => lower.includes(s))) return true;
  if (SENSITIVE_KEY_SEGMENTS.has(lower)) return true;
  return keySegments(key).some((seg) => SENSITIVE_KEY_SEGMENTS.has(seg));
}

function luhnValid(digits: string): boolean {
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = digits.charCodeAt(i) - 48;
    if (d < 0 || d > 9) return false;
    if (double) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    double = !double;
  }
  return sum % 10 === 0;
}

/*
 * Linear-time rule for every value pattern below (NEW-3, ReDoS): a variable-length run may only
 * START where the previous character cannot belong to the same run (negative lookbehind on the
 * run's own class), and every other repetition is bounded. Runs are then maximal and disjoint, so
 * the work per string is O(length). Never add `\b…*` prefixes or unbounded lazy runs here;
 * tests/core/logger-redos.test.ts guards this.
 */
const CANARY_RE = /CANARY-/i;
const JWT_RE = /(?<![A-Za-z0-9_-])eyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]*/g;
/** `scheme://userinfo@host`: userinfo (user and password) is replaced; scheme and host are kept. */
const URL_USERINFO_RE = /(?<![a-z0-9+.-])([a-z][a-z0-9+.-]{0,31}:\/\/)[^/\s?#@]{1,512}@/gi;
/** Scheme-less `user:pass@host` (e.g. `vault:pw@db.example`): the whole userinfo is replaced. */
const BARE_USERINFO_RE = /(?<![A-Za-z0-9._%+-])[A-Za-z0-9._%+-]{1,64}:[^\s/?#@:]{1,128}@(?=[A-Za-z0-9[])/g;
/** `Bearer <token>` of any length. */
const BEARER_RE = /\b(Bearer)\s{1,16}[^\s,;"']+/gi;
/** `Basic <base64>`: redacted when it decodes to `user:pass` (so "Basic plan" stays readable). */
const BASIC_RE = /\b(Basic)\s{1,16}([A-Za-z0-9+/]{1,1024}={0,2})(?![A-Za-z0-9+/=])/gi;
/**
 * `password=…`, `db_password: …`, `"secret": "…"`, `?token=…` style pairs in free text. The
 * keyword is matched anywhere (any prefix such as `db_` stays as plain text) and must be followed
 * directly by an optional quote and the separator. Quoted values are bounded and may be
 * unterminated (still redacted).
 */
const SECRET_PAIR_RE =
  /((?:password|passwd|passphrase|pwd|pass|secret|token|api[_-]?key|private[_-]?key|access[_-]?key|mnemonic|seed|otp|pin|cvv|credential)["']?\s{0,16}[:=]\s{0,16})("[^"\n]{0,512}"?|'[^'\n]{0,512}'?|[^\s&,;"']{1,512})/gi;
/** 13–19 digits, optionally separated by single spaces, dashes or dots (Luhn checked). */
const CARD_RE = /(?<!\d[ .-]?)\d(?:[ .-]?\d){12,18}(?![ .-]?\d)/g;
/** 12 digits starting 2–9, contiguous or 4-4-4 with one consistent separator: Aadhaar-like. */
const AADHAAR_RE = /(?<!\d[ .-]?)[2-9]\d{3}([ .-]?)\d{4}\1\d{4}(?![ .-]?\d)/g;
const HEX_RE = /(?<![0-9A-Fa-f])[0-9A-Fa-f]{32,}(?![0-9A-Fa-f])/g;
/** ≥ 22 base64/base64url characters (a 128-bit key is 22 characters unpadded). */
const BASE64_RE = /(?<![A-Za-z0-9+/_=-])[A-Za-z0-9+/_-]{22,}={0,2}(?![A-Za-z0-9+/_=-])/g;
/** Quoted substrings inside error messages (drivers quote the offending input value there). */
const QUOTED_RE = /"[^"\n]*"|'[^'\n]*'/g;

function looksLikeBase64Blob(s: string): boolean {
  // Upper + lower + digit: a random 22+ char base64 string has all three ~97% of the time, while
  // words, paths ("/credentials/edit") and snake/kebab identifiers usually lack one of them.
  return /[A-Z]/.test(s) && /[a-z]/.test(s) && /[0-9]/.test(s);
}

function isBasicCredential(b64: string): boolean {
  // Pre-validate so ordinary words ("Basic plan") never reach the (slow) throwing path of atob.
  const bare = b64.replace(/=+$/, "");
  if (bare.length < 4 || bare.length % 4 === 1) return false;
  try {
    return typeof atob === "function" && atob(bare.padEnd(Math.ceil(bare.length / 4) * 4, "=")).includes(":");
  } catch {
    return false;
  }
}

/** Absolute cap on characters kept per string, whatever `maxStringLength` says (NEW-3). */
export const MAX_STRING_LENGTH = 16 * 1024;
/** Extra characters scanned past the cut so a secret straddling it is still recognised. */
const SCAN_MARGIN = 256;

/**
 * Redacts sensitive patterns inside a string value. Strings are cut BEFORE pattern scanning: at
 * most `maxLength + 256` characters (maxLength capped at MAX_STRING_LENGTH) are scanned, and the
 * output is truncated to `maxLength`.
 */
export function redactString(input: string, maxLength = DEFAULTS.maxStringLength): string {
  try {
    const limit = Math.max(0, Math.min(Number.isFinite(maxLength) ? maxLength : 0, MAX_STRING_LENGTH));
    let out = input.length > limit + SCAN_MARGIN ? input.slice(0, limit + SCAN_MARGIN) : input;
    if (CANARY_RE.test(out)) return REDACTED;
    out = out.replace(URL_USERINFO_RE, "$1[REDACTED]@");
    out = out.replace(BARE_USERINFO_RE, "[REDACTED]@");
    out = out.replace(BEARER_RE, "$1 [REDACTED]");
    out = out.replace(BASIC_RE, (m: string, scheme: string, b64: string) =>
      isBasicCredential(b64) ? `${scheme} [REDACTED]` : m,
    );
    out = out.replace(SECRET_PAIR_RE, "$1[REDACTED]");
    out = out.replace(JWT_RE, "[REDACTED:jwt]");
    out = out.replace(CARD_RE, (m) => (luhnValid(m.replace(/[ .-]/g, "")) ? "[REDACTED:pan]" : m));
    out = out.replace(AADHAAR_RE, "[REDACTED:id]");
    out = out.replace(HEX_RE, "[REDACTED:hex]");
    out = out.replace(BASE64_RE, (m) => (looksLikeBase64Blob(m) ? "[REDACTED:blob]" : m));
    if (input.length > limit || out.length > limit) out = `${out.slice(0, limit)}…[truncated]`;
    return out;
  } catch {
    return REDACTED;
  }
}

/** Error-message redaction: value patterns plus every quoted substring (drivers echo input there). */
export function redactErrorMessage(message: string, maxLength = 512): string {
  try {
    return redactString(
      message.replace(QUOTED_RE, (q) => `${q[0]}${REDACTED}${q[0]}`),
      maxLength,
    );
  } catch {
    return REDACTED;
  }
}

function redactNumber(n: number | bigint): number | bigint | string {
  const s = n.toString();
  if (/^\d{13,19}$/.test(s) && luhnValid(s)) return "[REDACTED:pan]";
  if (/^[2-9]\d{11}$/.test(s)) return "[REDACTED:id]";
  return n;
}

interface State {
  opts: Required<RedactOptions>;
  ancestors: WeakSet<object>;
  nodes: number;
}

/** PostgreSQL SQLSTATE (5 chars, e.g. "22P02"): marks a database driver error. */
const SQLSTATE_RE = /^[0-9A-Z]{5}$/;

function redactError(err: Error, depth: number, st: State): Record<string, unknown> {
  const code = (err as { code?: unknown }).code;
  const isDriverError = typeof code === "string" && SQLSTATE_RE.test(code);
  // Only name/message/code/cause are read: driver `detail`/`where`/`hint` fields are never logged.
  const out: Record<string, unknown> = { name: redactString(String(err.name ?? "Error"), 128) };
  if (!(st.opts.production && isDriverError)) {
    out.message = redactErrorMessage(String(err.message ?? ""), 512);
  }
  if (typeof code === "string") out.code = redactString(code, 64);
  if (st.opts.includeStack && typeof err.stack === "string") out.stack = redactErrorMessage(err.stack, 4096);
  if (err.cause !== undefined) out.cause = walk(err.cause, depth + 1, st);
  return out;
}

function walk(value: unknown, depth: number, st: State): unknown {
  st.nodes++;
  if (st.nodes > st.opts.maxNodes) return "[Truncated]";
  switch (typeof value) {
    case "string":
      return redactString(value, st.opts.maxStringLength);
    case "number":
    case "bigint":
      return redactNumber(value);
    case "boolean":
    case "undefined":
      return value;
    case "symbol":
      return "[Symbol]";
    case "function":
      return "[Function]";
  }
  if (value === null) return null;
  const obj = value as object;
  if (depth >= st.opts.maxDepth) return "[MaxDepth]";
  if (st.ancestors.has(obj)) return "[Circular]";
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? "Invalid Date" : value.toISOString();
  if (ArrayBuffer.isView(value) || value instanceof ArrayBuffer) {
    return `[Binary ${(value as ArrayBuffer).byteLength} bytes]`;
  }
  if (value instanceof URL) return redactString(value.toString(), st.opts.maxStringLength);
  if (value instanceof RegExp) return "[RegExp]";

  st.ancestors.add(obj);
  try {
    if (value instanceof Error) return redactError(value, depth, st);
    if (Array.isArray(value) || value instanceof Set) {
      const items = Array.isArray(value) ? value : Array.from(value);
      const out = items.slice(0, st.opts.maxEntries).map((v) => walk(v, depth + 1, st));
      if (items.length > st.opts.maxEntries) out.push(`[+${items.length - st.opts.maxEntries} more]`);
      return out;
    }
    const entries: [string, unknown][] =
      value instanceof Map
        ? Array.from(value.entries()).map(([k, v]) => [String(k), v])
        : Object.keys(obj).map((k) => [k, safeGet(obj, k)]);
    const out: Record<string, unknown> = {};
    let count = 0;
    for (const [k, v] of entries) {
      if (count >= st.opts.maxEntries) {
        out["[truncated]"] = `${entries.length - count} more keys`;
        break;
      }
      if (DROPPED_KEYS.has(k.toLowerCase())) continue;
      const safeKey = redactString(k, 128);
      out[safeKey] = isSensitiveKey(k) ? REDACTED : walk(v, depth + 1, st);
      count++;
    }
    return out;
  } finally {
    st.ancestors.delete(obj);
  }
}

function safeGet(obj: object, key: string): unknown {
  try {
    return (obj as Record<string, unknown>)[key];
  } catch {
    return "[Unreadable]";
  }
}

/** Deep-redacts any value. Cycle-safe, bounded, never throws. */
export function redact(value: unknown, options: RedactOptions = {}): unknown {
  try {
    const st: State = { opts: { ...DEFAULTS, ...options }, ancestors: new WeakSet(), nodes: 0 };
    return walk(value, 0, st);
  } catch {
    return REDACTED;
  }
}

/** Deep-redacts a context object (keys and values). */
export function redactContext(
  context: Record<string, unknown>,
  options: RedactOptions = {},
): Record<string, unknown> {
  const out = redact(context, options);
  return out !== null && typeof out === "object" && !Array.isArray(out)
    ? (out as Record<string, unknown>)
    : { value: out };
}
