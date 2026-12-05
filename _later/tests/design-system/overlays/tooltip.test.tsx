import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe, toHaveNoViolations } from "jest-axe";
import { Tooltip } from "@/design-system/overlays";

expect.extend(toHaveNoViolations);

/** jsdom has no PointerEvent; React reads `pointerType` from it. */
class TestPointerEvent extends MouseEvent {
  readonly pointerType: string;
  constructor(type: string, init: PointerEventInit = {}) {
    super(type, init);
    this.pointerType = init.pointerType ?? "mouse";
  }
}
beforeAll(() => {
  if (!("PointerEvent" in window)) {
    (window as unknown as { PointerEvent: unknown }).PointerEvent = TestPointerEvent;
  }
});

// Floating layers portal to <body>, outside page landmarks. axe's "region" rule is a best-practice
// (non-WCAG) rule that flags any such portal; every WCAG rule stays enabled.
const axeFloating = (el: Element) => axe(el, { rules: { region: { enabled: false } } });

function Copy() {
  return (
    <>
      <Tooltip content="Copies for 30 seconds">
        <button type="button" aria-label="Copy password">
          C
        </button>
      </Tooltip>
      <button type="button">Next</button>
    </>
  );
}

describe("Tooltip", () => {
  it("describes the trigger even while hidden", () => {
    render(<Copy />);
    expect(screen.getByRole("button", { name: "Copy password" })).toHaveAccessibleDescription("Copies for 30 seconds");
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("shows on keyboard focus and hides on blur", async () => {
    const user = userEvent.setup();
    render(<Copy />);
    await user.tab();
    const tip = screen.getByRole("tooltip");
    expect(tip).toHaveTextContent("Copies for 30 seconds");
    const trigger = screen.getByRole("button", { name: "Copy password" });
    expect(trigger.getAttribute("aria-describedby")).toBe(tip.id);
    await user.tab();
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("hides on Escape without moving focus", async () => {
    const user = userEvent.setup();
    render(<Copy />);
    await user.tab();
    expect(screen.getByRole("tooltip")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copy password" })).toHaveFocus();
  });

  it("shows on mouse hover after the delay, never for touch", () => {
    jest.useFakeTimers();
    try {
      render(<Copy />);
      const wrapper = screen.getByRole("button", { name: "Copy password" }).parentElement!;
      fireEvent.pointerEnter(wrapper, { pointerType: "touch" });
      act(() => jest.advanceTimersByTime(1000));
      expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();

      fireEvent.pointerEnter(wrapper, { pointerType: "mouse" });
      act(() => jest.advanceTimersByTime(399));
      expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
      act(() => jest.advanceTimersByTime(1));
      expect(screen.getByRole("tooltip")).toBeInTheDocument();

      fireEvent.pointerLeave(wrapper, { pointerType: "mouse" });
      act(() => jest.advanceTimersByTime(100));
      expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    } finally {
      jest.useRealTimers();
    }
  });

  it("has no axe violations when shown", async () => {
    const user = userEvent.setup();
    render(<Copy />);
    await user.tab();
    expect(await axeFloating(document.body)).toHaveNoViolations();
  });
});
