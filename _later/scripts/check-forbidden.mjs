#!/usr/bin/env node
/**
 * Forbidden-dependency / forbidden-reference check (ADR-0001, AGENTS.md).
 * Exits 1 and prints each matched rule when the repo pulls in a forbidden tool:
 * Vite/Vitest, separate backend servers, monorepo tooling, native-mobile wrappers, telemetry,
 * or runtime Google Fonts.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";

/** `--root <dir>` checks another directory (used by tests with fixture dirs); default: cwd. */
function parseRoot(argv) {
  const i = argv.indexOf("--root");
  if (i === -1) return process.cwd();
  const dir = argv[i + 1];
  if (!dir || !existsSync(dir) || !statSync(dir).isDirectory()) {
    process.stderr.write("check-forbidden: --root requires an existing directory\n");
    process.exit(2);
  }
  return resolve(dir);
}

const ROOT = parseRoot(process.argv.slice(2));

/** Telemetry / analytics / error-reporting SDKs: no data may leave the device or server (AGENTS.md). */
const TELEMETRY_PACKAGE_RE =
  /^(@vercel\/analytics|@vercel\/speed-insights|posthog-js|posthog-node|@opentelemetry\/.+|mixpanel.*|@mixpanel\/.+|@amplitude\/.+|amplitude-js|@segment\/.+|analytics-node|logrocket.*|@datadog\/.+|dd-trace|newrelic|@newrelic\/.+|@bugsnag\/.+|@sentry\/.+|raven-js|@highlight-run\/.+|highlight\.run|.*plausible.*|@plausible-analytics\/.+|applicationinsights.*|@microsoft\/applicationinsights-.+)$/;

/** Rules on npm package names (exact names or scopes). */
const PACKAGE_RULES = [
  { rule: "vite", test: (n) => n === "vite" || n.startsWith("@vitejs/") || n.startsWith("vite-plugin-") },
  { rule: "vitest", test: (n) => n === "vitest" || n.startsWith("@vitest/") },
  { rule: "express", test: (n) => n === "express" },
  { rule: "fastify", test: (n) => n === "fastify" || n.startsWith("@fastify/") },
  { rule: "koa", test: (n) => n === "koa" || n.startsWith("@koa/") },
  { rule: "@nestjs", test: (n) => n.startsWith("@nestjs/") },
  { rule: "turborepo", test: (n) => n === "turbo" || n === "turborepo" || n.startsWith("@turbo/") },
  { rule: "nx", test: (n) => n === "nx" || n.startsWith("@nx/") || n.startsWith("@nrwl/") },
  { rule: "capacitor", test: (n) => n.startsWith("@capacitor/") || n === "capacitor" },
  { rule: "cordova", test: (n) => n === "cordova" || n.startsWith("cordova-") },
  { rule: "react-native", test: (n) => n === "react-native" || n.startsWith("react-native-") || n.startsWith("@react-native/") },
  { rule: "telemetry", test: (n) => TELEMETRY_PACKAGE_RE.test(n) },
  { rule: "google-analytics", test: (n) => /^(react-ga|react-ga4|ga-4-react|gtag|vue-gtag|@types\/gtag\.js|universal-analytics)$/.test(n) || n === "@next/third-parties" },
];

