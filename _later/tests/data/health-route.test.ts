import { GET, dynamic, runtime } from "@/app/api/health/route";
import { closeDb } from "@/core/data/server";

jest.setTimeout(60_000);

const TOUCHED = ["PV_DB_DRIVER", "DATABASE_URL", "DATABASE_MIGRATION_URL", "PV_DB_SSL", "PV_ALLOW_PRIVILEGED_RUNTIME"] as const;

describe("GET /api/health", () => {
  const saved = Object.fromEntries(TOUCHED.map((k) => [k, process.env[k]]));

  function restoreEnv(): void {
    for (const k of TOUCHED) {
      if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
  }

  beforeEach(async () => {
    await closeDb();
    restoreEnv();
    process.env.PV_DB_DRIVER = "pglite-memory";
  });

  afterAll(async () => {
    await closeDb();
    restoreEnv();
  });

  it("is a dynamic Node.js route", () => {
    expect(runtime).toBe("nodejs");
    expect(dynamic).toBe("force-dynamic");
  });

  it("reports ok with a (PGlite auto-)migrated database and is never cached", async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.json()).toEqual({ status: "ok", db: "ok" });
  });

  it.each([
    ["pg without DATABASE_URL", { PV_DB_DRIVER: "pg" }],
    ["pg with an invalid DATABASE_URL", { PV_DB_DRIVER: "pg", DATABASE_URL: "http://u:CANARY-SECRET-7f3a@h/x" }],
    ["an unknown driver", { PV_DB_DRIVER: "CANARY-SECRET-7f3a" }],
  ])("reports db error without leaking details (%s)", async (_label, env) => {
    delete process.env.DATABASE_URL;
    Object.assign(process.env, env);
    const res = await GET();
    expect(res.status).toBe(503);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const text = await res.text();
    expect(JSON.parse(text)).toEqual({ status: "degraded", db: "error" });
    expect(text).not.toMatch(/DATABASE_URL|PV_DB|Error|CANARY|postgres|http/);
  });
});
