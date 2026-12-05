import { act, fireEvent, render, screen } from "@testing-library/react";
import { axe, toHaveNoViolations } from "jest-axe";
import { DirectionSwitcher, ThemeProvider, ThemeToggle, useTheme } from "@/design-system/theme";

expect.extend(toHaveNoViolations);

/* ---------- controllable matchMedia ---------- */
let systemDark = false;
const mqListeners = new Set<() => void>();

function installMatchMedia() {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      media: query,
      get matches() {
        return query.includes("dark") ? systemDark : false;
      },
      addEventListener: (_: string, cb: () => void) => mqListeners.add(cb),
      removeEventListener: (_: string, cb: () => void) => mqListeners.delete(cb),
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }),
  });
}

function setSystemDark(next: boolean) {
  systemDark = next;
  act(() => {
    for (const cb of [...mqListeners]) cb();
  });
}

function Probe() {
  const { preference, resolved } = useTheme();
  return (
    <p data-testid="probe">
      {preference}/{resolved}
    </p>
  );
}

function renderTheme() {
  return render(
    <ThemeProvider>
      <ThemeToggle />
      <Probe />
    </ThemeProvider>,
  );
}

const html = () => document.documentElement;

beforeEach(() => {
  systemDark = false;
  mqListeners.clear();
  installMatchMedia();
  window.localStorage.clear();
  html().removeAttribute("data-theme");
  html().removeAttribute("data-direction");
  html().style.colorScheme = "";
});

describe("ThemeProvider + ThemeToggle", () => {
  it("defaults to system and applies the OS scheme", () => {
    renderTheme();
    expect(screen.getByRole("radio", { name: "System" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByTestId("probe")).toHaveTextContent("system/light");
    expect(html()).toHaveAttribute("data-theme", "light");
    expect(html().style.colorScheme).toBe("light");
  });

  it("persists a manual choice and updates html[data-theme] + color-scheme", () => {
    renderTheme();
    fireEvent.click(screen.getByRole("radio", { name: "Dark" }));
    expect(window.localStorage.getItem("pv-theme")).toBe("dark");
    expect(screen.getByRole("radio", { name: "Dark" })).toHaveAttribute("aria-checked", "true");
    expect(html()).toHaveAttribute("data-theme", "dark");
    expect(html().style.colorScheme).toBe("dark");
  });

  it("reads a stored preference on mount", () => {
    window.localStorage.setItem("pv-theme", "dark");
    renderTheme();
    expect(screen.getByTestId("probe")).toHaveTextContent("dark/dark");
  });

  it("ignores an invalid stored value", () => {
    window.localStorage.setItem("pv-theme", "<script>");
    renderTheme();
    expect(screen.getByTestId("probe")).toHaveTextContent("system/light");
  });

  it("follows OS scheme changes only while on system", () => {
    renderTheme();
    setSystemDark(true);
    expect(html()).toHaveAttribute("data-theme", "dark");
    expect(screen.getByTestId("probe")).toHaveTextContent("system/dark");

    fireEvent.click(screen.getByRole("radio", { name: "Light" }));
    setSystemDark(false);
    setSystemDark(true);
    expect(html()).toHaveAttribute("data-theme", "light");
  });

  it("syncs across tabs via the storage event", () => {
    renderTheme();
    act(() => {
      window.localStorage.setItem("pv-theme", "dark");
      window.dispatchEvent(new StorageEvent("storage", { key: "pv-theme", newValue: "dark" }));
    });
    expect(screen.getByRole("radio", { name: "Dark" })).toHaveAttribute("aria-checked", "true");
    expect(html()).toHaveAttribute("data-theme", "dark");
  });

  it("keeps working when localStorage throws", () => {
    const get = jest.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    const set = jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    try {
      renderTheme();
      expect(screen.getByTestId("probe")).toHaveTextContent("system/light");
      expect(() => fireEvent.click(screen.getByRole("radio", { name: "Dark" }))).not.toThrow();
    } finally {
      get.mockRestore();
      set.mockRestore();
    }
  });

  it("radiogroup: one tab stop, arrows select and wrap, Home/End", () => {
    renderTheme();
    const group = screen.getByRole("radiogroup", { name: "Theme" });
    const radios = screen.getAllByRole("radio");
    expect(radios.map((r) => r.tabIndex)).toEqual([0, -1, -1]);

    radios[0]!.focus();
    fireEvent.keyDown(group, { key: "ArrowRight" });
    expect(screen.getByRole("radio", { name: "Light" })).toHaveAttribute("aria-checked", "true");
    expect(document.activeElement).toBe(screen.getByRole("radio", { name: "Light" }));

    fireEvent.keyDown(group, { key: "End" });
    expect(screen.getByRole("radio", { name: "Dark" })).toHaveFocus();
    fireEvent.keyDown(group, { key: "ArrowRight" });
    expect(screen.getByRole("radio", { name: "System" })).toHaveAttribute("aria-checked", "true");
    fireEvent.keyDown(group, { key: "ArrowLeft" });
    expect(screen.getByRole("radio", { name: "Dark" })).toHaveAttribute("aria-checked", "true");
    fireEvent.keyDown(group, { key: "Home" });
    expect(screen.getByRole("radio", { name: "System" })).toHaveFocus();
  });

  it("icon-only variant keeps accessible names", () => {
    render(
      <ThemeProvider>
        <ThemeToggle iconOnly />
      </ThemeProvider>,
    );
    expect(screen.getByRole("radio", { name: "Light" })).toBeInTheDocument();
  });

  it("has no axe violations", async () => {
    const { container } = renderTheme();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("useTheme outside the provider throws a clear error", () => {
    const spy = jest.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Probe />)).toThrow(/ThemeProvider/);
    spy.mockRestore();
  });
});

describe("DirectionSwitcher", () => {
  const env = process.env as Record<string, string | undefined>;
  const originalEnv = env.NODE_ENV;
  afterEach(() => {
    env.NODE_ENV = originalEnv;
  });

  it("persists pv-direction and sets html[data-direction]", () => {
    render(<DirectionSwitcher />);
    fireEvent.click(screen.getByRole("radio", { name: /Instrument/ }));
    expect(window.localStorage.getItem("pv-direction")).toBe("b");
    expect(html()).toHaveAttribute("data-direction", "b");
  });

  it("renders nothing in production unless forced", () => {
    env.NODE_ENV = "production";
    const { container, rerender } = render(<DirectionSwitcher />);
    expect(container).toBeEmptyDOMElement();
    rerender(<DirectionSwitcher force />);
    expect(screen.getByRole("radiogroup", { name: "Design direction" })).toBeInTheDocument();
  });
});
