import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe, toHaveNoViolations } from "jest-axe";
import { useMemo, useState } from "react";
import type { ModuleRoute, QuickAction } from "@/core/module-registry/types";
import {
  CommandPalette,
  useCommandPaletteShortcut,
  type PaletteSource,
} from "@/design-system/overlays";
import { installDialogPolyfill } from "./dialog-polyfill";

expect.extend(toHaveNoViolations);
beforeAll(installDialogPolyfill);

const runNewCard = jest.fn();
const actions: QuickAction[] = [
  { id: "new-card", label: "Add payment card", keywords: ["credit", "debit"], run: runNewCard, shortcut: "mod+shift+c", order: 1 },
  { id: "new-login", label: "Add login", keywords: ["password"], href: "/credentials/new", order: 2 },
];
const routes: ModuleRoute[] = [
  { path: "/credentials", label: "Credentials", order: 1 },
  { path: "/cards", label: "Cards", order: 2 },
  { path: "/settings", label: "Settings", order: 3 },
];

function Shell({ sources, onNavigate = () => {} }: { sources?: PaletteSource[]; onNavigate?: (href: string) => void }) {
  const [open, setOpen] = useState(false);
  useCommandPaletteShortcut(() => setOpen((o) => !o));
  const stableSources = useMemo(() => sources, [sources]);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Search
      </button>
      <CommandPalette
        open={open}
        onOpenChange={setOpen}
        actions={actions}
        routes={routes}
        sources={stableSources}
        onNavigate={onNavigate}
      />
    </>
  );
}

const input = () => screen.getByRole("combobox", { name: "Search commands and pages" });
const optionLabels = () => screen.queryAllByRole("option").map((o) => o.textContent);

