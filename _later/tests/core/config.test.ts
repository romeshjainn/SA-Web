import { ConfigError, DEFAULT_PGLITE_DIR, parseServerConfig } from "@/core/config";

const SECRET_URL = "postgres://vault:CANARY-SECRET-7f3a@db.internal:5432/vault";

function expectConfigError(env: Record<string, string | undefined>, varName: string): ConfigError {
  try {
    parseServerConfig(env);
  } catch (e) {
    expect(e).toBeInstanceOf(ConfigError);
    const err = e as ConfigError;
    expect(err.message).toContain(varName);
    expect(err.message).not.toContain("CANARY");
    return err;
  }
  throw new Error("expected ConfigError");
}

describe("parseServerConfig", () => {
  it("defaults to pglite in development", () => {
    expect(parseServerConfig({})).toEqual({
      nodeEnv: "development",
      db: { driver: "pglite", dataDir: DEFAULT_PGLITE_DIR },
      logLevel: "info",
    });
  });

  it("supports pglite-memory and custom dir", () => {
    expect(parseServerConfig({ NODE_ENV: "test", PV_DB_DRIVER: "pglite-memory" }).db).toEqual({ driver: "pglite-memory" });
    expect(parseServerConfig({ PV_DB_DRIVER: "pglite", PV_PGLITE_DIR: "/tmp/pv" }).db).toEqual({ driver: "pglite", dataDir: "/tmp/pv" });
  });

  it("treats empty strings as unset", () => {
    expect(parseServerConfig({ PV_DB_DRIVER: "", PV_LOG_LEVEL: "", PV_APP_ORIGIN: "" }).db.driver).toBe("pglite");
  });

  it("requires DATABASE_URL for pg and validates it without printing it", () => {
    expectConfigError({ PV_DB_DRIVER: "pg" }, "DATABASE_URL");
    expectConfigError({ PV_DB_DRIVER: "pg", DATABASE_URL: "mysql://CANARY-SECRET-7f3a@x/y" }, "DATABASE_URL");
    expect(parseServerConfig({ PV_DB_DRIVER: "pg", DATABASE_URL: SECRET_URL }).db).toEqual({ driver: "pg", databaseUrl: SECRET_URL });
  });

  it("requires pg in production unless explicitly allowed", () => {
    expectConfigError({ NODE_ENV: "production" }, "PV_DB_DRIVER");
    expectConfigError({ NODE_ENV: "production", PV_DB_DRIVER: "pglite" }, "PV_DB_DRIVER");
    expect(parseServerConfig({ NODE_ENV: "production", PV_DB_DRIVER: "pglite", PV_ALLOW_PGLITE_IN_PROD: "1" }).db.driver).toBe("pglite");
    expect(parseServerConfig({ NODE_ENV: "production", PV_DB_DRIVER: "pg", DATABASE_URL: SECRET_URL }).nodeEnv).toBe("production");
  });

  it("rejects invalid enum values naming only the variable", () => {
    const err = expectConfigError({ PV_DB_DRIVER: "CANARY-SECRET-7f3a" }, "PV_DB_DRIVER");
    expect(err.problems).toEqual(["PV_DB_DRIVER: must be one of pglite, pglite-memory, pg"]);
    expectConfigError({ PV_LOG_LEVEL: "CANARY-SECRET-7f3a" }, "PV_LOG_LEVEL");
  });

  it("validates and normalises PV_APP_ORIGIN", () => {
    expect(parseServerConfig({ PV_APP_ORIGIN: "https://vault.example.test/some/path" }).appOrigin).toBe("https://vault.example.test");
    expectConfigError({ PV_APP_ORIGIN: "javascript:CANARY-SECRET-7f3a" }, "PV_APP_ORIGIN");
    expectConfigError({ PV_APP_ORIGIN: "not a url CANARY-SECRET-7f3a" }, "PV_APP_ORIGIN");
  });

  it("reads PV_LOG_LEVEL", () => {
    expect(parseServerConfig({ PV_LOG_LEVEL: "debug" }).logLevel).toBe("debug");
  });

  it("reports several problems at once", () => {
    const err = expectConfigError({ PV_DB_DRIVER: "pg", PV_APP_ORIGIN: "ftp://x" }, "DATABASE_URL");
    expect(err.problems).toHaveLength(2);
  });
});
