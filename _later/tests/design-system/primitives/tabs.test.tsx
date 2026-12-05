import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe, toHaveNoViolations } from "jest-axe";
import { Tabs } from "@/design-system/primitives";

expect.extend(toHaveNoViolations);

/** Testing a fragment rendered into <body>: the page-level landmark rule does not apply. */
const AXE_PAGE_FRAGMENT = { rules: { region: { enabled: false } } };

function renderTabs(onValueChange = jest.fn()) {
  render(
    <Tabs defaultValue="all" onValueChange={onValueChange}>
      <Tabs.List aria-label="Filter items">
        <Tabs.Tab value="all">All</Tabs.Tab>
        <Tabs.Tab value="cards">Cards</Tabs.Tab>
        <Tabs.Tab value="disabled" disabled>
          Disabled
        </Tabs.Tab>
        <Tabs.Tab value="docs & ids">Docs</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="all">All items</Tabs.Panel>
      <Tabs.Panel value="cards">Card items</Tabs.Panel>
      <Tabs.Panel value="disabled">Nothing</Tabs.Panel>
      <Tabs.Panel value="docs & ids">Documents</Tabs.Panel>
    </Tabs>,
  );
  return { onValueChange };
}

describe("Tabs", () => {
  it("wires tablist/tab/tabpanel roles and ids", () => {
    renderTabs();
    expect(screen.getByRole("tablist", { name: "Filter items" })).toBeInTheDocument();
    const all = screen.getByRole("tab", { name: "All" });
    expect(all).toHaveAttribute("aria-selected", "true");
    expect(all).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("tab", { name: "Cards" })).toHaveAttribute("tabindex", "-1");
    const panel = screen.getByRole("tabpanel", { name: "All" });
    expect(panel).toHaveTextContent("All items");
    expect(all).toHaveAttribute("aria-controls", panel.id);
    expect(screen.getByText("Card items")).not.toBeVisible();
  });

  it("moves focus with arrows/Home/End (skipping disabled) without activating — manual activation", async () => {
    const user = userEvent.setup();
    const { onValueChange } = renderTabs();
    await user.tab();
    expect(screen.getByRole("tab", { name: "All" })).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    const cards = screen.getByRole("tab", { name: "Cards" });
    expect(cards).toHaveFocus();
    expect(cards).toHaveAttribute("tabindex", "0");
    expect(cards).toHaveAttribute("aria-selected", "false");
    expect(onValueChange).not.toHaveBeenCalled();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Docs" })).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "All" })).toHaveFocus(); // wraps
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByRole("tab", { name: "Docs" })).toHaveFocus();
    await user.keyboard("{Home}");
    expect(screen.getByRole("tab", { name: "All" })).toHaveFocus();
    await user.keyboard("{End}");
    expect(screen.getByRole("tab", { name: "Docs" })).toHaveFocus();
  });

  it("activates with Enter/Space and by click", async () => {
    const user = userEvent.setup();
    const { onValueChange } = renderTabs();
    await user.tab();
    await user.keyboard("{ArrowRight}{Enter}");
    expect(screen.getByRole("tab", { name: "Cards" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("Card items")).toBeVisible();
    expect(screen.getByText("All items")).not.toBeVisible();
    await user.keyboard("{ArrowRight} ");
    expect(screen.getByRole("tab", { name: "Docs" })).toHaveAttribute("aria-selected", "true");
    await user.click(screen.getByRole("tab", { name: "All" }));
    expect(onValueChange.mock.calls.map((c) => c[0])).toEqual(["cards", "docs & ids", "all"]);
  });

  it("supports a controlled value", async () => {
    const user = userEvent.setup();
    const onValueChange = jest.fn();
    render(
      <Tabs defaultValue="a" value="a" onValueChange={onValueChange}>
        <Tabs.List aria-label="Controlled">
          <Tabs.Tab value="a">A</Tabs.Tab>
          <Tabs.Tab value="b">B</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="a">Panel A</Tabs.Panel>
        <Tabs.Panel value="b">Panel B</Tabs.Panel>
      </Tabs>,
    );
    await user.click(screen.getByRole("tab", { name: "B" }));
    expect(onValueChange).toHaveBeenCalledWith("b");
    expect(screen.getByRole("tab", { name: "A" })).toHaveAttribute("aria-selected", "true");
  });

  it("throws a clear error when a part is used outside Tabs", () => {
    const spy = jest.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Tabs.Tab value="x">X</Tabs.Tab>)).toThrow("<Tabs.Tab> must be used inside <Tabs>.");
    spy.mockRestore();
  });

  it("has no axe violations", async () => {
    renderTabs();
    expect(await axe(document.body, AXE_PAGE_FRAGMENT)).toHaveNoViolations();
  });
});
