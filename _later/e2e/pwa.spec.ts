import { expect, test, type Page } from "@playwright/test";

/**
 * PWA installability checks (A03). Runs against the production build (playwright.config.ts).
 * `beforeinstallprompt` cannot be triggered deterministically in headless Chromium, so
 * installability is verified programmatically: manifest, icons, service worker, offline fallback.
 */

interface ManifestIcon {
  src: string;
  sizes: string;
  type: string;
  purpose?: string;
}

/** Registers the worker directly (independent of where the shell mounts <PwaClient />). */
async function registerAndWaitForControl(page: Page) {
  await page.goto("/");
  await page.evaluate(async () => {
    await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
    await navigator.serviceWorker.ready;
  });
  // clients.claim() on activate makes the current page controlled; reload to be certain.
  await page.reload();
  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null))
    .toBe(true);
}

test.describe("pwa", () => {
  test("manifest is linked, served as JSON and installable-shaped", async ({ page, request }) => {
    await page.goto("/");
    const href = await page.locator('link[rel="manifest"]').getAttribute("href");
    expect(href).toBe("/manifest.webmanifest");

    const response = await request.get(href ?? "");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("application/manifest+json");
    const manifest = (await response.json()) as Record<string, unknown> & { icons: ManifestIcon[] };
    expect(manifest).toMatchObject({
      name: "Personal Vault",
      short_name: "Vault",
      start_url: "/?source=pwa",
      display: "standalone",
      scope: "/",
      id: "/",
    });

    const sizes = manifest.icons.filter((i) => i.type === "image/png").map((i) => i.sizes);
    expect(sizes).toEqual(expect.arrayContaining(["192x192", "512x512"]));
    expect(manifest.icons.some((i) => i.purpose === "maskable")).toBe(true);
  });

  test("every manifest icon and the app icons are fetchable", async ({ page, request }) => {
    const manifest = (await (await request.get("/manifest.webmanifest")).json()) as {
      icons: ManifestIcon[];
    };
    for (const icon of manifest.icons) {
      const res = await request.get(icon.src);
      expect(res.status(), icon.src).toBe(200);
      expect(res.headers()["content-type"], icon.src).toContain(icon.type);
    }

    await page.goto("/");
    for (const selector of ['link[rel="apple-touch-icon"]', 'link[rel="icon"][type="image/svg+xml"]']) {
      const iconHref = await page.locator(selector).first().getAttribute("href");
      expect(iconHref, selector).toBeTruthy();
      expect((await request.get(iconHref ?? "")).status(), selector).toBe(200);
    }
    const favicon = await request.get("/favicon.ico");
    expect(favicon.status()).toBe(200);
  });

  test("sw.js is served as JavaScript and revalidated", async ({ request }) => {
    const res = await request.get("/sw.js");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toMatch(/javascript/);
    expect(await res.text()).toContain("pv-shell-");
  });

  test("offline page renders", async ({ page }) => {
    const res = await page.goto("/offline");
    expect(res?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1, name: "You’re offline." })).toBeVisible();
    await expect(page.getByText("Your vault stays encrypted on this device.")).toBeVisible();
  });

  test("service worker registers, precaches only the allow-list and never caches /api", async ({
    page,
  }) => {
    await registerAndWaitForControl(page);

    const health = await page.evaluate(async () => (await fetch("/api/health")).status);
    expect(health).toBe(200);

    const cached = await page.evaluate(async () => {
      const out: Record<string, string[]> = {};
      for (const name of await caches.keys()) {
        const cache = await caches.open(name);
        out[name] = (await cache.keys()).map((r) => new URL(r.url).pathname);
      }
      return out;
    });
    const names = Object.keys(cached);
    expect(names).toHaveLength(1);
    expect(names[0]).toMatch(/^pv-shell-v\d+$/);
    const paths = Object.values(cached).flat();
    expect(paths).toContain("/offline");
    expect(paths.filter((p) => p.startsWith("/api"))).toEqual([]);
    expect(paths.every((p) => p === "/offline" || p.startsWith("/icons/"))).toBe(true);
  });

  test("navigations fall back to the offline page when the network is down", async ({
    page,
    context,
  }) => {
    await registerAndWaitForControl(page);

    await context.setOffline(true);
    try {
      await page.goto("/some/route/while-offline");
      await expect(page.getByRole("heading", { level: 1, name: "You’re offline." })).toBeVisible();
    } finally {
      await context.setOffline(false);
    }
  });
});
