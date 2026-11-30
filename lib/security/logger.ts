export type LogLevel = "debug" | "info" | "warn" | "error";
export type LogContext = Record<string, unknown>;
export type LogSink = (level: LogLevel, line: string) => void;

export const REDACTED = "[redacted]";

const SENSITIVE_KEY =
  /pass(word|phrase|wd)?|secret|token|key|auth|cookie|session|envelope|cipher|ct$|^iv$|salt|nonce|signature|sig$|recovery|otp|pin$|cvv|cvc|card|account|iban|plaintext|content|body|bundle|hash|jwt|credential|private/i;

const SENSITIVE_VALUE_PATTERNS: RegExp[] = [
  /eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]*/g,
  /\b(?:Bearer|Basic)\s+[A-Za-z0-9._~+/=-]+/gi,
  /#k=[A-Za-z0-9_-]+/g,
  /\/s\/[A-Za-z0-9_-]{16,}/g,
  /\b[A-Za-z0-9_+/=-]{32,}\b/g,
  /\b(?:\d[ -]?){12,19}\b/g,
  /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g,
];

const MAX_DEPTH = 4;
const MAX_STRING = 500;

export function redactString(value: string): string {
  let out = value;
  for (const pattern of SENSITIVE_VALUE_PATTERNS) out = out.replace(pattern, REDACTED);
  return out.length > MAX_STRING ? `${out.slice(0, MAX_STRING)}…` : out;
}

export function isSensitiveKey(key: string): boolean {
  return SENSITIVE_KEY.test(key);
}

function redactError(error: Error, depth: number): Record<string, unknown> {
  const out: Record<string, unknown> = { name: error.name, message: redactString(error.message) };
  const digest = (error as { digest?: unknown }).digest;
  if (typeof digest === "string") out.digest = digest;
  const code = (error as { code?: unknown }).code;
  if (typeof code === "string" || typeof code === "number") out.code = code;
  if (error.cause !== undefined && depth < MAX_DEPTH) out.cause = redact(error.cause, depth + 1);
  return out;
}

export function redact(value: unknown, depth = 0): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === "string") return redactString(value);
  if (typeof value === "number" || typeof value === "boolean") return value;
  if (typeof value === "bigint") return value.toString();
  if (typeof value === "function" || typeof value === "symbol") return undefined;
  if (value instanceof Error) return redactError(value, depth);
  if (value instanceof Date) return value.toISOString();
  if (value instanceof Uint8Array || value instanceof ArrayBuffer || ArrayBuffer.isView(value)) return REDACTED;
  if (depth >= MAX_DEPTH) return "[truncated]";
  if (Array.isArray(value)) return value.slice(0, 20).map((item) => redact(item, depth + 1));
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      out[key] = isSensitiveKey(key) ? REDACTED : redact(item, depth + 1);
    }
    return out;
  }
  return REDACTED;
}

const defaultSink: LogSink = (level, line) => {
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.info(line);
};

export type Logger = {
  debug(message: string, context?: LogContext): void;
  info(message: string, context?: LogContext): void;
  warn(message: string, context?: LogContext): void;
  error(message: string, context?: LogContext): void;
};

export function createLogger(scope: string, sink: LogSink = defaultSink): Logger {
  function write(level: LogLevel, message: string, context?: LogContext) {
    if (level === "debug" && process.env.NODE_ENV === "production") return;
    const entry: Record<string, unknown> = {
      level,
      scope,
      msg: redactString(message),
      time: new Date().toISOString(),
    };
    if (context) entry.ctx = redact(context);
    let line: string;
    try {
      line = JSON.stringify(entry);
    } catch {
      line = JSON.stringify({ level, scope, msg: entry.msg, time: entry.time });
    }
    sink(level, line);
  }
  return {
    debug: (message, context) => write("debug", message, context),
    info: (message, context) => write("info", message, context),
    warn: (message, context) => write("warn", message, context),
    error: (message, context) => write("error", message, context),
  };
}

export const logger = createLogger("app");
