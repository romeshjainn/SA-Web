import "server-only";
import { parseServerConfig, type ServerConfig } from "./schema";

let cached: ServerConfig | undefined;

/** Validated server configuration from `process.env`, computed once per process. Throws `ConfigError`. */
export function getServerConfig(): ServerConfig {
  cached ??= Object.freeze(parseServerConfig(process.env)) as ServerConfig;
  return cached;
}

export type { DbConfig, ServerConfig } from "./schema";
export { ConfigError } from "./schema";
