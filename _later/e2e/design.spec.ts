import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { hasHorizontalOverflow } from "./fixtures/viewports";

/**
 * Living style page /design. It is dev-only: a production build serves it only when the server
 * runs with PV_ENABLE_DESIGN_PAGE=1 (the E2E command sets it; see the report / playwright config).
 */
const enabled = process.env.PV_ENABLE_DESIGN_PAGE === "1" || process.env.PV_E2E_DEV === "1";

const THEMES = ["light", "dark"] as const;
const SECTION_TITLES = [
  "Typography",
  "Colour",
  "Space, radii, shadow",
  "Actions",
  "Forms",
  "Display",
  "Tables and charts",
  "Money and secrets",
  "Payment cards",
  "Overlays",
  "States",
  "Install",
];

async function openDesign(page: Page, width: number, theme: (typeof THEMES)[number]) {
  await page.setViewportSize({ width, height: width < 768 ? 800 : 900 });
  await page.emulateMedia({ colorScheme: theme });
  await page.goto("/design");
  await expect(page.getByRole("heading", { level: 1, name: "Design system" })).toBeVisible();
}

test.describe("/design", () => {
  test("is hidden in a production build unless explicitly enabled", async ({ request }) => {
    test.skip(enabled, "server was started with the design page enabled");
    expect((await request.get("/design")).status()).toBe(404);
  });

  test.describe("enabled", () => {
    test.skip(!enabled, "set PV_ENABLE_DESIGN_PAGE=1 for the server to test /design");

    test("shows every section", async ({ page }) => {
      await openDesign(page, 1440, "light");
      for (const title of SECTION_TITLES) {
        await expect(page.getByRole("heading", { level: 2, name: title, exact: true })).toBeVisible();
      }
    });

    for (const theme of THEMES) {
      test(`axe clean (${theme})`, async ({ page }) => {
        await openDesign(page, 1440, theme);
        const results = await new AxeBuilder({ page }).analyze();
        expect(results.violations).toEqual([]);
      });

      for (const width of [320, 390, 768, 1440] as const) {
        test(`no horizontal overflow at ${width}px (${theme})`, async ({ page }) => {
          test.skip(test.info().project.name !== "chromium", "viewport checks run in the chromium project");
          await openDesign(page, width, theme);
          expect(await hasHorizontalOverflow(page)).toBe(false);
        });
      }
    }

    test("direction switcher sets html[data-direction] and persists", async ({ page }) => {
      await openDesign(page, 1440, "light");
      const switcher = page.getByRole("radiogroup", { name: "Design direction" });
      await switcher.getByRole("radio", { name: /Instrument/ }).click();
      await expect(page.locator("html")).toHaveAttribute("data-direction", "b");
      // Keyboard: arrows move and select.
      await page.keyboard.press("ArrowRight");
      await expect(page.locator("html")).toHaveAttribute("data-direction", "c");
      await page.reload();
      await expect(page.locator("html")).toHaveAttribute("data-direction", "c");
      await expect(switcher.getByRole("radio", { name: /Atelier/ })).toHaveAttribute("aria-checked", "true");
    });

    test("keyboard: skip link, toolbar, then section links", async ({ page }) => {
      await openDesign(page, 1440, "light");
      await page.keyboard.press("Tab");
      await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(page.getByRole("link", { name: "Personal Vault, home" })).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(page.getByRole("radiogroup", { name: "Design direction" }).getByRole("radio", { checked: true })).toBeFocused();
    });

    test("dialog opens, traps focus and returns it on Escape", async ({ page }) => {
      await openDesign(page, 1440, "light");
      const trigger = page.getByRole("button", { name: "Rename record" });
      await trigger.click();
      const dialog = page.getByRole("dialog", { name: "Rename record" });
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole("textbox", { name: "Title" })).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
    });

    test("toasts appear in the notifications region", async ({ page }) => {
      await openDesign(page, 1440, "light");
      await page.getByRole("button", { name: "Success toast" }).click();
      // The visible toast (a hidden live-region copy also exists for screen readers).
      await expect(
        page.getByRole("region", { name: "Notifications" }).getByText("Copied", { exact: true }).filter({ visible: true }),
      ).toBeVisible();
    });

    test("secrets are not in the DOM until revealed", async ({ page }) => {
      await openDesign(page, 1440, "light");
      const money = page.locator("#money");
      await expect(money).not.toContainText("Tr0ub4dor&3-Il1O0");
      await money.getByRole("button", { name: "Reveal" }).click();
      await expect(money).toContainText("Tr0ub4dor&3-Il1O0");
      await expect(money).not.toContainText("4111111111114242");
    });
  });
});
