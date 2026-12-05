import path from "node:path";
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/**
 * Architecture boundaries (docs/ARCHITECTURE.md, ADR-0002). Alias imports (`@/…`) are required
 * across areas; relative imports may only stay inside the importing file's own area (enforced by
 * `boundaries/no-relative-cross-area`), so the alias-based path rules below cannot be bypassed.
 */
const SRC_DIR = path.resolve(import.meta.dirname, "src");
const SERVER_DATA = ["@/core/data/server", "@/core/data/server/*"];

/** Test-only logging internals (sink/level overrides) are not importable from production code. */
const LOGGING_INTERNALS = {
  group: ["@/core/logging/testing", "@/core/logging/logger"],
  message: "Use '@/core/logging'. Sink and level overrides are test-only ('@/core/logging/testing').",
};
const FEATURE_DEEP = {
  group: ["@/features/*/*"],
  message: "Import a feature only via its public index '@/features/<id>'.",
};

/**
 * Area of a file below src/: `core/<module>`, `features/<id>`, `app`, `design-system`, `shared`,
 * or `root` for files directly in src/. Returns null outside src/.
 */
function areaOf(absPath) {
  const rel = path.relative(SRC_DIR, absPath);
  if (rel.startsWith("..") || path.isAbsolute(rel)) return null;
  const parts = rel.split(path.sep);
  if (parts.length === 1) return "root";
  if ((parts[0] === "core" || parts[0] === "features") && parts.length > 2) return `${parts[0]}/${parts[1]}`;
  return parts[0];
}

/** Resolves a relative specifier to an `@/…` alias form (null when it leaves src/). */
function toAlias(filename, source) {
  const abs = path.resolve(path.dirname(filename), source);
  const rel = path.relative(SRC_DIR, abs);
  if (rel.startsWith("..") || path.isAbsolute(rel)) return null;
  return `@/${rel.split(path.sep).join("/")}`;
}

/** Calls `check(node, specifier)` for every static import/export/dynamic import source. */
function forEachImport(check) {
  return {
    ImportDeclaration(node) {
      check(node, node.source.value);
    },
    ImportExpression(node) {
      if (node.source.type === "Literal") check(node, node.source.value);
    },
    ExportAllDeclaration(node) {
      check(node, node.source.value);
    },
    ExportNamedDeclaration(node) {
      if (node.source) check(node, node.source.value);
    },
  };
}

const boundariesPlugin = {
  rules: {
    /** A "use client" module must never import the server-only data layer (alias or relative). */
    "no-server-data-in-client": {
      meta: {
        type: "problem",
        docs: { description: "Disallow core/data/server imports in 'use client' modules" },
        schema: [],
      },
      create(context) {
        let isClient = false;
        const visitors = forEachImport((node, source) => {
          if (!isClient || typeof source !== "string") return;
          const spec = source.startsWith(".") ? toAlias(context.filename, source) : source;
          if (spec && /^@\/core\/data\/server(\/|$)/.test(spec)) {
            context.report({ node, message: "Client components must not import @/core/data/server." });
          }
        });
        return {
          Program(node) {
            isClient = node.body.some(
              (s) => s.type === "ExpressionStatement" && s.directive === "use client",
            );
          },
          ...visitors,
        };
      },
    },
    /** Relative imports must resolve inside the importing file's own area; otherwise use `@/…`. */
    "no-relative-cross-area": {
      meta: {
        type: "problem",
        docs: { description: "Disallow relative imports that leave the importing file's area" },
        schema: [],
      },
      create(context) {
        const fromArea = areaOf(context.filename);
        if (fromArea === null) return {};
        return forEachImport((node, source) => {
          if (typeof source !== "string" || !source.startsWith(".")) return;
          const target = path.resolve(path.dirname(context.filename), source);
          const toArea = areaOf(target);
          if (toArea !== fromArea) {
            context.report({
              node,
              message: `Relative import "${source}" leaves "${fromArea}"; import it via '@/…' so boundary rules apply.`,
            });
          }
        });
      },
    },
  },
};

/** `no-restricted-imports` is replaced (not merged) per matching config, so each area lists all. */
const restrict = (...patterns) => ["error", { patterns: [LOGGING_INTERNALS, ...patterns] }];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/**/*.{ts,tsx}"],
    plugins: { boundaries: boundariesPlugin },
    rules: {
      "boundaries/no-server-data-in-client": "error",
      "boundaries/no-relative-cross-area": "error",
      "no-restricted-imports": restrict(),
    },
  },
  {
    // Features talk to each other only through the public index (`@/features/<id>`).
    files: ["src/features/**/*.{ts,tsx}"],
    rules: { "no-restricted-imports": restrict(FEATURE_DEEP) },
  },
  {
    // Routes compose features through their public index only.
    files: ["src/app/**/*.{ts,tsx}"],
    rules: { "no-restricted-imports": restrict(FEATURE_DEEP) },
  },
  {
    // Core is feature-agnostic: features plug in via the module registry, never the reverse.
    files: ["src/core/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": restrict({
        group: ["@/features", "@/features/*"],
        message: "core must not depend on features.",
      }),
    },
  },
  {
    // The logging module itself wires its internals together.
    files: ["src/core/logging/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: [{ group: ["@/features", "@/features/*"], message: "core must not depend on features." }] },
      ],
    },
  },
  {
    // UI layers never touch the server-only data layer.
    files: ["src/design-system/**/*.{ts,tsx}", "src/shared/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": restrict({
        group: SERVER_DATA,
        message: "UI code must not import @/core/data/server.",
      }),
    },
  },
  {
    // SEC-02: `Db.privileged` runs as the connection role and bypasses RLS on PGlite (dev/tests),
    // so cross-user bugs would pass locally. Only the data layer and the reviewed auth bootstrap
    // may touch it; every other use needs a security review and an explicit entry here.
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/core/data/server/**", "src/core/auth/server/**"],
    rules: {
      "no-restricted-syntax": [
        "error",
        ...[
          "MemberExpression[property.name='privileged']",
          "MemberExpression[computed=true][property.value='privileged']",
          "ObjectPattern > Property[key.name='privileged']",
          "ObjectPattern > Property[key.value='privileged']",
        ].map((selector) => ({
          selector,
          message:
            "Db.privileged bypasses RLS: only src/core/data/server/** and src/core/auth/server/** may use it. Use withUser/withAnonymous.",
        })),
      ],
    },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    ".data/**",
    "playwright-report/**",
    "test-results/**",
    "coverage/**",
  ]),
]);

export default eslintConfig;
