// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AuthFormState } from "@/lib/auth/form-state";

const actions = vi.hoisted(() => ({
  signUp: vi.fn<(prev: AuthFormState, data: FormData) => Promise<AuthFormState>>(),
  signIn: vi.fn<(prev: AuthFormState, data: FormData) => Promise<AuthFormState>>(),
}));

vi.mock("@/app/(auth)/actions", () => actions);
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams() }));

const { SignUpForm } = await import("@/components/auth/signup-form");
const { LoginForm } = await import("@/components/auth/login-form");
const { StrengthMeter } = await import("@/components/passwords/strength-meter");

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  actions.signUp.mockReset();
  actions.signIn.mockReset();
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

const field = (id: string) => container.querySelector<HTMLInputElement>(`#${id}`)!;

async function type(id: string, value: string) {
  const input = field(id);
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

async function submit() {
  await act(async () => {
    container.querySelector("form")!.requestSubmit();
  });
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

describe("SignUpForm", () => {
  it("validates on the client, keeps the password and focuses the first invalid field", async () => {
    await act(async () => root.render(<SignUpForm />));
    await type("signup-email", "me@example.com");
    await type("signup-password", "a-long-enough-password");
    await type("signup-confirm", "a-different-password");
    await submit();

    expect(actions.signUp).not.toHaveBeenCalled();
    expect(container.textContent).toContain("Passwords don't match.");
    expect(field("signup-password").value).toBe("a-long-enough-password");
    expect(field("signup-confirm").value).toBe("a-different-password");
    expect(document.activeElement).toBe(field("signup-confirm"));

    await type("signup-confirm", "a-long-enough-password");
    expect(container.textContent).not.toContain("Passwords don't match.");
  });

  it("flags a short password before any round trip", async () => {
    await act(async () => root.render(<SignUpForm />));
    await type("signup-email", "me@example.com");
    await type("signup-password", "short");
    await type("signup-confirm", "short");
    await submit();
    expect(actions.signUp).not.toHaveBeenCalled();
    expect(container.textContent).toContain("Use at least 12 characters.");
    expect(document.activeElement).toBe(field("signup-password"));
  });

  it("submits valid input and, on a confirmation-only server error, keeps the password and focuses the confirmation", async () => {
    actions.signUp.mockResolvedValue({ status: "error", fieldErrors: { confirmPassword: "Passwords don't match." }, values: { email: "me@example.com" } });
    await act(async () => root.render(<SignUpForm />));
    await type("signup-email", "me@example.com");
    await type("signup-password", "a-long-enough-password");
    await type("signup-confirm", "a-long-enough-password");
    await submit();

    expect(actions.signUp).toHaveBeenCalledTimes(1);
    expect(container.textContent).toContain("Passwords don't match.");
    expect(field("signup-password").value).toBe("a-long-enough-password");
    expect(field("signup-confirm").value).toBe("");
    expect(document.activeElement).toBe(field("signup-confirm"));
  });

  it("clears both passwords when the server rejects the password itself", async () => {
    actions.signUp.mockResolvedValue({ status: "error", fieldErrors: { password: "Use at most 72 characters." }, values: { email: "me@example.com" } });
    await act(async () => root.render(<SignUpForm />));
    await type("signup-email", "me@example.com");
    await type("signup-password", "a-long-enough-password");
    await type("signup-confirm", "a-long-enough-password");
    await submit();
    expect(field("signup-password").value).toBe("");
    expect(field("signup-confirm").value).toBe("");
    expect(document.activeElement).toBe(field("signup-password"));
  });
});

describe("LoginForm", () => {
  it("tabs from the password field to Sign in before Forgot password", async () => {
    await act(async () => root.render(<LoginForm />));
    const focusable = [...container.querySelectorAll<HTMLElement>("input:not([type=hidden]), button, a[href]")].filter(
      (element) => !element.closest("[aria-hidden=true]"),
    );
    const names = focusable.map((element) => element.id || element.textContent?.trim() || element.getAttribute("aria-label"));
    const passwordIndex = names.indexOf("login-password");
    const next = names.slice(passwordIndex + 1).filter((name) => name !== "Show password");
    expect(next[0]).toBe("Sign in");
    expect(next[1]).toBe("Forgot password?");
  });
});

describe("StrengthMeter", () => {
  it("shows no placeholder dash before anything is typed", async () => {
    await act(async () => root.render(<StrengthMeter password="" />));
    expect(container.textContent).not.toContain("—");
    expect(container.querySelector('[role="meter"]')?.getAttribute("aria-valuetext")).toBe("No password");
  });
});
