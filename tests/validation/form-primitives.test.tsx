// @vitest-environment jsdom
import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CardNetworkId } from "@/lib/validation";

const toasts = vi.hoisted(() => [] as { kind: string; message: string }[]);

vi.mock("sonner", () => {
  const record = (kind: string) => (message: string) => {
    toasts.push({ kind, message });
    return "t";
  };
  return { toast: Object.assign(record("default"), { success: record("success"), error: record("error") }) };
});

import { FormField, fieldControlProps } from "@/components/common/form-field";
import { SecretInput } from "@/components/common/secret-input";
import { CardNumberInput } from "@/components/common/card-number-input";
import { FormattedInput } from "@/components/common/formatted-input";
import { MoneyInput } from "@/components/common/money-input";
import { formatAadhaar } from "@/lib/validation";
import { cancelClipboardClear } from "@/lib/use-copy";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  toasts.length = 0;
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  cancelClipboardClear();
});

function render(node: React.ReactNode) {
  act(() => root.render(node));
}

const valueSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;

function type(input: HTMLInputElement, value: string, caret = value.length, inputType = "insertText") {
  act(() => {
    input.focus();
    valueSetter.call(input, value);
    input.setSelectionRange(caret, caret);
    input.dispatchEvent(new InputEvent("input", { bubbles: true, inputType }));
  });
}

describe("fieldControlProps", () => {
  it("wires error, hint, required and extra descriptions", () => {
    expect(fieldControlProps("f")).toEqual({ id: "f" });
    expect(fieldControlProps("f", { hint: "Help" })).toEqual({ id: "f", "aria-describedby": "f-hint" });
    expect(fieldControlProps("f", { hint: "Help", error: "Bad", required: true, describedBy: "f-extra" })).toEqual({
      id: "f",
      "aria-invalid": true,
      "aria-describedby": "f-error f-extra",
      "aria-required": true,
    });
    expect(fieldControlProps("f", { error: null })).toEqual({ id: "f" });
  });
});

describe("FormField", () => {
  it("renders label, optional marker and hint linked to the control", () => {
    render(
      <FormField id="ifsc" label="IFSC" optional hint="11 characters">
        {(control) => <input {...control} />}
      </FormField>
    );
    const input = container.querySelector("input")!;
    expect(container.querySelector("label")!.getAttribute("for")).toBe("ifsc");
    expect(container.textContent).toContain("· optional");
    expect(input.getAttribute("aria-describedby")).toBe("ifsc-hint");
    expect(document.getElementById("ifsc-hint")!.textContent).toBe("11 characters");
    expect(input.hasAttribute("aria-invalid")).toBe(false);
  });

  it("swaps the hint for the error and marks the control invalid", () => {
    render(
      <FormField id="ifsc" label="IFSC" required hint="11 characters" error="Enter the IFSC">
        {(control) => <input {...control} />}
      </FormField>
    );
    const input = container.querySelector("input")!;
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-required")).toBe("true");
    expect(input.getAttribute("aria-describedby")).toBe("ifsc-error");
    expect(document.getElementById("ifsc-error")!.textContent).toBe("Enter the IFSC");
    expect(document.getElementById("ifsc-hint")).toBeNull();
  });

  it("still accepts plain children for existing callers", () => {
    render(
      <FormField id="name" label="Name" error="Enter a name">
        <input id="name" aria-describedby="name-error" />
      </FormField>
    );
    expect(document.getElementById("name-error")!.textContent).toBe("Enter a name");
  });
});

