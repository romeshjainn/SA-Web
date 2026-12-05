import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe, toHaveNoViolations } from "jest-axe";
import { useState } from "react";
import { Dialog, DropdownMenu } from "@/design-system/overlays";
import { installDialogPolyfill } from "./dialog-polyfill";

expect.extend(toHaveNoViolations);

// Floating layers portal to <body>, outside page landmarks. axe's "region" rule is a best-practice
// (non-WCAG) rule that flags any such portal; every WCAG rule stays enabled.
const axeFloating = (el: Element) => axe(el, { rules: { region: { enabled: false } } });
beforeAll(installDialogPolyfill);

function Menu({ onSelect = () => {} }: { onSelect?: (v: string) => void }) {
  return (
    <>
      <DropdownMenu>
        <DropdownMenu.Trigger>Card actions</DropdownMenu.Trigger>
        <DropdownMenu.Content align="end">
          <DropdownMenu.Item onSelect={() => onSelect("edit")}>Edit</DropdownMenu.Item>
          <DropdownMenu.Item onSelect={() => onSelect("duplicate")}>Duplicate</DropdownMenu.Item>
          <DropdownMenu.Item disabled onSelect={() => onSelect("archive")}>
            Archive
          </DropdownMenu.Item>
          <DropdownMenu.Item onSelect={() => onSelect("download")}>Download</DropdownMenu.Item>
          <DropdownMenu.Separator />
          <DropdownMenu.Item tone="danger" onSelect={() => onSelect("delete")}>
            Delete
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu>
      <button type="button">After</button>
    </>
  );
}

describe("DropdownMenu", () => {
  it("wires menu-button aria and opens on click with focus on the first item", async () => {
    const user = userEvent.setup();
    render(<Menu />);
    const trigger = screen.getByRole("button", { name: "Card actions" });
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    await user.click(trigger);
    const menu = screen.getByRole("menu", { name: "Card actions" });
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(trigger).toHaveAttribute("aria-controls", menu.id);
    expect(screen.getByRole("menuitem", { name: "Edit" })).toHaveFocus();
  });

  it("navigates with arrows (wrapping, skipping disabled), Home and End", async () => {
    const user = userEvent.setup();
    render(<Menu />);
    screen.getByRole("button", { name: "Card actions" }).focus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitem", { name: "Edit" })).toHaveFocus();
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(screen.getByRole("menuitem", { name: "Download" })).toHaveFocus();
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(screen.getByRole("menuitem", { name: "Edit" })).toHaveFocus();
    await user.keyboard("{ArrowUp}");
    expect(screen.getByRole("menuitem", { name: "Delete" })).toHaveFocus();
    await user.keyboard("{Home}");
    expect(screen.getByRole("menuitem", { name: "Edit" })).toHaveFocus();
    await user.keyboard("{End}");
    expect(screen.getByRole("menuitem", { name: "Delete" })).toHaveFocus();
  });

  it("ArrowUp on the trigger opens on the last item", async () => {
    const user = userEvent.setup();
    render(<Menu />);
    screen.getByRole("button", { name: "Card actions" }).focus();
    await user.keyboard("{ArrowUp}");
    expect(screen.getByRole("menuitem", { name: "Delete" })).toHaveFocus();
  });

  it("supports typeahead", async () => {
    const user = userEvent.setup();
    render(<Menu />);
    await user.click(screen.getByRole("button", { name: "Card actions" }));
    await user.keyboard("d");
    expect(screen.getByRole("menuitem", { name: "Duplicate" })).toHaveFocus();
    await user.keyboard("d");
    expect(screen.getByRole("menuitem", { name: "Download" })).toHaveFocus();
  });

  it("Escape closes and returns focus to the trigger", async () => {
    const user = userEvent.setup();
    render(<Menu />);
    const trigger = screen.getByRole("button", { name: "Card actions" });
    await user.click(trigger);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("Tab closes the menu", async () => {
    const user = userEvent.setup();
    render(<Menu />);
    await user.click(screen.getByRole("button", { name: "Card actions" }));
    await user.tab();
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "After" })).toHaveFocus();
  });

  it("selecting an item calls onSelect, closes and returns focus; disabled items do nothing", async () => {
    const user = userEvent.setup();
    const onSelect = jest.fn();
    render(<Menu onSelect={onSelect} />);
    const trigger = screen.getByRole("button", { name: "Card actions" });
    await user.click(trigger);
    await user.click(screen.getByRole("menuitem", { name: "Archive" }));
    expect(onSelect).not.toHaveBeenCalled();
    expect(screen.getByRole("menu")).toBeInTheDocument();
    await user.keyboard("{End}{Enter}");
    expect(onSelect).toHaveBeenCalledWith("delete");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("closes on outside pointer down", async () => {
    const user = userEvent.setup();
    render(<Menu />);
    await user.click(screen.getByRole("button", { name: "Card actions" }));
    await user.click(screen.getByRole("button", { name: "After" }));
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("inside a dialog: mounts within the dialog, and Escape closes only the menu", async () => {
    const user = userEvent.setup();
    function H() {
      const [open, setOpen] = useState(true);
      return (
        <Dialog open={open} onOpenChange={setOpen}>
          <Dialog.Content>
            <Dialog.Title>Card</Dialog.Title>
            <Menu />
          </Dialog.Content>
        </Dialog>
      );
    }
    render(<H />);
    await user.click(screen.getByRole("button", { name: "Card actions" }));
    expect(screen.getByRole("dialog")).toContainElement(screen.getByRole("menu"));
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("has no axe violations when open", async () => {
    const user = userEvent.setup();
    render(<Menu />);
    await user.click(screen.getByRole("button", { name: "Card actions" }));
    expect(await axeFloating(document.body)).toHaveNoViolations();
  });
});
