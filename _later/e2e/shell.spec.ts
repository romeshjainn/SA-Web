import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { hasHorizontalOverflow } from "./fixtures/viewports";

/**
 * App shell (Phase 02 Stream C): responsive navigation, command palette, sheets, theme
 * persistence without flash, reduced motion and axe. Runs against the production build.
 */

const WIDTHS = [320, 360, 390, 768, 1024, 1440, 1920] as const;
const THEMES = ["light", "dark"] as const;
type Theme = (typeof THEMES)[number];

const heightFor = (width: number) => (width < 768 ? 800 : 900);

async function open(page: Page, path: string, width: number, theme: Theme = "light") {
  await page.setViewportSize({ width, height: heightFor(width) });
  await page.emulateMedia({ colorScheme: theme });
  await page.goto(path);
  await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
}

const primaryNav = (page: Page) => page.getByRole("navigation", { name: "Primary" });

test.describe("shell · viewport matrix", () => {
  // Layout assertions are viewport-driven, so one project is enough.
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== "chromium", "viewport matrix runs in the chromium project");
  });

  for (const theme of THEMES) {
    for (const width of WIDTHS) {
      test(`${width}px ${theme}: no overflow, correct navigation for the breakpoint`, async ({ page }) => {
        await open(page, "/", width, theme);
        await expect(page.getByRole("heading", { level: 1, name: "Your vault" })).toBeVisible();
        expect(await hasHorizontalOverflow(page)).toBe(false);

        // Exactly one primary navigation is exposed at any width.
        await expect(primaryNav(page)).toHaveCount(1);
        await expect(primaryNav(page).getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");

        const bottom = page.locator("[data-pv-bottom-nav]");
        const side = page.locator("[data-pv-side-nav]");
        if (width < 768) {
          await expect(bottom).toBeVisible();
          await expect(side).toBeHidden();
          await expect(bottom.getByRole("button", { name: "Quick actions" })).toBeVisible();
          await expect(bottom.getByRole("button", { name: "More" })).toBeVisible();
          // Toasts sit above the bar.
          const offset = await page.evaluate(() =>
            getComputedStyle(document.documentElement).getPropertyValue("--pv-bottom-offset").trim(),
          );
          expect(offset).toBe("4rem");
        } else {
          await expect(bottom).toBeHidden();
          await expect(side).toBeVisible();
          const sideWidth = (await side.boundingBox())?.width ?? 0;
          expect(sideWidth).toBe(width >= 1024 ? 240 : 80);
          await expect(page.getByRole("button", { name: "Search", exact: true })).toBeVisible();
          // Labels stay visible in the collapsed rail too (no hover-only affordances).
          await expect(side.getByText("Sample", { exact: true })).toBeVisible();
        }
      });
    }
  }
});