describe("CommandPalette", () => {
  beforeEach(() => runNewCard.mockClear());

  it("opens with Ctrl+K and Cmd+K, focusing the combobox; toggles closed", async () => {
    const user = userEvent.setup();
    render(<Shell />);
    await user.keyboard("{Control>}k{/Control}");
    expect(screen.getByRole("dialog", { name: "Command palette" })).toBeInTheDocument();
    expect(input()).toHaveFocus();
    await user.keyboard("{Control>}k{/Control}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await user.keyboard("{Meta>}k{/Meta}");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("shows grouped actions and routes, wired as combobox + listbox", async () => {
    const user = userEvent.setup();
    render(<Shell />);
    await user.click(screen.getByRole("button", { name: "Search" }));
    const listbox = screen.getByRole("listbox", { name: "Results" });
    expect(input()).toHaveAttribute("aria-controls", listbox.id);
    expect(within(listbox).getByRole("group", { name: "Quick actions" })).toBeInTheDocument();
    expect(within(listbox).getByRole("group", { name: "Navigate" })).toBeInTheDocument();
    expect(screen.getAllByRole("option")).toHaveLength(5);
    const first = screen.getAllByRole("option")[0]!;
    expect(first).toHaveAttribute("aria-selected", "true");
    expect(input()).toHaveAttribute("aria-activedescendant", first.id);
    expect(first).toHaveTextContent("Ctrl+Shift+C");
  });

  it("filters by subsequence and keywords, highlighting matched letters", async () => {
    const user = userEvent.setup();
    render(<Shell />);
    await user.click(screen.getByRole("button", { name: "Search" }));
    await user.type(input(), "crd");
    expect(optionLabels()).toEqual(expect.arrayContaining(["Credentials/credentials", "Cards/cards"]));
    expect(optionLabels()).not.toContain("Settings/settings");
    const cards = screen.getAllByRole("option").find((o) => o.textContent === "Cards/cards")!;
    expect(cards.querySelectorAll(".font-semibold")).not.toHaveLength(0);

    await user.clear(input());
    await user.type(input(), "debit");
    expect(optionLabels()).toEqual([expect.stringContaining("Add payment card")]);
    expect(screen.getByRole("status")).toHaveTextContent("1 result");
  });

  it("shows an empty state", async () => {
    const user = userEvent.setup();
    render(<Shell />);
    await user.click(screen.getByRole("button", { name: "Search" }));
    await user.type(input(), "zzzz");
    expect(screen.queryAllByRole("option")).toHaveLength(0);
    expect(screen.getByText(/No matches for “zzzz”/)).toBeInTheDocument();
    expect(input()).not.toHaveAttribute("aria-activedescendant");
  });

  it("moves with arrow keys (wrapping) and runs a handler action on Enter", async () => {
    const user = userEvent.setup();
    render(<Shell />);
    await user.click(screen.getByRole("button", { name: "Search" }));
    await user.keyboard("{ArrowUp}");
    expect(screen.getByRole("option", { name: /Settings/ })).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("option", { name: /Add payment card/ })).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{Enter}");
    expect(runNewCard).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("navigates for href items (keyboard and click) and closes", async () => {
    const user = userEvent.setup();
    const onNavigate = jest.fn();
    render(<Shell onNavigate={onNavigate} />);
    await user.click(screen.getByRole("button", { name: "Search" }));
    await user.type(input(), "settings");
    await user.keyboard("{Enter}");
    expect(onNavigate).toHaveBeenCalledWith("/settings");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Search" }));
    await user.click(screen.getByRole("option", { name: /Add login/ }));
    expect(onNavigate).toHaveBeenLastCalledWith("/credentials/new");
  });

  it("closes on Escape and returns focus to the opener", async () => {
    const user = userEvent.setup();
    render(<Shell />);
    const opener = screen.getByRole("button", { name: "Search" });
    await user.click(opener);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it("queries async sources (debounced, latest query wins) and appends their groups", async () => {
    const user = userEvent.setup();
    const source: PaletteSource = jest.fn(async (q: string) => [
      { group: "Vault records", items: [{ id: `rec-${q}`, label: `Synthetic record ${q}`, href: `/records/${q}` }] },
    ]);
    const failing: PaletteSource = jest.fn(async () => {
      throw new Error("source offline");
    });
    render(<Shell sources={[source, failing]} />);
    await user.click(screen.getByRole("button", { name: "Search" }));
    fireEvent.change(input(), { target: { value: "ac" } });
    fireEvent.change(input(), { target: { value: "acme" } });
    expect(screen.getByRole("status")).toHaveTextContent("Searching…");
    await waitFor(() => expect(screen.getByRole("group", { name: "Vault records" })).toBeInTheDocument());
    expect(screen.getByRole("option", { name: /Synthetic record acme/ })).toBeInTheDocument();
    expect(source).toHaveBeenCalledTimes(1);
    expect(source).toHaveBeenCalledWith("acme", expect.any(AbortSignal));
  });

  it("has no axe violations when open", async () => {
    const user = userEvent.setup();
    render(<Shell />);
    await user.click(screen.getByRole("button", { name: "Search" }));
    await act(async () => {});
    expect(await axe(document.body)).toHaveNoViolations();
  });
});

describe("CommandPalette icons", () => {
  it("renders QuickAction/route icons by name and nothing for unknown names", async () => {
    render(
      <CommandPalette
        open
        onOpenChange={() => {}}
        onNavigate={() => {}}
        actions={[{ id: "lock", label: "Lock vault", icon: "lock", run: () => {} }]}
        routes={[
          { path: "/cards", label: "Cards", icon: "Card" },
          { path: "/mystery", label: "Mystery", icon: "no-such-icon" },
        ]}
      />,
    );
    const option = (name: string | RegExp) => screen.getByRole("option", { name });
    const lockIcon = option("Lock vault").querySelector("svg[data-icon]");
    expect(lockIcon).toHaveAttribute("data-icon", "Lock");
    expect(lockIcon).toHaveAttribute("aria-hidden", "true");
    expect(option(/Cards/).querySelector("svg[data-icon]")).toHaveAttribute("data-icon", "Card");
    expect(option(/Mystery/).querySelector("svg")).toBeNull();
    expect(await axe(document.body)).toHaveNoViolations();
  });
});
