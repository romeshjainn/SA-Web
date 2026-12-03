import { act } from "react";
import { vi } from "vitest";
import type { FilesContext } from "@/components/files/use-files-context";
import type { AttachmentTransport } from "@/lib/files/transport";

export const holder: {
  context: FilesContext | null;
  transport: AttachmentTransport | null;
} = { context: null, transport: null };

export const toastCalls: { kind: string; message: string }[] = [];

export const toastMock = Object.assign(
  vi.fn((message: string) => {
    toastCalls.push({ kind: "default", message });
    return "t";
  }),
  {
    success: vi.fn((message: string) => {
      toastCalls.push({ kind: "success", message });
      return "t";
    }),
    error: vi.fn((message: string) => {
      toastCalls.push({ kind: "error", message });
      return "t";
    }),
    loading: vi.fn((message: string) => {
      toastCalls.push({ kind: "loading", message });
      return "t";
    }),
  },
);

export async function flush(rounds = 25) {
  for (let i = 0; i < rounds; i++) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
  }
}

export async function waitUntil(check: () => boolean, timeoutMs = 15_000) {
  const started = Date.now();
  while (!check()) {
    if (Date.now() - started > timeoutMs) throw new Error("Timed out waiting for condition");
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
    });
  }
}

export function setInputFiles(input: HTMLInputElement, files: File[]) {
  Object.defineProperty(input, "files", { configurable: true, value: files });
  act(() => {
    input.dispatchEvent(new Event("change", { bubbles: true }));
  });
}

export function buttonByLabel(root: ParentNode, label: string | RegExp): HTMLButtonElement {
  const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>("button"));
  const match = buttons.find((button) => {
    const value = button.getAttribute("aria-label") ?? button.textContent ?? "";
    return typeof label === "string" ? value === label : label.test(value);
  });
  if (!match) throw new Error(`No button labelled ${String(label)}`);
  return match;
}

export function click(element: HTMLElement) {
  act(() => {
    element.click();
  });
}

globalThis.IntersectionObserver ??= class {
  observe() {}
  disconnect() {}
} as unknown as typeof IntersectionObserver;
