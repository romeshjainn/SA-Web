import path from "node:path";
import { test } from "@playwright/test";

/**
 * @screens — design-direction exploration screenshots (docs/design/BRIEF.md deliverable 2).
 * Skipped unless PV_SCREENSHOTS=1 (and the server has PV_ENABLE_DESIGN_PAGE=1):
 *   PV_SCREENSHOTS=1 PV_ENABLE_DESIGN_PAGE=1 npx playwright test e2e/design-screenshots.spec.ts --project=chromium
 * Output: docs/design/exploration/<page>-<direction>-<theme>-<width>.png, page = design | home.
 * /design at 1440 is full-page; everything else is viewport-only to keep files small.
 */

const OUT_DIR = path.join(process.cwd(), "docs", "design", "exploration");
const DIRECTIONS = ["a", "b", "c"] as const;
const THEMES = ["light", "dark"] as const;
const WIDTHS = [360, 390, 768, 1024, 1440] as const;
const PAGES = [
  { name: "design", path: "/design" },
  { name: "home", path: "/" },
] as const;

test.describe("@screens design exploration", () => {
  test.skip(process.env.PV_SCREENSHOTS !== "1", "set PV_SCREENSHOTS=1 to capture exploration screenshots");

  for (const direction of DIRECTIONS) {
    for (const theme of THEMES) {
      test(`${direction} · ${theme}`, async ({ page }) => {
        test.setTimeout(180_000);
        // Preferences are UI-only localStorage keys read by the bootstrap script before paint.
        await page.addInitScript(
          ([d, t]) => {
            localStorage.setItem("pv-direction", d);
            localStorage.setItem("pv-theme", t);
          },
          [direction, theme] as const,
        );
        await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
        for (const { name, path: route } of PAGES) {
          for (const width of WIDTHS) {
            await page.setViewportSize({ width, height: width < 768 ? 844 : 900 });
            await page.goto(route);
            await page.evaluate(() => document.fonts.ready);
            await page.screenshot({
              path: path.join(OUT_DIR, `${name}-${direction}-${theme}-${width}.png`),
              fullPage: name === "design" && width === 1440,
              animations: "disabled",
            });
          }
        }
      });
    }
  }
});