/** Rules on file text (config files and src/). */
const TEXT_RULES = [
  { rule: "vite/vitest", re: /\bvite(st)?\b/i },
  { rule: "express", re: /\bfrom\s+["']express["']|require\(["']express["']\)/ },
  { rule: "fastify", re: /\bfastify\b/i },
  { rule: "koa", re: /\bfrom\s+["']koa["']|require\(["']koa["']\)/ },
  { rule: "@nestjs", re: /@nestjs\// },
  { rule: "turborepo", re: /\bturborepo\b|\bturbo\.json\b/i },
  { rule: "capacitor", re: /@capacitor\/|capacitor\.config/i },
  { rule: "cordova", re: /\bcordova\b/i },
  { rule: "react-native", re: /\breact-native\b/ },
  { rule: "sentry", re: /@sentry\/|\bsentry\.io\b/i },
  {
    rule: "telemetry",
    re: /["'](?:@vercel\/analytics|@vercel\/speed-insights|posthog-js|posthog-node|@opentelemetry\/|mixpanel|@mixpanel\/|@amplitude\/|amplitude-js|@segment\/|logrocket|@datadog\/|dd-trace|newrelic|@newrelic\/|@bugsnag\/|@highlight-run\/|highlight\.run|plausible-tracker|next-plausible|@plausible-analytics\/|applicationinsights|@microsoft\/applicationinsights-)/,
  },
  {
    // Hard-coded analytics/telemetry endpoints, with or without a subdomain (api.segment.io).
    rule: "analytics-host",
    re: /(?<![A-Za-z0-9-])(?:plausible\.io|google-analytics\.com|googletagmanager\.com|segment\.io|segment\.com|mixpanel\.com|posthog\.com|sentry\.io|applicationinsights\.azure\.com)(?![A-Za-z0-9-])/i,
  },
  { rule: "google-analytics", re: /googletagmanager\.com|google-analytics\.com|\bgtag\(/ },
];

const FONT_RULE = { rule: "google-fonts", re: /fonts\.(googleapis|gstatic)\.com|next\/font\/google/ };

const findings = [];
const report = (rule, where) => findings.push({ rule, where });

function readJson(path) {
  return JSON.parse(readFileSync(join(ROOT, path), "utf8"));
}

function checkPackageNames(names, where) {
  for (const name of names) {
    for (const { rule, test } of PACKAGE_RULES) {
      if (test(name)) report(rule, `${where}: ${name}`);
    }
  }
}

// 1. package.json: dependencies of every kind, workspaces, scripts.
if (existsSync(join(ROOT, "package.json"))) {
  const pkg = readJson("package.json");
  for (const field of ["dependencies", "devDependencies", "optionalDependencies", "peerDependencies"]) {
    checkPackageNames(Object.keys(pkg[field] ?? {}), `package.json ${field}`);
  }
  if (pkg.workspaces) report("nx/monorepo workspaces", "package.json workspaces");
  for (const [name, script] of Object.entries(pkg.scripts ?? {})) {
    for (const { rule, re } of TEXT_RULES) {
      if (re.test(script)) report(rule, `package.json scripts.${name}`);
    }
  }
}

// 2. package-lock.json: every resolved package (including transitive).
if (existsSync(join(ROOT, "package-lock.json"))) {
  const lock = readJson("package-lock.json");
  const names = Object.keys(lock.packages ?? {})
    .filter((key) => key.includes("node_modules/"))
    .map((key) => key.slice(key.lastIndexOf("node_modules/") + "node_modules/".length));
  checkPackageNames(new Set(names), "package-lock.json");
}

// 3. Monorepo / mobile config files must not exist.
for (const file of ["turbo.json", "nx.json", "pnpm-workspace.yaml", "lerna.json", "capacitor.config.ts", "capacitor.config.json", "config.xml", "android", "ios"]) {
  if (existsSync(join(ROOT, file))) report("forbidden-config-file", file);
}

// 4. Root config files and CI workflows: text rules.
const configFiles = readdirSync(ROOT).filter((f) =>
  /^(next|jest|playwright|eslint|postcss|tailwind|prettier|vite|vitest)\.config\.[cm]?[jt]s$|^tsconfig.*\.json$|^\.prettierrc/.test(f),
);
const workflowsDir = join(ROOT, ".github", "workflows");
if (existsSync(workflowsDir)) {
  for (const f of readdirSync(workflowsDir)) configFiles.push(join(".github", "workflows", f));
}
for (const file of configFiles) {
  const text = readFileSync(join(ROOT, file), "utf8");
  for (const { rule, re } of TEXT_RULES) {
    if (re.test(text)) report(rule, file);
  }
}

// 5. src/: no runtime Google Fonts or analytics references.
function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (/\.(m?[jt]sx?|css|json|html|md)$/.test(entry)) out.push(full);
  }
  return out;
}
const srcDir = join(ROOT, "src");
if (existsSync(srcDir)) {
  for (const file of walk(srcDir)) {
    const text = readFileSync(file, "utf8");
    const where = relative(ROOT, file);
    if (FONT_RULE.re.test(text)) report(FONT_RULE.rule, where);
    for (const { rule, re } of TEXT_RULES.filter((r) => ["google-analytics", "sentry", "telemetry", "analytics-host"].includes(r.rule))) {
      if (re.test(text)) report(rule, where);
    }
  }
}

if (findings.length > 0) {
  process.stderr.write("Forbidden dependencies/references found:\n");
  for (const { rule, where } of findings) process.stderr.write(`  [${rule}] ${where}\n`);
  process.exit(1);
}
process.stdout.write("check-forbidden: OK (no forbidden dependencies or references)\n");
