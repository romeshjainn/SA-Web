#!/usr/bin/env node
// Applies supabase/migrations to the configured database (PV_DB_DRIVER, see
// src/core/data/server/factory.ts). For `pg` it connects with DATABASE_MIGRATION_URL (the owner
// role), never DATABASE_URL (the least-privileged runtime role). This is the ONLY way migrations
// run against `pg`; the app auto-migrates PGlite (dev/test) only.
// `--reset` drops and recreates schema public first (never with NODE_ENV=production; PGlite, or
// pg with PV_ALLOW_DB_RESET=1).
//
// Loads the TypeScript data-layer modules directly via Node's native type stripping (Node >= 22.18).
// A resolve hook adds the `.ts` extension to extensionless relative imports, which TypeScript
// (moduleResolution: bundler) requires but Node does not infer, and maps the `@/` alias to src/.
// Only local specifiers are rewritten. `server-only` is resolved with the `react-server` condition (its no-op build):
// this script is server code by definition.
import { registerHooks } from "node:module";

// Our .ts sources are ES modules; declaring the format avoids Node's reparse warning.
const asTypeScriptModule = (result) =>
  result.url.startsWith("file:") && result.url.endsWith(".ts")
    ? { ...result, format: "module-typescript" }
    : result;

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "server-only") {
      return nextResolve(specifier, { ...context, conditions: [...context.conditions, "react-server"] });
    }
    if (specifier.startsWith("@/")) {
      // tsconfig path alias `@/` → src/ (same mapping as Next and Jest).
      specifier = new URL(`../src/${specifier.slice(2)}`, import.meta.url).href;
    }
    try {
      return asTypeScriptModule(nextResolve(specifier, context));
    } catch (err) {
      const isLocal =
        specifier.startsWith("./") || specifier.startsWith("../") || specifier.startsWith("file:");
      if (isLocal && err && err.code === "ERR_MODULE_NOT_FOUND" && !specifier.endsWith(".ts")) {
        return asTypeScriptModule(nextResolve(`${specifier}.ts`, context));
      }
      throw err;
    }
  },
});

const { createDbFromEnv } = await import("../src/core/data/server/factory.ts");
const { migrate, resetSchema } = await import("../src/core/data/server/migrate.ts");

const reset = process.argv.includes("--reset");
let db;
let exitCode = 0;
try {
  db = await createDbFromEnv(process.env, process.cwd(), "migration");
  if (reset) {
    await resetSchema(db, process.env);
    console.log(`db-migrate: schema reset (driver=${db.driver})`);
  }
  const result = await migrate(db);
  console.log(
    `db-migrate: driver=${db.driver} applied=${result.applied.length} [${result.applied.join(", ")}] already=${result.alreadyApplied.length}`,
  );
} catch (err) {
  // Print only the message: never dump connection strings or driver internals.
  console.error(`db-migrate: failed: ${err instanceof Error ? err.message : "unknown error"}`);
  exitCode = 1;
} finally {
  await db?.close();
}
// exitCode (not process.exit): exiting synchronously right after PGlite closes can abort on
// Windows with a libuv UV_HANDLE_CLOSING assertion. Every handle is closed above, so Node exits.
process.exitCode = exitCode;
