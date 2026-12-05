/**
 * Pure server environment validation (testable without `server-only`).
 * Error messages name the variable and the rule, never the value.
 */
import { z } from "zod";
import type { LogLevel } from "@/core/logging/types";

export const DB_DRIVERS = ["pglite", "pglite-memory", "pg"] as const;
export type DbDriver = (typeof DB_DRIVERS)[number];

export const NODE_ENVS = ["development", "test", "production"] as const;
export type NodeEnv = (typeof NODE_ENVS)[number];

const LOG_LEVELS = ["debug", "info", "warn", "error"] as const satisfies readonly LogLevel[];

export const DEFAULT_PGLITE_DIR = ".data/pglite";

export type DbConfig =
  | { driver: "pglite"; dataDir: string }
  | { driver: "pglite-memory" }
  | { driver: "pg"; databaseUrl: string };

export interface ServerConfig {
  nodeEnv: NodeEnv;
  db: DbConfig;
  logLevel: LogLevel;
  /** Normalised origin (scheme://host[:port]) or undefined. */
  appOrigin?: string;
  /**
   * PV_SERVER_PEPPER as given (base64/base64url of >= 32 bytes). Secret: never log it. Required
   * in production with the pg driver (enforced where it is used, `@/core/auth/server/pepper`).
   */
  serverPepper?: string;
  /** PV_TRUST_PROXY=1: take the client IP from the first X-Forwarded-For hop (rate limiting). */
  trustProxy?: true;
}

export type EnvSource = Record<string, string | undefined>;

/** Thrown on invalid configuration. `problems` are `VAR: rule` strings without values. */
export class ConfigError extends Error {
  readonly problems: string[];
  constructor(problems: string[]) {
    super(`Invalid server configuration: ${problems.join("; ")}`);
    this.name = "ConfigError";
    this.problems = problems;
  }
}

const emptyToUndefined = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);
const opt = <T extends z.ZodType>(s: T) => z.preprocess(emptyToUndefined, s.optional());

/** Raw shape; cross-field rules are applied in `parseServerConfig`. */
export const serverEnvSchema = z.object({
  NODE_ENV: opt(z.enum(NODE_ENVS)),
  PV_DB_DRIVER: opt(z.enum(DB_DRIVERS)),
  DATABASE_URL: opt(z.string()),
  PV_PGLITE_DIR: opt(z.string()),
  PV_LOG_LEVEL: opt(z.enum(LOG_LEVELS)),
  PV_APP_ORIGIN: opt(z.string()),
  PV_ALLOW_PGLITE_IN_PROD: opt(z.enum(["0", "1"])),
  PV_SERVER_PEPPER: opt(z.string()),
  PV_TRUST_PROXY: opt(z.enum(["0", "1"])),
});

const RULES: Record<string, string> = {
  NODE_ENV: `must be one of ${NODE_ENVS.join(", ")}`,
  PV_DB_DRIVER: `must be one of ${DB_DRIVERS.join(", ")}`,
  PV_LOG_LEVEL: `must be one of ${LOG_LEVELS.join(", ")}`,
  PV_ALLOW_PGLITE_IN_PROD: "must be 0 or 1",
  PV_TRUST_PROXY: "must be 0 or 1",
};

/** Minimum decoded length of PV_SERVER_PEPPER. */
export const MIN_SERVER_PEPPER_BYTES = 32;

/** Decodes base64 or base64url (padding optional); undefined if malformed. Pure (no Buffer). */
export function decodeServerPepper(v: string): Uint8Array | undefined {
  const s = v.trim();
  if (!/^[A-Za-z0-9+/_-]+={0,2}$/.test(s)) return undefined;
  const std = s.replace(/=+$/, "").replace(/-/g, "+").replace(/_/g, "/");
  if (std.length % 4 === 1) return undefined;
  try {
    const bin = atob(std + "=".repeat((4 - (std.length % 4)) % 4));
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return undefined;
  }
}

function isPostgresUrl(v: string): boolean {
  try {
    const u = new URL(v);
    return (u.protocol === "postgres:" || u.protocol === "postgresql:") && u.hostname !== "";
  } catch {
    return false;
  }
}

function normaliseOrigin(v: string): string | undefined {
  try {
    const u = new URL(v);
    if (u.protocol !== "https:" && u.protocol !== "http:") return undefined;
    return u.origin;
  } catch {
    return undefined;
  }
}

/** Validates an env object and returns a typed config, or throws `ConfigError`. */
export function parseServerConfig(env: EnvSource): ServerConfig {
  const parsed = serverEnvSchema.safeParse(env);
  if (!parsed.success) {
    const vars = [...new Set(parsed.error.issues.map((i) => String(i.path[0] ?? "(env)")))];
    throw new ConfigError(vars.map((v) => `${v}: ${RULES[v] ?? "is invalid"}`));
  }
  const e = parsed.data;
  const problems: string[] = [];
  const nodeEnv: NodeEnv = e.NODE_ENV ?? "development";
  const isProd = nodeEnv === "production";
  const allowPgliteInProd = e.PV_ALLOW_PGLITE_IN_PROD === "1";

  let driver: DbDriver | undefined = e.PV_DB_DRIVER;
  if (!driver) {
    if (isProd && !allowPgliteInProd) problems.push("PV_DB_DRIVER: is required (pg) in production");
    driver = "pglite";
  } else if (isProd && driver !== "pg" && !allowPgliteInProd) {
    problems.push("PV_DB_DRIVER: must be pg in production unless PV_ALLOW_PGLITE_IN_PROD=1");
  }

  let db: DbConfig;
  if (driver === "pg") {
    if (!e.DATABASE_URL) problems.push("DATABASE_URL: is required when PV_DB_DRIVER=pg");
    else if (!isPostgresUrl(e.DATABASE_URL)) problems.push("DATABASE_URL: must be a postgres:// or postgresql:// URL");
    db = { driver: "pg", databaseUrl: e.DATABASE_URL ?? "" };
  } else if (driver === "pglite-memory") {
    db = { driver: "pglite-memory" };
  } else {
    db = { driver: "pglite", dataDir: e.PV_PGLITE_DIR ?? DEFAULT_PGLITE_DIR };
  }

  let appOrigin: string | undefined;
  if (e.PV_APP_ORIGIN !== undefined) {
    appOrigin = normaliseOrigin(e.PV_APP_ORIGIN);
    if (!appOrigin) problems.push("PV_APP_ORIGIN: must be an absolute http(s) URL");
  }

  if (e.PV_SERVER_PEPPER !== undefined) {
    const bytes = decodeServerPepper(e.PV_SERVER_PEPPER);
    if (!bytes || bytes.length < MIN_SERVER_PEPPER_BYTES) {
      problems.push(`PV_SERVER_PEPPER: must be base64 of at least ${MIN_SERVER_PEPPER_BYTES} random bytes`);
    }
  }

  if (problems.length > 0) throw new ConfigError(problems);
  return {
    nodeEnv,
    db,
    logLevel: e.PV_LOG_LEVEL ?? "info",
    ...(appOrigin ? { appOrigin } : {}),
    ...(e.PV_SERVER_PEPPER !== undefined ? { serverPepper: e.PV_SERVER_PEPPER.trim() } : {}),
    ...(e.PV_TRUST_PROXY === "1" ? { trustProxy: true as const } : {}),
  };
}
