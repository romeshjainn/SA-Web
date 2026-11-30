// @vitest-environment jsdom
import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FormOverlay, useUnsavedChanges } from "@/components/common/form-overlay";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let desktop = true;
let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  window.matchMedia = ((query: string) => ({
    matches: desktop,
    media: query,
    onchange: null,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
    dispatchEvent: () => false,
  })) as typeof window.matchMedia;
  window.HTMLElement.prototype.scrollIntoView ??= () => undefined;
  window.HTMLElement.prototype.hasPointerCapture ??= () => false;
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  document.body.innerHTML = "";
});

function Fields({ description }: { description?: string }) {
  const [name, setName] = useState("");
  useUnsavedChanges({ name }, description);
  return (
    <form id="f" onSubmit={(event) => event.preventDefault()}>
      <input aria-label="Name" value={name} onChange={(event) => setName(event.target.value)} />
    </form>
  );
}

function Harness({ onClose, description, dirty }: { onClose: () => void; description?: string; dirty?: boolean }) {
  const [open, setOpen] = useState(true);
  return (
    <FormOverlay
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) onClose();
      }}
      title="Add thing"
      formId="f"
      submitLabel="Save"
      dirty={dirty}
    >
      <Fields description={description} />
    </FormOverlay>
  );
}

async function render(props: Parameters<typeof Harness>[0]) {
  await act(async () => root.render(<Harness {...props} />));
}

function button(text: string, scope: ParentNode = document.body) {
  const found = [...scope.querySelectorAll("button")].find((element) => element.textContent?.trim() === text);
  if (!found) throw new Error(`No button "${text}"`);
  return found;
}

async function click(element: HTMLElement) {
  await act(async () => element.click());
}

async function typeName(value: string) {
  const input = document.querySelector<HTMLInputElement>('[aria-label="Name"]')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

async function pressEscape() {
  const target = document.activeElement ?? document.body;
  await act(async () => {
    target.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
  });
}

const alertDialog = () => document.querySelector<HTMLElement>('[role="alertdialog"]');

describe.each([
  ["desktop dialog", true],
  ["mobile drawer", false],
])("FormOverlay unsaved-changes guard (%s)", (_label, isDesktop) => {
  beforeEach(() => {
    desktop = isDesktop;
  });

  it("closes straight away when nothing changed", async () => {
    const onClose = vi.fn();
    await render({ onClose });
    await click(button("Cancel"));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(alertDialog()).toBeNull();
  });

  it("asks before discarding typed changes from Cancel, and Keep editing keeps the form", async () => {
    const onClose = vi.fn();
    await render({ onClose });
    await typeName("Half typed");
    await click(button("Cancel"));
    expect(onClose).not.toHaveBeenCalled();
    expect(alertDialog()?.textContent).toContain("Discard unsaved changes?");
    await click(button("Keep editing", alertDialog()!));
    expect(alertDialog()).toBeNull();
    expect(onClose).not.toHaveBeenCalled();
    expect(document.querySelector<HTMLInputElement>('[aria-label="Name"]')?.value).toBe("Half typed");
    await click(button("Cancel"));
    await click(button("Discard changes", alertDialog()!));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("guards Escape when dirty", async () => {
    const onClose = vi.fn();
    await render({ onClose });
    await typeName("x");
    await pressEscape();
    expect(onClose).not.toHaveBeenCalled();
    expect(alertDialog()?.textContent).toContain("Discard unsaved changes?");
  });

  it("is clean again once the change is reverted", async () => {
    const onClose = vi.fn();
    await render({ onClose });
    await typeName("x");
    await typeName("");
    await click(button("Cancel"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("shows the form's own discard description", async () => {
    await render({ onClose: vi.fn(), description: "Files you uploaded here will be deleted." });
    await typeName("x");
    await click(button("Cancel"));
    expect(alertDialog()?.textContent).toContain("Files you uploaded here will be deleted.");
  });

  it("honours the dirty prop for forms that own their state", async () => {
    const onClose = vi.fn();
    await render({ onClose, dirty: true });
    await click(button("Cancel"));
    expect(onClose).not.toHaveBeenCalled();
    expect(alertDialog()).not.toBeNull();
  });

  it("warns before the page unloads while dirty", async () => {
    await render({ onClose: vi.fn() });
    const clean = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(clean);
    expect(clean.defaultPrevented).toBe(false);
    await typeName("x");
    const dirty = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(dirty);
    expect(dirty.defaultPrevented).toBe(true);
  });
});
