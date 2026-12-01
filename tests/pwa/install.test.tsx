// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import manifest from "@/app/manifest";
import { getInstallState, isStandalone, promptInstall, startInstallCapture } from "@/lib/pwa/install";

const toastMock = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast: toastMock }));

const { InstallAppButton } = await import("@/components/offline/install-app-button");

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement;
let root: Root;
let stop: () => void;
let standalone: boolean;

function offerInstall(outcome: "accepted" | "dismissed" = "accepted") {
  const event = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
    prompt: vi.fn(async () => undefined),
    userChoice: Promise.resolve({ outcome }),
  });
  act(() => void window.dispatchEvent(event));
  return event;
}

const button = () => host.querySelector("button");

beforeEach(() => {
  standalone = false;
  vi.stubGlobal("matchMedia", () => ({ matches: standalone, addEventListener: () => {}, removeEventListener: () => {} }));
  stop = startInstallCapture();
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root.render(<InstallAppButton />));
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  stop();
  vi.unstubAllGlobals();
  toastMock.success.mockClear();
  toastMock.error.mockClear();
});

describe("install button", () => {
  it("appears only once the browser offers an install", () => {
    expect(button()).toBeNull();
    const event = offerInstall();
    expect(event.defaultPrevented).toBe(true);
    expect(getInstallState()).toBe("available");
    expect(button()!.textContent).toContain("Install app");
  });

  it("opens the native prompt once and hides after it is accepted", async () => {
    const event = offerInstall("accepted");
    await act(async () => button()!.click());
    expect(event.prompt).toHaveBeenCalledTimes(1);
    expect(toastMock.success).toHaveBeenCalledWith("Installing Vault", expect.any(Object));
    expect(button()).toBeNull();
    expect(await promptInstall()).toBe("unavailable");
  });

  it("stays quiet when the prompt is dismissed and returns when offered again", async () => {
    offerInstall("dismissed");
    await act(async () => button()!.click());
    expect(toastMock.success).not.toHaveBeenCalled();
    expect(toastMock.error).not.toHaveBeenCalled();
    expect(button()).toBeNull();
    offerInstall();
    expect(button()).not.toBeNull();
  });

  it("hides when the app is installed", () => {
    offerInstall();
    act(() => void window.dispatchEvent(new Event("appinstalled")));
    expect(getInstallState()).toBe("installed");
    expect(button()).toBeNull();
  });

  it("hides in standalone mode even if a prompt was captured", () => {
    standalone = true;
    offerInstall();
    expect(isStandalone()).toBe(true);
    expect(getInstallState()).toBe("installed");
    expect(button()).toBeNull();
  });
});

describe("manifest", () => {
  it("meets Chrome's install requirements", () => {
    const value = manifest();
    expect(value).toMatchObject({ name: "Vault", short_name: "Vault", start_url: "/", scope: "/", display: "standalone", prefer_related_applications: false });
    for (const purpose of ["any", "maskable"]) {
      for (const sizes of ["192x192", "512x512"]) {
        expect(value.icons).toContainEqual(expect.objectContaining({ purpose, sizes, type: "image/png" }));
      }
    }
  });
});
