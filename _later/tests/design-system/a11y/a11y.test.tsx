import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe, toHaveNoViolations } from "jest-axe";
import {
  ANNOUNCE_DELAY_MS,
  AnnouncerProvider,
  FocusTrap,
  LiveRegion,
  SkipLink,
  VisuallyHidden,
  parseHotkey,
  useAnnounce,
  useHotkey,
  useIdleTimer,
  useMediaQuery,
  usePrivacyBlur,
  useReducedMotion,
  useRovingTabIndex,
  type RovingOrientation,
} from "@/design-system/a11y";

expect.extend(toHaveNoViolations);

/* ---------- useRovingTabIndex ---------- */

function Toolbar({ orientation = "horizontal", columns, wrap }: { orientation?: RovingOrientation; columns?: number; wrap?: boolean }) {
  const labels = ["One", "Two", "Three", "Four", "Five", "Six"];
  const { getItemProps } = useRovingTabIndex({ count: labels.length, orientation, columns, wrap });
  return (
    <div role="toolbar" aria-label="Tools">
      {labels.map((label, i) => (
        <button key={label} type="button" {...getItemProps(i)}>
          {label}
        </button>
      ))}
    </div>
  );
}

const btn = (name: string) => screen.getByRole("button", { name });

describe("useRovingTabIndex", () => {
  it("keeps exactly one tab stop", () => {
    render(<Toolbar />);
    expect(screen.getAllByRole("button").filter((b) => b.tabIndex === 0)).toHaveLength(1);
    expect(btn("One").tabIndex).toBe(0);
  });

  it("horizontal: arrows move focus, wrap, Home/End", () => {
    render(<Toolbar />);
    btn("One").focus();
    fireEvent.keyDown(btn("One"), { key: "ArrowRight" });
    expect(btn("Two")).toHaveFocus();
    expect(btn("Two").tabIndex).toBe(0);
    expect(btn("One").tabIndex).toBe(-1);
    fireEvent.keyDown(btn("Two"), { key: "ArrowLeft" });
    fireEvent.keyDown(btn("One"), { key: "ArrowLeft" });
    expect(btn("Six")).toHaveFocus();
    fireEvent.keyDown(btn("Six"), { key: "Home" });
    expect(btn("One")).toHaveFocus();
    fireEvent.keyDown(btn("One"), { key: "End" });
    expect(btn("Six")).toHaveFocus();
    fireEvent.keyDown(btn("Six"), { key: "ArrowDown" });
    expect(btn("Six")).toHaveFocus();
  });

  it("vertical with wrap=false stops at the ends", () => {
    render(<Toolbar orientation="vertical" wrap={false} />);
    btn("One").focus();
    fireEvent.keyDown(btn("One"), { key: "ArrowUp" });
    expect(btn("One")).toHaveFocus();
    fireEvent.keyDown(btn("One"), { key: "ArrowDown" });
    expect(btn("Two")).toHaveFocus();
    fireEvent.keyDown(btn("Two"), { key: "ArrowRight" });
    expect(btn("Two")).toHaveFocus();
  });

  it("grid: Up/Down move by columns", () => {
    render(<Toolbar orientation="grid" columns={3} />);
    btn("One").focus();
    fireEvent.keyDown(btn("One"), { key: "ArrowDown" });
    expect(btn("Four")).toHaveFocus();
    fireEvent.keyDown(btn("Four"), { key: "ArrowRight" });
    expect(btn("Five")).toHaveFocus();
    fireEvent.keyDown(btn("Five"), { key: "ArrowDown" });
    expect(btn("Five")).toHaveFocus();
    fireEvent.keyDown(btn("Five"), { key: "ArrowUp" });
    expect(btn("Two")).toHaveFocus();
  });

  it("clicking/focusing an item makes it the tab stop", () => {
    render(<Toolbar />);
    act(() => btn("Three").focus());
    expect(btn("Three").tabIndex).toBe(0);
  });
});

/* ---------- Announcer ---------- */

function AnnounceButton({ message, politeness }: { message: string; politeness?: "polite" | "assertive" }) {
  const announce = useAnnounce();
  return (
    <button type="button" onClick={() => announce(message, politeness)}>
      Announce
    </button>
  );
}

