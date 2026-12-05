import type { LogLevel, LogRecord, LogSink, Logger } from "./types";
import { redactContext, redactString } from "./redact";

const LEVEL_RANK: Record<LogLevel, number> = { debug: 10, info: 20, warn: 30, error: 40 };

function isLogLevel(v: unknown): v is LogLevel {
  return typeof v === "string" && v in LEVEL_RANK;
}

/** Default sink: one JSON line per record on the console. No network, no telemetry. */
export const consoleSink: LogSink = (record) => {
  const line = JSON.stringify(record);
  if (record.level === "error") console.error(line);
  else if (record.level === "warn") console.warn(line);
  else console.log(line);
};

let sink: LogSink = consoleSink;
let levelOverride: LogLevel | undefined;

/**
 * Installs a sink; returns the previous one. Pass `null` to restore the console sink.
 * Test-only: re-exported from `@/core/logging/testing`, not from the public barrel.
 */
export function setLogSink(next: LogSink | null): LogSink {
  const prev = sink;
  sink = next ?? consoleSink;
  return prev;
}

/** Overrides the env-derived threshold (tests). Pass `undefined` to clear. Returns previous override. */
export function setLogLevelOverride(level: LogLevel | undefined): LogLevel | undefined {
  const prev = levelOverride;
  levelOverride = level;
  return prev;
}

/** Threshold: override, else `PV_LOG_LEVEL`, else "info". */
export function getLogLevel(): LogLevel {
  if (levelOverride) return levelOverride;
  const env = typeof process !== "undefined" ? process.env?.PV_LOG_LEVEL?.trim().toLowerCase() : undefined;
  return isLogLevel(env) ? env : "info";
}

function includeStack(): boolean {
  return typeof process !== "undefined" && process.env?.NODE_ENV === "development";
}

/** Anything that is not explicitly development or test is treated as production (fail closed). */
function isProduction(): boolean {
  const env = typeof process !== "undefined" ? process.env?.NODE_ENV : undefined;
  return env !== "development" && env !== "test";
}

function emit(level: LogLevel, event: string, bindings: Record<string, unknown>, context?: Record<string, unknown>): void {
  try {
    if (LEVEL_RANK[level] < LEVEL_RANK[getLogLevel()]) return;
    const record: LogRecord = {
      level,
      event: redactString(String(event), 256),
      time: new Date().toISOString(),
      context: redactContext({ ...bindings, ...(context ?? {}) }, {
        includeStack: includeStack(),
        production: isProduction(),
      }),
    };
    sink(record);
  } catch {
    // Logging must never throw into application code.
  }
}

export function createLogger(bindings: Record<string, unknown> = {}): Logger {
  return {
    debug: (event, context) => emit("debug", event, bindings, context),
    info: (event, context) => emit("info", event, bindings, context),
    warn: (event, context) => emit("warn", event, bindings, context),
    error: (event, context) => emit("error", event, bindings, context),
    child: (more) => createLogger({ ...bindings, ...more }),
  };
}

/** Root application logger. */
export const logger: Logger = createLogger();
