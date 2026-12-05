/** SEC-11: scripts/check-forbidden.mjs rejects telemetry/analytics SDKs (run against fixture dirs). */
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const SCRIPT = path.resolve(__dirname, "../../scripts/check-forbidden.mjs");
const dirs: string[] = [];

function fixture(pkg: Record<string, unknown>, srcFiles: Record<string, string> = {}): string {
  const dir = mkdtempSync(path.join(tmpdir(), "pv-forbidden-"));
  dirs.push(dir);
  writeFileSync(path.join(dir, "package.json"), JSON.stringify({ name: "fixture", ...pkg }));
  for (const [name, text] of Object.entries(srcFiles)) {
    mkdirSync(path.dirname(path.join(dir, "src", name)), { recursive: true });
    writeFileSync(path.join(dir, "src", name), text);
  }
  return dir;
}

function check(dir: string) {
  return spawnSync(process.execPath, [SCRIPT, "--root", dir], { encoding: "utf8" });
}

afterAll(() => {
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
});

describe("check-forbidden --root", () => {
  it("passes a clean fixture", () => {
    const res = check(fixture({ dependencies: { next: "16.4.6", zod: "4.6.7" } }, { "a.ts": "export const a = 1;\n" }));
    expect(res.stderr).toBe("");
    expect(res.status).toBe(0);
  });

  it.each([
    "@vercel/analytics",
    "@vercel/speed-insights",
    "posthog-js",
    "posthog-node",
    "@opentelemetry/api",
    "@opentelemetry/sdk-node",
    "mixpanel-browser",
    "mixpanel",
    "@amplitude/analytics-browser",
    "@segment/analytics-next",
    "logrocket",
    "@datadog/browser-rum",
    "newrelic",
    "@bugsnag/js",
    "@sentry/nextjs",
    "@highlight-run/next",
    "plausible-tracker",
    "next-plausible",
    "@plausible-analytics/tracker",
    "applicationinsights",
    "@microsoft/applicationinsights-web",
    "@microsoft/applicationinsights-react-js",
  ])("rejects the telemetry package %s", (name) => {
    const res = check(fixture({ devDependencies: { [name]: "1.0.0" } }));
    expect(res.status).toBe(1);
    expect(res.stderr).toContain(`[telemetry] package.json devDependencies: ${name}`);
  });

  it("rejects telemetry imports in src/", () => {
    const res = check(fixture({}, { "lib/track.ts": 'import posthog from "posthog-js";\nexport default posthog;\n' }));
    expect(res.status).toBe(1);
    expect(res.stderr).toMatch(/\[telemetry\] src[\\/]lib[\\/]track\.ts/);
  });

  it.each([
    ["plausible.io", 'fetch("https://plausible.io/api/event", { method: "POST" });\n'],
    ["google-analytics.com", 'const u = "https://www.google-analytics.com/g/collect";\n'],
    ["googletagmanager.com", 'const s = "https://www.googletagmanager.com/gtag/js";\n'],
    ["segment.io", 'const u = "https://api.segment.io/v1/track";\n'],
    ["mixpanel.com", 'const u = "https://api-js.mixpanel.com/track";\n'],
    ["posthog.com", 'const u = "https://eu.i.posthog.com/capture";\n'],
    ["sentry.io", 'const dsn = "https://abc@o1.ingest.sentry.io/1";\n'],
    ["applicationinsights import", 'import { ApplicationInsights } from "@microsoft/applicationinsights-web";\n'],
    ["plausible import", 'import Plausible from "plausible-tracker";\n'],
  ])("rejects a hard-coded analytics reference in src/: %s", (_name, text) => {
    const res = check(fixture({}, { "lib/beacon.ts": text }));
    expect(res.status).toBe(1);
    expect(res.stderr).toMatch(/src[\\/]lib[\\/]beacon\.ts/);
  });

  it("does not flag unrelated hosts that merely contain an analytics name", () => {
    const res = check(fixture({}, { "a.ts": 'const u = "https://example.test/plausible-reasons";\nconst v = "notsentry.iox";\n' }));
    expect(res.stderr).toBe("");
    expect(res.status).toBe(0);
  });

  it("fails closed on a missing --root directory", () => {
    const res = spawnSync(process.execPath, [SCRIPT, "--root", path.join(tmpdir(), "pv-does-not-exist-7f3a")], { encoding: "utf8" });
    expect(res.status).toBe(2);
  });
});