describe("AnnouncerProvider / useAnnounce", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("announces politely, and re-announces an identical message", () => {
    render(
      <AnnouncerProvider>
        <AnnounceButton message="Password copied" />
      </AnnouncerProvider>,
    );
    const region = screen.getByRole("status");
    fireEvent.click(btn("Announce"));
    act(() => jest.advanceTimersByTime(ANNOUNCE_DELAY_MS));
    expect(region).toHaveTextContent("Password copied");

    fireEvent.click(btn("Announce"));
    expect(region).toHaveTextContent(""); // cleared first so the repeat is a real change
    act(() => jest.advanceTimersByTime(ANNOUNCE_DELAY_MS));
    expect(region).toHaveTextContent("Password copied");
  });

  it("routes assertive messages to the alert region", () => {
    render(
      <AnnouncerProvider>
        <AnnounceButton message="Vault locked" politeness="assertive" />
      </AnnouncerProvider>,
    );
    fireEvent.click(btn("Announce"));
    act(() => jest.advanceTimersByTime(ANNOUNCE_DELAY_MS));
    expect(screen.getByRole("alert")).toHaveTextContent("Vault locked");
    expect(screen.getByRole("status")).toHaveTextContent("");
  });

  it("throws outside the provider", () => {
    const spy = jest.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<AnnounceButton message="x" />)).toThrow(/AnnouncerProvider/);
    spy.mockRestore();
  });
});

describe("LiveRegion, SkipLink, VisuallyHidden", () => {
  it("LiveRegion maps politeness to roles", () => {
    render(
      <>
        <LiveRegion>Saved</LiveRegion>
        <LiveRegion politeness="assertive">Failed</LiveRegion>
      </>,
    );
    expect(screen.getByRole("status")).toHaveAttribute("aria-live", "polite");
    expect(screen.getByRole("alert")).toHaveAttribute("aria-live", "assertive");
  });

  it("SkipLink targets #main and is axe-clean", async () => {
    const { container } = render(
      <>
        <SkipLink />
        <main id="main">
          <VisuallyHidden>Hidden label</VisuallyHidden>
        </main>
      </>,
    );
    expect(screen.getByRole("link", { name: "Skip to content" })).toHaveAttribute("href", "#main");
    expect(screen.getByText("Hidden label")).toHaveClass("sr-only");
    expect(await axe(container)).toHaveNoViolations();
  });
});

/* ---------- FocusTrap ---------- */

describe("FocusTrap", () => {
  it("focuses the first item, cycles Tab/Shift+Tab, restores focus", async () => {
    const user = userEvent.setup();
    function Harness({ active }: { active: boolean }) {
      return (
        <>
          <button type="button">Outside</button>
          <FocusTrap active={active}>
            <button type="button">First</button>
            <button type="button">Last</button>
          </FocusTrap>
        </>
      );
    }
    const { rerender } = render(<Harness active={false} />);
    btn("Outside").focus();
    rerender(<Harness active />);
    expect(btn("First")).toHaveFocus();
    await user.tab();
    expect(btn("Last")).toHaveFocus();
    await user.tab();
    expect(btn("First")).toHaveFocus();
    await user.tab({ shift: true });
    expect(btn("Last")).toHaveFocus();
    rerender(<Harness active={false} />);
    expect(btn("Outside")).toHaveFocus();
  });
});

/* ---------- useHotkey ---------- */

