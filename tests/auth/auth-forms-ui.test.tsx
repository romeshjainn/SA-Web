// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AuthFormState } from "@/lib/auth/form-state";

const actions = vi.hoisted(() => ({
  setUpPassword: vi.fn<(prev: AuthFormState, data: FormData) => Promise<AuthFormState>>(),
  getLoginParams: vi.fn(async () => ({ mode: "initial" as const })),
  signIn: vi.fn<(prev: AuthFormState, data: FormData) => Promise<AuthFormState>>(),
}));

vi.mock("@/app/(auth)/actions", () => actions);
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams() }));

const { LoginForm } = await import("@/components/auth/login-form");
const { StrengthMeter } = await import("@/components/passwords/strength-meter");

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  actions.setUpPassword.mockReset();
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
  await vi.waitFor(
    async () => {
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 20));
      });
      expect(container.querySelector("button[type=submit][disabled]")).toBeNull();
    },
    { timeout: 4_000 },
  );
}

describe("LoginForm", () => {
  it("asks for a password only, with no account creation or recovery links", async () => {
    await act(async () => root.render(<LoginForm />));
    expect([...container.querySelectorAll("input:not([type=hidden])")].map((input) => input.id)).toEqual(["login-password"]);
    expect(container.querySelector("a")).toBeNull();
    expect(container.textContent).not.toMatch(/email|sign up|create an account|forgot/i);
  });

  it("toggles password visibility", async () => {
    await act(async () => root.render(<LoginForm />));
    const toggle = container.querySelector<HTMLButtonElement>("button[aria-controls=login-password]")!;
    await act(async () => toggle.click());
    expect(field("login-password").type).toBe("text");
    await act(async () => toggle.click());
    expect(field("login-password").type).toBe("password");
  });

  it("clears the field and refocuses it after a wrong password", async () => {
    actions.signIn.mockResolvedValue({ status: "error", message: "That password is incorrect." });
    await act(async () => root.render(<LoginForm />));
    await type("login-password", "nope");
    await submit();
    expect(container.textContent).toContain("That password is incorrect.");
    expect(field("login-password").value).toBe("");
    expect(document.activeElement).toBe(field("login-password"));
  });
});

describe("first sign-in", () => {
  async function openSetup() {
    actions.signIn.mockResolvedValue({ status: "setup" });
    await act(async () => root.render(<LoginForm />));
    await type("login-password", "Initial-Pass-1");
    await submit();
  }

  it("requires a new password before anything else and sends the initial one along", async () => {
    actions.setUpPassword.mockResolvedValue({ status: "idle" });
    await openSetup();
    expect(container.textContent).toContain("Choose your password");
    await type("setup-password", "Brand-New-Pass-9");
    await type("setup-confirm", "Brand-New-Pass-9");
    await submit();
    const data = actions.setUpPassword.mock.calls[0][1];
    expect(data.get("initialPassword")).toBe("Initial-Pass-1");
    expect(data.get("password")).toMatch(/^Vk1[A-Za-z0-9_-]{43}$/);
    expect([...data.values()]).not.toContain("Brand-New-Pass-9");
  });

  it("validates on the client, keeps input and focuses the first invalid field", async () => {
    await openSetup();
    await type("setup-password", "Brand-New-Pass-9");
    await type("setup-confirm", "Different-Pass-9");
    await submit();
    expect(actions.setUpPassword).not.toHaveBeenCalled();
    expect(container.textContent).toContain("Passwords don't match.");
    expect(document.activeElement).toBe(field("setup-confirm"));
    await type("setup-confirm", "Brand-New-Pass-9");
    expect(container.textContent).not.toContain("Passwords don't match.");

    await type("setup-password", "Initial-Pass-1");
    await type("setup-confirm", "Initial-Pass-1");
    await submit();
    expect(container.textContent).toContain("different from the temporary one");
  });

  it("shows server errors and can go back to an empty sign-in form", async () => {
    actions.setUpPassword.mockResolvedValue({ status: "error", message: "A password has already been set." });
    await openSetup();
    await type("setup-password", "Brand-New-Pass-9");
    await type("setup-confirm", "Brand-New-Pass-9");
    await submit();
    expect(container.textContent).toContain("A password has already been set.");
    const back = [...container.querySelectorAll("button")].find((button) => button.textContent === "Back to sign in")!;
    await act(async () => back.click());
    expect(field("login-password").value).toBe("");
  });
});

describe("StrengthMeter", () => {
  it("shows no placeholder dash before anything is typed", async () => {
    await act(async () => root.render(<StrengthMeter password="" />));
    expect(container.textContent).not.toContain("—");
    expect(container.querySelector('[role="meter"]')?.getAttribute("aria-valuetext")).toBe("No password");
  });
});
