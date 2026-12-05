import { act, render, renderHook, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe, toHaveNoViolations } from "jest-axe";
import { InstallPrompt } from "@/pwa/InstallPrompt";
import { PwaClient } from "@/pwa/PwaClient";
import { INSTALL_DISMISSED_KEY, resetInstallDismissedForTests } from "@/pwa/install-dismissal";
import { resetServiceWorkerRegistrationForTests } from "@/pwa/register";
import { detectIosSafari, useInstallPrompt } from "@/pwa/use-install-prompt";
import { useServiceWorkerUpdate } from "@/pwa/use-service-worker-update";

const IPHONE_SAFARI =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const IPHONE_CHROME =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0 Mobile/15E148 Safari/604.1";
const IPAD_DESKTOP_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15";
const ANDROID_CHROME =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36";

expect.extend(toHaveNoViolations);

let standalone = false;
let userAgent = ANDROID_CHROME;

beforeAll(() => {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: (query: string) => ({
      matches: query === "(display-mode: standalone)" ? standalone : false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
  Object.defineProperty(navigator, "userAgent", { configurable: true, get: () => userAgent });
});

beforeEach(() => {
  standalone = false;
  userAgent = ANDROID_CHROME;
  window.localStorage.clear();
  resetInstallDismissedForTests();
});

function fireBeforeInstallPrompt(outcome: "accepted" | "dismissed" = "accepted") {
  const event = new Event("beforeinstallprompt", { cancelable: true });
  const prompt = jest.fn(async () => undefined);
  Object.assign(event, { prompt, userChoice: Promise.resolve({ outcome, platform: "web" }) });
  act(() => {
    window.dispatchEvent(event);
  });
  return { event, prompt };
}

describe("detectIosSafari", () => {
  it.each([
    [IPHONE_SAFARI, 5, true],
    [IPHONE_CHROME, 5, false],
    [IPAD_DESKTOP_UA, 5, true],
    [IPAD_DESKTOP_UA, 0, false], // real Mac
    [ANDROID_CHROME, 5, false],
  ])("%#", (ua, touch, expected) => {
    expect(detectIosSafari(ua, touch)).toBe(expected);
  });
});

describe("useInstallPrompt", () => {
  it("captures beforeinstallprompt, prevents the default infobar, and prompts once", async () => {
    const { result } = renderHook(() => useInstallPrompt());
    expect(result.current.canPrompt).toBe(false);
    await expect(result.current.promptInstall()).resolves.toBe("unavailable");

    const { event, prompt } = fireBeforeInstallPrompt("accepted");
    expect(event.defaultPrevented).toBe(true);
    expect(result.current.canPrompt).toBe(true);

    let outcome: string | undefined;
    await act(async () => {
      outcome = await result.current.promptInstall();
    });
    expect(prompt).toHaveBeenCalledTimes(1);
    expect(outcome).toBe("accepted");
    expect(result.current.canPrompt).toBe(false);
  });

  it("clears the prompt on appinstalled and reports standalone mode", () => {
    const { result } = renderHook(() => useInstallPrompt());
    fireBeforeInstallPrompt();
    act(() => {
      window.dispatchEvent(new Event("appinstalled"));
    });
    expect(result.current.canPrompt).toBe(false);

    standalone = true;
    const { result: installed } = renderHook(() => useInstallPrompt());
    expect(installed.current.isStandalone).toBe(true);
  });
});

describe("InstallPrompt", () => {
  it("renders nothing until the browser offers installation", () => {
    const { container } = render(<InstallPrompt />);
    expect(container).toBeEmptyDOMElement();
  });

  it("offers Install on Chromium and is accessible", async () => {
    const { container } = render(<InstallPrompt />);
    const { prompt } = fireBeforeInstallPrompt("accepted");
    expect(screen.getByRole("region", { name: "Install Personal Vault" })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();

    await userEvent.click(screen.getByRole("button", { name: "Install" }));
    expect(prompt).toHaveBeenCalled();
    await waitFor(() => expect(container).toBeEmptyDOMElement());
    expect(window.localStorage.getItem(INSTALL_DISMISSED_KEY)).toBeNull();
  });

  it("remembers 'Not now' in localStorage", async () => {
    const { container, unmount } = render(<InstallPrompt />);
    fireBeforeInstallPrompt();
    await userEvent.click(screen.getByRole("button", { name: "Not now" }));
    expect(container).toBeEmptyDOMElement();
    expect(window.localStorage.getItem(INSTALL_DISMISSED_KEY)).toBe("1");
    unmount();

    resetInstallDismissedForTests();
    const again = render(<InstallPrompt />);
    fireBeforeInstallPrompt();
    expect(again.container).toBeEmptyDOMElement();
  });

  it("shows Add to Home Screen guidance on iOS Safari", async () => {
    userAgent = IPHONE_SAFARI;
    const { container } = render(<InstallPrompt />);
    expect(screen.getByText(/Add to Home Screen/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Install" })).not.toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("is hidden when running as an installed app", () => {
    standalone = true;
    userAgent = IPHONE_SAFARI;
    const { container } = render(<InstallPrompt />);
    expect(container).toBeEmptyDOMElement();
  });
});

/** Fake ServiceWorkerContainer/Registration to drive the update flow. */
function installServiceWorkerFake({ controlled }: { controlled: boolean }) {
  const regListeners = new Map<string, () => void>();
  const containerListeners = new Map<string, () => void>();
  const workerListeners = new Map<string, () => void>();
  const newWorker = {
    state: "installing",
    postMessage: jest.fn(),
    addEventListener: (t: string, fn: () => void) => workerListeners.set(t, fn),
  };
  const registration = {
    waiting: null as unknown,
    installing: null as unknown,
    addEventListener: (t: string, fn: () => void) => regListeners.set(t, fn),
    removeEventListener: (t: string) => regListeners.delete(t),
  };
  const register = jest.fn(async () => registration);
  Object.defineProperty(navigator, "serviceWorker", {
    configurable: true,
    value: {
      register,
      controller: controlled ? {} : null,
      addEventListener: (t: string, fn: () => void) => containerListeners.set(t, fn),
    },
  });
  const shipUpdate = () => {
    registration.installing = newWorker;
    act(() => regListeners.get("updatefound")?.());
    newWorker.state = "installed";
    registration.waiting = newWorker;
    act(() => workerListeners.get("statechange")?.());
  };
  return { register, newWorker, shipUpdate, containerListeners };
}

describe("useServiceWorkerUpdate / PwaClient", () => {
  beforeEach(() => {
    process.env.NEXT_PUBLIC_PV_SW_DEV = "1";
    resetServiceWorkerRegistrationForTests();
  });
  afterEach(() => {
    delete process.env.NEXT_PUBLIC_PV_SW_DEV;
  });

  it("registers /sw.js with scope / and updateViaCache none", async () => {
    const { register } = installServiceWorkerFake({ controlled: false });
    renderHook(() => useServiceWorkerUpdate());
    await waitFor(() =>
      expect(register).toHaveBeenCalledWith("/sw.js", { scope: "/", updateViaCache: "none" }),
    );
  });

  it("does not announce the first install as an update", async () => {
    const { register, shipUpdate } = installServiceWorkerFake({ controlled: false });
    const { result } = renderHook(() => useServiceWorkerUpdate());
    await waitFor(() => expect(register).toHaveBeenCalled());
    await act(async () => {});
    shipUpdate();
    expect(result.current.updateAvailable).toBe(false);
  });

  it("does not register when disabled (non-production without opt-in)", async () => {
    delete process.env.NEXT_PUBLIC_PV_SW_DEV;
    const { register } = installServiceWorkerFake({ controlled: false });
    renderHook(() => useServiceWorkerUpdate());
    await act(async () => {});
    expect(register).not.toHaveBeenCalled();
  });

  it("shows the banner for a waiting worker and posts SKIP_WAITING on Update", async () => {
    const { register, shipUpdate, newWorker, containerListeners } = installServiceWorkerFake({
      controlled: true,
    });
    const { container } = render(<PwaClient />);
    await waitFor(() => expect(register).toHaveBeenCalled());
    await act(async () => {});
    expect(screen.queryByRole("button", { name: "Update" })).not.toBeInTheDocument();

    shipUpdate();
    expect(screen.getByText(/new version/)).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();

    await userEvent.click(screen.getByRole("button", { name: "Update" }));
    expect(newWorker.postMessage).toHaveBeenCalledWith({ type: "SKIP_WAITING" });
    expect(containerListeners.has("controllerchange")).toBe(true);
  });

  it("'Later' hides the banner without activating the worker", async () => {
    const { register, shipUpdate, newWorker } = installServiceWorkerFake({ controlled: true });
    render(<PwaClient />);
    await waitFor(() => expect(register).toHaveBeenCalled());
    await act(async () => {});
    shipUpdate();
    await userEvent.click(screen.getByRole("button", { name: "Later" }));
    expect(screen.queryByText(/new version/)).not.toBeInTheDocument();
    expect(newWorker.postMessage).not.toHaveBeenCalled();
  });
});
