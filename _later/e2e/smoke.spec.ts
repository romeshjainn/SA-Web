import AxeBuilder from "@axe-core/playwright";
import { expect, test, type APIResponse } from "@playwright/test";
import { scanForCanaries } from "./fixtures/canary";
import { hasHorizontalOverflow, VIEWPORTS } from "./fixtures/viewports";

const BASE_HEADERS: Record<string, string | RegExp> = {
  "referrer-policy": "no-referrer",
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "cross-origin-opener-policy": "same-origin",
  "cross-origin-resource-policy": "same-origin",
  "permissions-policy": /camera=\(self\).*microphone=\(\).*geolocation=\(\)/,
};

function expectBaseHeaders(response: APIResponse) {
  const headers = response.headers();
  for (const [name, expected] of Object.entries(BASE_HEADERS)) {
    if (typeof expected === "string") expect(headers[name], name).toBe(expected);
    else expect(headers[name], name).toMatch(expected);
  }
}

function nonceOf(csp: string): string {
  const match = /'nonce-([A-Za-z0-9+/=]+)'/.exec(csp);
  expect(match, "CSP contains a nonce").not.toBeNull();
  return match?.[1] ?? "";
}

test.describe("smoke", () => {
  test("home loads without console errors and with no canary leakage", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));

    const response = await page.goto("/");
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1, name: "Your vault" })).toBeVisible();
    await page.waitForLoadState("networkidle");

    expect(errors).toEqual([]);
    expect(await scanForCanaries(page)).toEqual([]);
  });

  test("CSP is strict, nonce-based and applied to Next.js scripts", async ({ request }) => {
    const response = await request.get("/");
    expect(response.status()).toBe(200);
    const csp = response.headers()["content-security-policy"] ?? "";

    const scriptSrc = csp.split(";").map((d) => d.trim()).find((d) => d.startsWith("script-src "));
    expect(scriptSrc).toBeDefined();
    expect(scriptSrc).toContain("'strict-dynamic'");
    expect(scriptSrc).not.toContain("'unsafe-inline'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'none'");
    expect(csp).toContain("frame-ancestors 'none'");

    const nonce = nonceOf(csp);
    const html = await response.text();
    expect(html).toContain(`nonce="${nonce}"`);
    expect(html).not.toMatch(/fonts\.(googleapis|gstatic)\.com/);
  });

  test("nonce differs between requests", async ({ request }) => {
    const first = nonceOf((await request.get("/")).headers()["content-security-policy"] ?? "");
    const second = nonceOf((await request.get("/")).headers()["content-security-policy"] ?? "");
    expect(first).not.toBe(second);
    expect(Buffer.from(first, "base64")).toHaveLength(16);
  });

  test("all security headers are present on pages", async ({ request }) => {
    const response = await request.get("/");
    expectBaseHeaders(response);
    if (process.env.PV_E2E_DEV !== "1") {
      expect(response.headers()["strict-transport-security"]).toBe(
        "max-age=63072000; includeSubDomains",
      );
    }
    expect(response.headers()["x-powered-by"]).toBeUndefined();
  });

  test("/api/health is ok, uncached and hardened", async ({ request }) => {
    const response = await request.get("/api/health");
    expect(response.status()).toBe(200);
    expect(response.headers()["cache-control"]).toContain("no-store");
    expectBaseHeaders(response);
    const body = (await response.json()) as { status?: string; ok?: boolean };
    expect(body.status === "ok" || body.ok === true).toBe(true);
  });

  // SEC-05: matcher exclusions are anchored, so lookalike paths render with the full header set.
  for (const path of ["/_next/staticX", "/_next/image-evil", "/favicon.icoX", "/favicon.ico/evil"]) {
    test(`lookalike path ${path} gets the nonce CSP and all security headers`, async ({ request }) => {
      const response = await request.get(path);
      expect(response.status()).toBe(404);
      expectBaseHeaders(response);
      const csp = response.headers()["content-security-policy"] ?? "";
      expect(csp).toContain("frame-ancestors 'none'");
      const nonce = nonceOf(csp);
      const html = await response.text();
      // Every script tag Next.js renders carries the per-request nonce.
      const scripts = html.match(/<script\b[^>]*>/g) ?? [];
      for (const tag of scripts) expect(tag).toContain(`nonce="${nonce}"`);
    });
  }

  test("unknown API routes get the deny-all CSP, no-store and base headers", async ({ request }) => {
    const response = await request.get("/api/does-not-exist");
    expect(response.status()).toBe(404);
    expectBaseHeaders(response);
    expect(response.headers()["content-security-policy"]).toBe(
      "default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
    );
    expect(response.headers()["cache-control"]).toContain("no-store");
  });

  test("/api/health carries the deny-all API CSP", async ({ request }) => {
    const response = await request.get("/api/health");
    expect(response.headers()["content-security-policy"]).toBe(
      "default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
    );
    expect(response.headers()["permissions-policy"]).not.toContain("interest-cohort");
  });

  for (const viewport of VIEWPORTS) {
    test(`no horizontal overflow at ${viewport.width}px`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto("/");
      expect(await hasHorizontalOverflow(page)).toBe(false);
    });
  }

  for (const scheme of ["light", "dark"] as const) {
    test(`home has no axe violations (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto("/");
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations).toEqual([]);
    });
  }
});
