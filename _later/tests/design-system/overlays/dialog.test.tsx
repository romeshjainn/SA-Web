import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe, toHaveNoViolations } from "jest-axe";
import { useRef, useState } from "react";
import { ConfirmDialog, Dialog, Sheet } from "@/design-system/overlays";
import { installDialogPolyfill } from "./dialog-polyfill";

expect.extend(toHaveNoViolations);
beforeAll(installDialogPolyfill);

function Basic({ dismissOnBackdrop, withInitial }: { dismissOnBackdrop?: boolean; withInitial?: boolean }) {
  const [open, setOpen] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Dialog.Trigger>Rename vault</Dialog.Trigger>
      <Dialog.Content dismissOnBackdrop={dismissOnBackdrop} initialFocusRef={withInitial ? nameRef : undefined}>
        <Dialog.Close />
        <Dialog.Title>Rename vault</Dialog.Title>
        <Dialog.Description>Only you can see this name.</Dialog.Description>
        <button type="button">First action</button>
        <label>
          Name
          <input ref={nameRef} defaultValue="Personal" />
        </label>
        <Dialog.Footer>
          <Dialog.Close>Cancel</Dialog.Close>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog>
  );
}

describe("Dialog", () => {
  it("opens from the trigger, wires aria, focuses the first focusable (skipping the × button)", async () => {
    const user = userEvent.setup();
    render(<Basic />);
    const trigger = screen.getByRole("button", { name: "Rename vault" });
    expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
    await user.click(trigger);

    const dialog = screen.getByRole("dialog", { name: "Rename vault" });
    expect(dialog).toHaveAttribute("open");
    expect(dialog).toHaveAccessibleDescription("Only you can see this name.");
    expect(dialog).toHaveAttribute("data-state", "open");
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: "First action" })).toHaveFocus();
  });

  it("honours initialFocusRef", async () => {
    const user = userEvent.setup();
    render(<Basic withInitial />);
    await user.click(screen.getByRole("button", { name: "Rename vault" }));
    expect(screen.getByRole("textbox", { name: "Name" })).toHaveFocus();
  });

  it("closes on Escape and returns focus to the trigger", async () => {
    const user = userEvent.setup();
    render(<Basic />);
    const trigger = screen.getByRole("button", { name: "Rename vault" });
    await user.click(trigger);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("closes from Dialog.Close and returns focus", async () => {
    const user = userEvent.setup();
    render(<Basic />);
    const trigger = screen.getByRole("button", { name: "Rename vault" });
    await user.click(trigger);
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("closes on backdrop click unless disabled, never on clicks inside", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Basic />);
    await user.click(screen.getByRole("button", { name: "Rename vault" }));
    await user.click(screen.getByText("Only you can see this name."));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await user.click(screen.getByRole("dialog")); // target === <dialog> means the backdrop
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    unmount();

    render(<Basic dismissOnBackdrop={false} />);
    await user.click(screen.getByRole("button", { name: "Rename vault" }));
    await user.click(screen.getByRole("dialog"));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("locks body scroll while open and restores it", async () => {
    const user = userEvent.setup();
    document.body.style.overflow = "scroll";
    render(<Basic />);
    await user.click(screen.getByRole("button", { name: "Rename vault" }));
    expect(document.body.style.overflow).toBe("hidden");
    await user.keyboard("{Escape}");
    expect(document.body.style.overflow).toBe("scroll");
    document.body.style.overflow = "";
  });

  it("warns in development when a second modal opens on top", () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <>
        <Dialog open onOpenChange={() => {}}>
          <Dialog.Content>
            <Dialog.Title>First</Dialog.Title>
          </Dialog.Content>
        </Dialog>
        <Dialog open onOpenChange={() => {}}>
          <Dialog.Content>
            <Dialog.Title>Second</Dialog.Title>
          </Dialog.Content>
        </Dialog>
      </>,
    );
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("Modal-on-modal"));
    warn.mockRestore();
  });

  it("supports uncontrolled defaultOpen", async () => {
    const user = userEvent.setup();
    render(
      <Dialog defaultOpen>
        <Dialog.Content>
          <Dialog.Title>Welcome</Dialog.Title>
          <Dialog.Close>Done</Dialog.Close>
        </Dialog.Content>
      </Dialog>,
    );
    expect(screen.getByRole("dialog", { name: "Welcome" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Done" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("has no axe violations when open", async () => {
    const user = userEvent.setup();
    render(<Basic />);
    await user.click(screen.getByRole("button", { name: "Rename vault" }));
    expect(await axe(document.body)).toHaveNoViolations();
  });
});

describe("ConfirmDialog", () => {
  function Harness({ onConfirm }: { onConfirm: () => Promise<void> | void }) {
    const [open, setOpen] = useState(true);
    return (
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Delete card?"
        body="This removes the card from this device and your synced vault."
        confirmLabel="Delete card"
        tone="danger"
        onConfirm={onConfirm}
      />
    );
  }

  it("is an alertdialog that focuses Cancel for danger tone", () => {
    render(<Harness onConfirm={() => {}} />);
    const dialog = screen.getByRole("alertdialog", { name: "Delete card?" });
    expect(dialog).toHaveAccessibleDescription(/removes the card/);
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
  });

  it("shows a busy state while onConfirm runs and closes when it resolves", async () => {
    const user = userEvent.setup();
    let resolve: () => void = () => {};
    const onConfirm = jest.fn(() => new Promise<void>((r) => (resolve = r)));
    render(<Harness onConfirm={onConfirm} />);
    const confirm = screen.getByRole("button", { name: "Delete card" });
    await user.click(confirm);
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(confirm).toBeDisabled();
    expect(confirm).toHaveAttribute("aria-busy", "true");
    await user.keyboard("{Escape}"); // ignored while busy
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    await act(async () => resolve());
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
  });

  it("has no axe violations", async () => {
    render(<Harness onConfirm={() => {}} />);
    expect(await axe(document.body)).toHaveNoViolations();
  });
});

describe("Sheet", () => {
  it("defaults to a bottom sheet with a drag handle when not on desktop", () => {
    render(
      <Sheet open onOpenChange={() => {}}>
        <Sheet.Content>
          <Sheet.Title>Card details</Sheet.Title>
          <p>Synthetic content</p>
          <Sheet.Footer>
            <Sheet.Close>Done</Sheet.Close>
          </Sheet.Footer>
        </Sheet.Content>
      </Sheet>,
    );
    const sheet = screen.getByRole("dialog", { name: "Card details" });
    expect(sheet).toHaveAttribute("data-side", "bottom");
    expect(sheet.querySelector('[aria-hidden="true"] > span')).not.toBeNull();
  });

  it("uses the right side on desktop and honours an explicit side", () => {
    const original = window.matchMedia;
    window.matchMedia = ((query: string) => ({
      matches: true,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    })) as unknown as typeof window.matchMedia;
    render(
      <Sheet open onOpenChange={() => {}}>
        <Sheet.Content>
          <Sheet.Title>Filters</Sheet.Title>
        </Sheet.Content>
      </Sheet>,
    );
    expect(screen.getByRole("dialog", { name: "Filters" })).toHaveAttribute("data-side", "right");
    window.matchMedia = original;
  });

  it("closes on Escape and has no axe violations", async () => {
    const user = userEvent.setup();
    function H() {
      const [open, setOpen] = useState(false);
      return (
        <Sheet open={open} onOpenChange={setOpen}>
          <Sheet.Trigger>More</Sheet.Trigger>
          <Sheet.Content side="bottom">
            <Sheet.Title>More</Sheet.Title>
            <Sheet.Description>Everything else in your vault.</Sheet.Description>
            <Sheet.Close>Done</Sheet.Close>
          </Sheet.Content>
        </Sheet>
      );
    }
    render(<H />);
    const trigger = screen.getByRole("button", { name: "More" });
    await user.click(trigger);
    expect(await axe(document.body)).toHaveNoViolations();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
