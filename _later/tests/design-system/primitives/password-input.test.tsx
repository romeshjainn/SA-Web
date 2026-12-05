import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe, toHaveNoViolations } from "jest-axe";
import { Field, PASSWORD_AUTO_HIDE_MS, PasswordInput } from "@/design-system/primitives";

expect.extend(toHaveNoViolations);

/** Testing a fragment rendered into <body>: the page-level landmark rule does not apply. */
const AXE_PAGE_FRAGMENT = { rules: { region: { enabled: false } } };

const SECRET = "CANARY-SECRET-7f3a";

function setup() {
  render(
    <Field>
      <Field.Label>Master password</Field.Label>
      <PasswordInput name="password" autoComplete="new-password" />
    </Field>,
  );
  const input = screen.getByLabelText("Master password") as HTMLInputElement;
  const toggle = screen.getByRole("button", { name: "Show password" });
  return { input, toggle };
}

describe("PasswordInput", () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it("is masked by default, mono, with autocomplete passthrough and no spellcheck", () => {
    const { input, toggle } = setup();
    expect(input).toHaveAttribute("type", "password");
    expect(input).toHaveAttribute("autocomplete", "new-password");
    expect(input).toHaveAttribute("spellcheck", "false");
    expect(input).toHaveAttribute("autocapitalize", "none");
    expect(input.className).toContain("font-mono");
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    expect(toggle).toHaveAttribute("aria-controls", input.id);
  });

  it("defaults autocomplete to current-password", () => {
    render(<PasswordInput aria-label="Password" />);
    expect(screen.getByLabelText("Password")).toHaveAttribute("autocomplete", "current-password");
  });

  it("reveals and hides with the toggle (stable label, aria-pressed conveys state)", async () => {
    const user = userEvent.setup();
    const { input, toggle } = setup();
    await user.type(input, SECRET);
    await user.click(toggle);
    expect(input).toHaveAttribute("type", "text");
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    expect(toggle).toHaveAccessibleName("Show password");
    await user.click(toggle);
    expect(input).toHaveAttribute("type", "password");
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    expect(toggle).toHaveAccessibleName("Show password");
    expect(input.value).toBe(SECRET);
  });

  it("is operable from the keyboard", async () => {
    const user = userEvent.setup();
    const { input, toggle } = setup();
    await user.click(input);
    await user.tab();
    expect(toggle).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(input).toHaveAttribute("type", "text");
    await user.keyboard(" ");
    expect(input).toHaveAttribute("type", "password");
  });

  it("auto-hides 30 s after being revealed", async () => {
    jest.useFakeTimers();
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const { input, toggle } = setup();
    await user.click(toggle);
    expect(input).toHaveAttribute("type", "text");
    act(() => {
      jest.advanceTimersByTime(PASSWORD_AUTO_HIDE_MS - 1);
    });
    expect(input).toHaveAttribute("type", "text");
    act(() => {
      jest.advanceTimersByTime(1);
    });
    expect(input).toHaveAttribute("type", "password");
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    expect(PASSWORD_AUTO_HIDE_MS).toBe(30_000);
  });

  it("restarts the 30 s window on each reveal", async () => {
    jest.useFakeTimers();
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const { input, toggle } = setup();
    await user.click(toggle);
    act(() => {
      jest.advanceTimersByTime(20_000);
    });
    await user.click(toggle); // hide
    await user.click(toggle); // reveal again
    act(() => {
      jest.advanceTimersByTime(20_000);
    });
    expect(input).toHaveAttribute("type", "text");
    act(() => {
      jest.advanceTimersByTime(10_000);
    });
    expect(input).toHaveAttribute("type", "password");
  });

  it("never writes the value to the console", async () => {
    const spies = (["log", "info", "warn", "error", "debug"] as const).map((m) =>
      jest.spyOn(console, m).mockImplementation(() => {}),
    );
    const user = userEvent.setup();
    const { input, toggle } = setup();
    await user.type(input, SECRET);
    await user.click(toggle);
    await user.click(toggle);
    for (const spy of spies) {
      const text = JSON.stringify(spy.mock.calls);
      expect(text).not.toContain(SECRET);
      spy.mockRestore();
    }
  });

  it("has no axe violations (masked and revealed)", async () => {
    const user = userEvent.setup();
    const { toggle } = setup();
    expect(await axe(document.body, AXE_PAGE_FRAGMENT)).toHaveNoViolations();
    await user.click(toggle);
    expect(await axe(document.body, AXE_PAGE_FRAGMENT)).toHaveNoViolations();
  });
});
