import type { LogLevel, LogRecord } from "./types";
import { setLogLevelOverride, setLogSink } from "./logger";

/**
 * Test-only entry point (`@/core/logging/testing`). Production code must not import it: ESLint
 * forbids it under src/** outside core/logging, so no module can redirect or silence all logs.
 */
export { setLogLevelOverride, setLogSink };

export interface CapturedLogs {
  /** Records received since capture started (already redacted). */
  records: LogRecord[];
  /** All records serialised as JSON lines, for canary scans. */
  text(): string;
  /** Restores the previous sink and level threshold. */
  restore(): void;
}

/** Test helper: capture every record (default threshold "debug") instead of printing it. */
export function captureLogs(options: { level?: LogLevel } = {}): CapturedLogs {
  const records: LogRecord[] = [];
  const prevSink = setLogSink((r) => records.push(r));
  const prevLevel = setLogLevelOverride(options.level ?? "debug");
  let restored = false;
  return {
    records,
    text: () => records.map((r) => JSON.stringify(r)).join("\n"),
    restore: () => {
      if (restored) return;
      restored = true;
      setLogSink(prevSink);
      setLogLevelOverride(prevLevel);
    },
  };
}