describe("SecretInput", () => {
  it("masks by default and toggles visibility with a labelled, pressed button", () => {
    render(<SecretInput id="pw" label="Password" value="hunter2" onChange={() => undefined} />);
    const input = container.querySelector("input")!;
    const toggle = container.querySelector("button")!;
    expect(input.type).toBe("password");
    expect(toggle.getAttribute("aria-label")).toBe("Show password");
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    expect(toggle.getAttribute("aria-controls")).toBe("pw");
    expect(container.querySelectorAll("button")).toHaveLength(1);
    act(() => toggle.click());
    expect(input.type).toBe("text");
    expect(toggle.getAttribute("aria-label")).toBe("Hide password");
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
  });

  it("copies through useCopy with a toast and never shows copy for an empty value", async () => {
    const writeText = vi.fn(async () => undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    render(<SecretInput id="cvv" label="CVV" value="123" copyable onChange={() => undefined} />);
    const copy = container.querySelector('button[aria-label="Copy cvv"]') as HTMLButtonElement;
    await act(async () => copy.click());
    expect(writeText).toHaveBeenCalledWith("123");
    expect(toasts).toContainEqual({ kind: "success", message: "Copied cvv" });

    render(<SecretInput id="cvv" label="CVV" value="" copyable onChange={() => undefined} />);
    expect(container.querySelector('button[aria-label="Copy cvv"]')).toBeNull();
  });
});

function CardHarness({ onNetwork }: { onNetwork: (network: CardNetworkId | null) => void }) {
  const [value, setValue] = useState("");
  return (
    <CardNumberInput
      id="card"
      value={value}
      onValueChange={(next, network) => {
        setValue(next);
        onNetwork(network);
      }}
    />
  );
}

describe("CardNumberInput", () => {
  it("formats as typed, reports the network and applies card metadata", () => {
    const onNetwork = vi.fn();
    render(<CardHarness onNetwork={onNetwork} />);
    const input = container.querySelector("input")!;
    expect(input.getAttribute("autocomplete")).toBe("cc-number");
    expect(input.getAttribute("inputmode")).toBe("numeric");

    type(input, "41111");
    expect(input.value).toBe("4111 1");
    expect(input.selectionStart).toBe(6);
    expect(onNetwork).toHaveBeenLastCalledWith("visa");

    type(input, "3782822463100059");
    expect(input.value).toBe("3782 822463 10005");
    expect(onNetwork).toHaveBeenLastCalledWith("amex");
  });

  it("keeps the caret in place for mid-string edits and separator backspace", () => {
    render(<CardHarness onNetwork={() => undefined} />);
    const input = container.querySelector("input")!;
    type(input, "41111111");
    expect(input.value).toBe("4111 1111");

    type(input, "41191 1111", 4);
    expect(input.value).toBe("4119 1111 1");
    expect(input.selectionStart).toBe(4);

    type(input, "41191111 1", 4, "deleteContentBackward");
    expect(input.value).toBe("4111 1111");
    expect(input.selectionStart).toBe(3);
  });

  it("ignores non-digit input without moving the caret to the end", () => {
    render(<CardHarness onNetwork={() => undefined} />);
    const input = container.querySelector("input")!;
    type(input, "41111111");
    type(input, "41a11 1111", 3);
    expect(input.value).toBe("4111 1111");
    expect(input.selectionStart).toBe(2);
  });
});

describe("FormattedInput", () => {
  it("works with other formatters like Aadhaar", () => {
    function Harness() {
      const [value, setValue] = useState("");
      return <FormattedInput id="aadhaar" value={value} format={formatAadhaar} onValueChange={setValue} />;
    }
    render(<Harness />);
    const input = container.querySelector("input")!;
    type(input, "2341234123461234");
    expect(input.value).toBe("2341 2341 2346");
  });
});

describe("MoneyInput", () => {
  it("sanitizes typing and formats on blur", () => {
    const changes: string[] = [];
    function Harness() {
      const [value, setValue] = useState("");
      return (
        <MoneyInput
          id="limit"
          aria-label="Credit limit"
          value={value}
          onValueChange={(next) => {
            changes.push(next);
            setValue(next);
          }}
        />
      );
    }
    render(<Harness />);
    const input = container.querySelector("input")!;
    expect(input.getAttribute("inputmode")).toBe("decimal");
    expect(container.textContent).toContain("₹");
    type(input, "-250000.5x");
    expect(input.value).toBe("250000.5");
    act(() => {
      input.focus();
      input.blur();
    });
    expect(input.value).toBe("2,50,000.50");
    expect(changes.at(-1)).toBe("2,50,000.50");
  });
});
