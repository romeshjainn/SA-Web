/**
 * SEC-10 / CR-04: boundary lint rules must catch relative imports that cross areas, not only the
 * `@/` alias form. Runs the real ESLint config against in-memory sources.
 */
import { spawnSync } from "node:child_process";
import path from "node:path";

const ROOT = path.resolve(__dirname, "../..");

/**
 * ESLint's flat config is native ESM, which Jest's transform cannot load in-process, so the cases
 * are linted in one child Node process with the real ESLint API.
 */
const LINT_SCRIPT = `
import { ESLint } from "eslint";
const cases = JSON.parse(process.argv[1]);
const eslint = new ESLint({ cwd: process.cwd() });
const out = [];
for (const [file, code] of cases) {
  const [r] = await eslint.lintText(code, { filePath: file });
  out.push((r?.messages ?? []).map((m) => m.ruleId ?? "fatal:" + m.message));
}
process.stdout.write(JSON.stringify(out));
`;

function lintAll(cases: [string, string][]): string[][] {
  const res = spawnSync(
    process.execPath,
    ["--input-type=module", "-e", LINT_SCRIPT, JSON.stringify(cases.map(([f, c]) => [path.join(ROOT, f), c]))],
    { cwd: ROOT, encoding: "utf8", timeout: 120_000 },
  );
  if (res.status !== 0) throw new Error(`eslint child failed: ${res.stderr}`);
  return JSON.parse(res.stdout) as string[][];
}

const importOf = (spec: string, client = false) =>
  `${client ? '"use client";\n' : ""}import { x } from "${spec}";\nexport const y = x;\n`;

const DB_IMPORT = 'import { getDb } from "@/core/data/server";\n';
const PRIV_MEMBER = `${DB_IMPORT}export const f = async () => (await getDb()).privileged.query("select 1");\n`;
const PRIV_COMPUTED = `${DB_IMPORT}export const f = async () => (await getDb())["privileged"].query("select 1");\n`;
const PRIV_DESTRUCTURE = `${DB_IMPORT}export const f = async () => { const { privileged } = await getDb(); return privileged; };\n`;

const REPORTED: [string, string, string][] = [
  ["src/app/evil.tsx", importOf("../core/data/server", true), "boundaries/no-server-data-in-client"],
  ["src/core/data/evil.ts", importOf("./server/pg", true), "boundaries/no-server-data-in-client"],
  ["src/shared/ui/evil.ts", importOf("../../core/data/server/pg"), "boundaries/no-relative-cross-area"],
  ["src/core/evil.ts", importOf("../features/sample/module"), "boundaries/no-relative-cross-area"],
  ["src/core/a/evil.ts", importOf("../../features/sample/module"), "boundaries/no-relative-cross-area"],
  ["src/features/other/evil.ts", importOf("../sample/module"), "boundaries/no-relative-cross-area"],
  ["src/app/evil.tsx", importOf("@/features/sample/module"), "no-restricted-imports"],
  ["src/core/a/evil.ts", importOf("@/features/sample"), "no-restricted-imports"],
  ["src/app/evil.tsx", importOf("@/core/logging/testing"), "no-restricted-imports"],
  ["src/features/other/evil.ts", importOf("@/core/logging/logger"), "no-restricted-imports"],
  // SEC-02: `.privileged` (RLS bypass on PGlite) is reserved to the data layer and auth bootstrap.
  ["src/features/sample/evil4.ts", PRIV_MEMBER, "no-restricted-syntax"],
  ["src/app/api/evil/route.ts", PRIV_COMPUTED, "no-restricted-syntax"],
  ["src/core/config/evil.ts", PRIV_DESTRUCTURE, "no-restricted-syntax"],
  ["src/shared/evil.ts", PRIV_MEMBER, "no-restricted-syntax"],
];
const ALLOWED: [string, string][] = [
  ["src/app/page-ok.tsx", importOf("@/features/sample")],
  ["src/core/validation/ok.ts", importOf("./issues")],
  ["src/features/sample/ui/ok.ts", importOf("../module")],
  ["src/core/logging/ok.ts", importOf("./logger")],
  ["src/core/data/server/ok.ts", PRIV_MEMBER],
  ["src/core/auth/server/ok.ts", PRIV_MEMBER],
];

describe("boundary lint rules", () => {
  let results: string[][] = [];
  beforeAll(() => {
    results = lintAll([...REPORTED.map(([f, c]) => [f, c] as [string, string]), ...ALLOWED]);
  }, 120_000);

  it.each(REPORTED.map((c, i) => [...c, i] as const))("%s importing %j is reported by %s", (_f, _c, rule, i) => {
    expect(results[i]).toContain(rule);
  });

  it.each(ALLOWED.map((c, i) => [...c, REPORTED.length + i] as const))("%s importing %j is allowed", (_f, _c, i) => {
    const ids = results[i] ?? ["missing"];
    expect(ids.filter((id) => id.startsWith("boundaries/") || id === "no-restricted-imports" || id === "no-restricted-syntax" || id.startsWith("fatal") || id === "missing")).toEqual([]);
  });
});