test.describe("shell · mobile", () => {
  test.beforeEach(async ({ page }) => {
    await open(page, "/", 390);
  });

  test("bottom-bar controls are at least 44 × 44px", async ({ page }) => {
    const controls = page.locator("[data-pv-bottom-nav]").locator("a, button");
    const count = await controls.count();
    expect(count).toBeGreaterThanOrEqual(4);
    for (let i = 0; i < count; i++) {
      const box = await controls.nth(i).boundingBox();
      expect(box, `control ${i}`).not.toBeNull();
      expect(box!.width).toBeGreaterThanOrEqual(44);
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }
  });

  test("More opens a sheet with the remaining destinations; Esc closes it and returns focus", async ({ page }) => {
    const more = page.locator("[data-pv-bottom-nav]").getByRole("button", { name: "More" });
    await more.click();
    const sheet = page.getByRole("dialog", { name: "More" });
    await expect(sheet).toBeVisible();
    await expect(sheet.getByRole("link", { name: "Sample" })).toBeVisible();
    await expect(sheet.getByRole("radiogroup", { name: "Theme" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
    await expect(more).toBeFocused();
  });

  test("a destination in the More sheet navigates and closes the sheet", async ({ page }) => {
    await page.locator("[data-pv-bottom-nav]").getByRole("button", { name: "More" }).click();
    await page.getByRole("dialog", { name: "More" }).getByRole("link", { name: "Sample" }).click();
    await expect(page).toHaveURL(/\/sample$/);
    await expect(page.getByRole("heading", { level: 1, name: "Sample" })).toBeVisible();
    await expect(page.getByRole("dialog", { name: "More" })).toBeHidden();
  });

  test("the quick-action button opens a sheet of registry actions", async ({ page }) => {
    await page.locator("[data-pv-bottom-nav]").getByRole("button", { name: "Quick actions" }).click();
    const sheet = page.getByRole("dialog", { name: "Quick actions" });
    await expect(sheet).toBeVisible();
    await sheet.getByRole("button", { name: /Say hello/ }).click();
    await expect(page).toHaveURL(/\/sample$/);
  });

  test("Search in the bottom bar opens the palette", async ({ page }) => {
    await page.locator("[data-pv-bottom-nav]").getByRole("button", { name: "Search" }).click();
    await expect(page.getByRole("dialog", { name: "Command palette" })).toBeVisible();
    expect(await hasHorizontalOverflow(page)).toBe(false);
  });
});

test.describe("shell · desktop", () => {
  test.beforeEach(async ({ page }) => {
    await open(page, "/", 1440);
  });

  test("Ctrl+K opens the palette; Esc closes it and returns focus", async ({ page }) => {
    const home = primaryNav(page).getByRole("link", { name: "Home" });
    await home.focus();
    await page.keyboard.press("Control+k");
    const palette = page.getByRole("dialog", { name: "Command palette" });
    await expect(palette).toBeVisible();
    await expect(palette.getByRole("combobox")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(palette).toBeHidden();
    await expect(home).toBeFocused();
  });

  test("the palette navigates with the keyboard and finds module search results", async ({ page }) => {
    await page.getByRole("button", { name: "Search", exact: true }).click();
    const palette = page.getByRole("dialog", { name: "Command palette" });
    await palette.getByRole("combobox").fill("hello");
    await expect(palette.getByRole("group", { name: "Sample" })).toBeVisible();
    await palette.getByRole("combobox").fill("sample");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/sample$/);
    await expect(primaryNav(page).getByRole("link", { name: "Sample" })).toHaveAttribute("aria-current", "page");
  });

  test("keyboard: skip link is first and moves focus to main", async ({ page }) => {
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to content" });
    await expect(skip).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("main#main")).toBeFocused();
  });

  test("theme choice persists across reload and is applied before first paint", async ({ page }) => {
    await page.getByRole("radiogroup", { name: "Theme" }).getByRole("radio", { name: "Dark" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    // Server HTML carries no theme; the nonce'd bootstrap script in <head> must set it before
    // DOMContentLoaded (i.e. before first paint and before hydration).
    const html = await (await page.request.get("/")).text();
    expect(html).not.toMatch(/<html[^>]*data-theme=/);
    await page.reload({ waitUntil: "commit" });
    const atDomContentLoaded = await page.evaluate(
      () =>
        new Promise<string | undefined>((resolve) => {
          const read = () => resolve(document.documentElement.dataset.theme);
          if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", read, { once: true });
          else read();
        }),
    );
    expect(atDomContentLoaded).toBe("dark");
    await expect(page.getByRole("radiogroup", { name: "Theme" }).getByRole("radio", { name: "Dark" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });
});

test.describe("shell · motion and accessibility", () => {
  test("reduced motion: motion tokens are zero and sheets open without transition", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page, "/", 390);
    const dur = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue("--pv-dur-slow").trim(),
    );
    expect(parseFloat(dur)).toBe(0);
    await page.locator("[data-pv-bottom-nav]").getByRole("button", { name: "More" }).click();
    const sheet = page.getByRole("dialog", { name: "More" });
    await expect(sheet).toBeVisible();
    const duration = await sheet.evaluate((el) => getComputedStyle(el).transitionDuration);
    expect(duration.split(",").every((d) => parseFloat(d) === 0)).toBe(true);
  });

  for (const theme of THEMES) {
    for (const width of [390, 1440] as const) {
      test(`axe: home and sample are clean (${theme}, ${width}px)`, async ({ page }) => {
        await open(page, "/", width, theme);
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
        await page.goto("/sample");
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      });
    }
  }

  test("unknown routes render the calm 404 inside the app chrome-less layout", async ({ page }) => {
    const response = await page.goto("/no-such-page");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "There's nothing here" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Go to your vault" })).toHaveAttribute("href", "/");
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
});
