export type { LogLevel, LogRecord, LogSink, Logger } from "./types";
export { consoleSink, createLogger, getLogLevel, logger } from "./logger";
export { REDACTED, isSensitiveKey, redact, redactContext, redactErrorMessage, redactString } from "./redact";
export type { RedactOptions } from "./redact";