describe("useHotkey", () => {
  it("parses combos", () => {
    expect(parseHotkey("mod+K")).toMatchObject({ key: "k", mod: true, shift: false });
    expect(parseHotkey("Esc")).toMatchObject({ key: "escape", mod: false });
  });

  it("mod = Ctrl on non-Apple platforms", () => {
    const handler = jest.fn();
    renderHook(() => useHotkey("mod+k", handler, { platform: "other" }));
    fireEvent.keyDown(document, { key: "k", metaKey: true });
    expect(handler).not.toHaveBeenCalled();
    fireEvent.keyDown(document, { key: "k", ctrlKey: true });
    expect(handler).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(document, { key: "k", ctrlKey: true, shiftKey: true });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("mod = Cmd on Apple platforms", () => {
    const handler = jest.fn();
    renderHook(() => useHotkey("mod+k", handler, { platform: "apple" }));
    fireEvent.keyDown(document, { key: "k", ctrlKey: true });
    expect(handler).not.toHaveBeenCalled();
    fireEvent.keyDown(document, { key: "K", metaKey: true });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("plain keys are ignored while typing; modifier combos still fire", () => {
    const slash = jest.fn();
    const palette = jest.fn();
    render(<input aria-label="Search" />);
    renderHook(() => {
      useHotkey("/", slash);
      useHotkey("mod+k", palette, { platform: "other" });
    });
    const input = screen.getByRole("textbox", { name: "Search" });
    fireEvent.keyDown(input, { key: "/" });
    expect(slash).not.toHaveBeenCalled();
    fireEvent.keyDown(input, { key: "k", ctrlKey: true });
    expect(palette).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(document.body, { key: "/" });
    expect(slash).toHaveBeenCalledTimes(1);
  });

  it("symbol keys tolerate the implied Shift; disabled hotkeys don't fire", () => {
    const help = jest.fn();
    const { rerender } = renderHook(({ enabled }) => useHotkey("?", help, { enabled }), {
      initialProps: { enabled: true },
    });
    fireEvent.keyDown(document, { key: "?", shiftKey: true });
    expect(help).toHaveBeenCalledTimes(1);
    rerender({ enabled: false });
    fireEvent.keyDown(document, { key: "?", shiftKey: true });
    expect(help).toHaveBeenCalledTimes(1);
  });

  it("always calls the latest handler", () => {
    const first = jest.fn();
    const second = jest.fn();
    const { rerender } = renderHook(({ fn }) => useHotkey("escape", fn), { initialProps: { fn: first } });
    rerender({ fn: second });
    fireEvent.keyDown(document, { key: "Escape" });
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });
});

/* ---------- useIdleTimer ---------- */

describe("useIdleTimer", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("fires once after the idle period", () => {
    const onIdle = jest.fn();
    renderHook(() => useIdleTimer(1000, onIdle));
    act(() => jest.advanceTimersByTime(999));
    expect(onIdle).not.toHaveBeenCalled();
    act(() => jest.advanceTimersByTime(1));
    expect(onIdle).toHaveBeenCalledTimes(1);
    act(() => jest.advanceTimersByTime(5000));
    expect(onIdle).toHaveBeenCalledTimes(1);
  });

  it("activity (pointer, key) resets the countdown", () => {
    const onIdle = jest.fn();
    renderHook(() => useIdleTimer(1000, onIdle));
    act(() => jest.advanceTimersByTime(800));
    fireEvent.pointerDown(window);
    act(() => jest.advanceTimersByTime(800));
    fireEvent.keyDown(window, { key: "a" });
    act(() => jest.advanceTimersByTime(800));
    expect(onIdle).not.toHaveBeenCalled();
    act(() => jest.advanceTimersByTime(200));
    expect(onIdle).toHaveBeenCalledTimes(1);
  });

  it("fires on return to a visible tab when the limit already passed", () => {
    const onIdle = jest.fn();
    renderHook(() => useIdleTimer(1000, onIdle));
    // Simulate throttled background timers: wall clock moves but the timeout hasn't run.
    const now = Date.now();
    const spy = jest.spyOn(Date, "now").mockReturnValue(now + 5000);
    fireEvent(document, new Event("visibilitychange"));
    expect(onIdle).toHaveBeenCalledTimes(1);
    spy.mockRestore();
  });

  it("does nothing when disabled; reset() restarts", () => {
    const onIdle = jest.fn();
    const { result, rerender } = renderHook(({ enabled }) => useIdleTimer(1000, onIdle, { enabled }), {
      initialProps: { enabled: false },
    });
    act(() => jest.advanceTimersByTime(2000));
    expect(onIdle).not.toHaveBeenCalled();
    rerender({ enabled: true });
    act(() => jest.advanceTimersByTime(900));
    act(() => result.current());
    act(() => jest.advanceTimersByTime(900));
    expect(onIdle).not.toHaveBeenCalled();
    act(() => jest.advanceTimersByTime(100));
    expect(onIdle).toHaveBeenCalledTimes(1);
  });
});

/* ---------- media queries, privacy blur ---------- */

describe("useMediaQuery / useReducedMotion", () => {
  it("reflects matchMedia and updates on change", () => {
    let matches = true;
    const listeners = new Set<() => void>();
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      writable: true,
      value: (query: string) => ({
        media: query,
        get matches() {
          return matches;
        },
        addEventListener: (_: string, cb: () => void) => listeners.add(cb),
        removeEventListener: (_: string, cb: () => void) => listeners.delete(cb),
      }),
    });
    const { result } = renderHook(() => ({ wide: useMediaQuery("(min-width: 768px)"), reduced: useReducedMotion() }));
    expect(result.current).toEqual({ wide: true, reduced: true });
    matches = false;
    act(() => listeners.forEach((cb) => cb()));
    expect(result.current).toEqual({ wide: false, reduced: false });
  });
});

describe("usePrivacyBlur", () => {
  it("is true while the window is blurred or the page hidden", () => {
    const { result } = renderHook(() => usePrivacyBlur());
    expect(result.current).toBe(false);
    act(() => {
      window.dispatchEvent(new Event("blur"));
    });
    expect(result.current).toBe(true);
    act(() => {
      window.dispatchEvent(new Event("focus"));
    });
    expect(result.current).toBe(false);

    const visibility = jest.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(result.current).toBe(true);
    visibility.mockReturnValue("visible");
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(result.current).toBe(false);
    visibility.mockRestore();
  });
});
