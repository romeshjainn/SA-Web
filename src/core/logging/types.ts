export type LogLevel = "debug" | "info" | "warn" | "error";

/** Structured, redacting logger. Context values are redacted by key name and by value pattern. */
export interface Logger {
  debug(event: string, context?: Record<string, unknown>): void;
  info(event: string, context?: Record<string, unknown>): void;
  warn(event: string, context?: Record<string, unknown>): void;
  error(event: string, context?: Record<string, unknown>): void;
  child(bindings: Record<string, unknown>): Logger;
}

export interface LogRecord {
  level: LogLevel;
  event: string;
  time: string;
  context: Record<string, unknown>;
}

/** A sink receives already-redacted records. Tests install a capturing sink for canary scans. */
export type LogSink = (record: LogRecord) => void;
