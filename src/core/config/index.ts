// Pure, isomorphic-safe exports. `getServerConfig` lives in "@/core/config/server" (server-only).
export {
  ConfigError,
  DB_DRIVERS,
  DEFAULT_PGLITE_DIR,
  NODE_ENVS,
  parseServerConfig,
  serverEnvSchema,
} from "./schema";
export type { DbConfig, DbDriver, EnvSource, NodeEnv, ServerConfig } from "./schema";
