import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe, toHaveNoViolations } from "jest-axe";
import { ToastProvider } from "@/design-system/overlays";
import { ThemeProvider } from "@/design-system/theme";
import { AppShell, QuickActionList, createProviderSource } from "@/shared/ui/shell";
import { installDialogPolyfill } from "../design-system/overlays/dialog-polyfill";

const push = jest.fn();
let pathname = "/";
jest.mock("next/navigation", () => ({
  usePathname: () => pathname,
  useRouter: () => ({ push, replace: jest.fn(), back: jest.fn(), prefetch: jest.fn(), refresh: jest.fn() }),
}));

expect.extend(toHaveNoViolations);
beforeAll(installDialogPolyfill);
beforeEach(() => {
  push.mockReset();
  pathname = "/";
});

function renderShell(children = <h1>Your vault</h1>) {
  return render(
    <ThemeProvider>
      <ToastProvider>
        <AppShell>{children}</AppShell>
      </ToastProvider>
    </ThemeProvider>,
  );
}

/** jsdom applies no CSS, so both navs are in the tree; pick each by its data attribute. */
function sideNav(container: HTMLElement) {
  return within(container.querySelector<HTMLElement>("[data-pv-side-nav]")!);
}
function bottomNav(container: HTMLElement) {
  return within(container.querySelector<HTMLElement>("[data-pv-bottom-nav]")!);
}

describe("AppShell", () => {
  it("renders the main landmark, Home as the current page and registry routes", () => {
    const { container } = renderShell();
    expect(container.querySelector("main#main")).toBeInTheDocument();
    const side = sideNav(container);
    expect(side.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
    // The sample module route is not primaryNav, so it sits in the secondary "More" group.
    const more = side.getByRole("region", { name: "More" });
    expect(within(more).getByRole("link", { name: "Sample" })).not.toHaveAttribute("aria-current");
  });

  it("marks a module route as current on its page and sub-pages", () => {
    pathname = "/sample/1";
    const { container } = renderShell();
    const side = sideNav(container);
    expect(side.getByRole("link", { name: "Sample" })).toHaveAttribute("aria-current", "page");
    expect(side.getByRole("link", { name: "Home" })).not.toHaveAttribute("aria-current");
  });

  it("opens the command palette with Ctrl+K and closes it with Escape", async () => {
    const user = userEvent.setup();
    renderShell();
    await user.keyboard("{Control>}k{/Control}");
    const palette = await screen.findByRole("dialog", { name: "Command palette" });
    expect(palette).toHaveAttribute("open");
    expect(within(palette).getByRole("option", { name: /Sample/ })).toBeInTheDocument();
    expect(within(palette).getByRole("option", { name: /Say hello/ })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(palette).not.toHaveAttribute("open"));
  });

  it("navigates from the palette through the router", async () => {
    const user = userEvent.setup();
    const { container } = renderShell();
    await user.click(container.querySelector<HTMLButtonElement>("header button[aria-haspopup='dialog']")!);
    const palette = await screen.findByRole("dialog", { name: "Command palette" });
    await user.type(within(palette).getByRole("combobox"), "sample");
    await user.keyboard("{Enter}");
    expect(push).toHaveBeenCalledWith("/sample");
  });

  it("bottom bar: quick-action button opens a sheet of registry actions", async () => {
    const user = userEvent.setup();
    const { container } = renderShell();
    const bar = bottomNav(container);
    await user.click(bar.getByRole("button", { name: "Quick actions" }));
    const sheet = await screen.findByRole("dialog", { name: "Quick actions" });
    await user.click(within(sheet).getByRole("button", { name: /Say hello/ }));
    expect(push).toHaveBeenCalledWith("/sample");
  });

  it("bottom bar: More opens a sheet with the remaining destinations and the theme control", async () => {
    const user = userEvent.setup();
    const { container } = renderShell();
    const bar = bottomNav(container);
    const moreButton = bar.getByRole("button", { name: "More" });
    expect(moreButton).toHaveAttribute("aria-expanded", "false");
    await user.click(moreButton);
    const sheet = await screen.findByRole("dialog", { name: "More" });
    expect(within(sheet).getByRole("link", { name: "Sample" })).toHaveAttribute("href", "/sample");
    expect(within(sheet).getByRole("radiogroup", { name: "Theme" })).toBeInTheDocument();
    expect(moreButton).toHaveAttribute("aria-expanded", "true");
    // Following a link closes the sheet.
    await user.click(within(sheet).getByRole("link", { name: "Sample" }));
    await waitFor(() => expect(moreButton).toHaveAttribute("aria-expanded", "false"));
  });

  it("bottom bar has at most five destinations plus the quick action", () => {
    const { container } = renderShell();
    const items = container.querySelectorAll("[data-pv-bottom-nav] li");
    expect(items.length).toBeLessThanOrEqual(6);
  });

  it("has no axe violations", async () => {
    const { container } = renderShell();
    // jsdom applies no CSS, so the side nav and the bottom bar (both "Primary") coexist here; in a
    // browser exactly one is displayed per breakpoint (verified by e2e/shell.spec.ts with axe).
    expect(await axe(container, { rules: { "landmark-unique": { enabled: false } } })).toHaveNoViolations();
  });
});

describe("QuickActionList", () => {
  it("lists registry quick actions as links", () => {
    renderShell(
      <>
        <h2 id="qa">Quick actions</h2>
        <QuickActionList labelledBy="qa" />
      </>,
    );
    const list = screen.getByRole("list", { name: "Quick actions" });
    expect(within(list).getByRole("link", { name: /Say hello/ })).toHaveAttribute("href", "/sample");
  });
});

describe("createProviderSource", () => {
  it("groups provider results by module name and skips failing providers", async () => {
    const source = createProviderSource(
      [
        { moduleId: "a", search: () => [{ id: "1", moduleId: "a", recordType: "r", title: "Alpha", href: "/a/1", score: 0.5 }] },
        {
          moduleId: "b",
          search: () => {
            throw new Error("CANARY-SECRET-7f3a");
          },
        },
      ],
      (id) => (id === "a" ? "Module A" : "Other"),
    );
    const groups = await act(() => source("al", new AbortController().signal));
    expect(groups).toEqual([{ group: "Module A", items: [{ id: "result:a:1", label: "Alpha", hint: undefined, href: "/a/1" }] }]);
    expect(await source("  ", new AbortController().signal)).toEqual([]);
  });

  it("returns nothing once aborted", async () => {
    const controller = new AbortController();
    const source = createProviderSource(
      [{ moduleId: "a", search: async () => [{ id: "1", moduleId: "a", recordType: "r", title: "A", href: "/a", score: 1 }] }],
      () => "A",
    );
    const pending = source("a", controller.signal);
    controller.abort();
    expect(await pending).toEqual([]);
  });
});
