import { defineConfig, devices } from "@playwright/test";

/**
 * E2E runs against a production build by default so header assertions match production
 * (HSTS, no 'unsafe-eval'). Set PV_E2E_DEV=1 to use `next dev` for faster local iteration.
 * Chromium only (docs/TESTING_STRATEGY.md); synthetic data only (in-memory PGlite).
 */
const PORT = Number(process.env.PV_E2E_PORT ?? 3100);
const BASE_URL = `http://localhost:${PORT}`;
const useDevServer = process.env.PV_E2E_DEV === "1";

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: BASE_URL,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "mobile-chromium",
      use: { ...devices["Pixel 5"], viewport: { width: 360, height: 780 } },
    },
  ],
  webServer: {
    command: useDevServer
      ? `npx next dev -p ${PORT}`
      : `npm run build && npm run start -- -p ${PORT}`,
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 600_000,
    stdout: "pipe",
    stderr: "pipe",
    env: {
      PV_DB_DRIVER: "pglite-memory",
      // `next start` runs with NODE_ENV=production; E2E uses in-memory PGlite with synthetic data.
      PV_ALLOW_PGLITE_IN_PROD: "1",
      PV_ENABLE_DESIGN_PAGE: "1",
      NEXT_TELEMETRY_DISABLED: "1",
    },
  },
});
