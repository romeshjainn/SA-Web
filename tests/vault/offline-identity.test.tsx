// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMemoryRepo, USER_ID } from "./fixtures";

type Listener = (event: string, session: { user: { id: string } } | null) => void;
const auth = vi.hoisted(() => ({
  result: { data: { session: null as { user: { id: string } } | null }, error: null as unknown },
  listener: null as null | ((event: string, session: { user: { id: string } } | null) => void),
}));

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    auth: {
      getSession: async () => auth.result,
      onAuthStateChange: (listener: Listener) => {
        auth.listener = listener;
        return { data: { subscription: { unsubscribe: () => undefined } } };
      },
    },
  }),
}));

const { VaultSessionProvider, useVaultSession } = await import("@/lib/vault/session-provider");

function Probe() {
  const session = useVaultSession();
  return <p>{`${session.userId}|${session.loadError}`}</p>;
}

let root: Root;
let container: HTMLDivElement;

async function render() {
  await act(async () =>
    root.render(
      <VaultSessionProvider repo={createMemoryRepo()} cache={null}>
        <Probe />
      </VaultSessionProvider>,
    ),
  );
  await act(async () => auth.listener?.("INITIAL_SESSION", auth.result.data.session));
  return container.textContent ?? "";
}

function setOnline(value: boolean) {
  Object.defineProperty(navigator, "onLine", { configurable: true, value });
}

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  localStorage.clear();
  localStorage.setItem("vault:offline-enabled", "1");
  localStorage.setItem("vault:offline-user", USER_ID);
  auth.result = { data: { session: null }, error: null };
  setOnline(true);
  container = document.createElement("div");
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  setOnline(true);
});

describe("account without a usable login", () => {
  it("keeps the account when the device is offline", async () => {
    setOnline(false);
    expect(await render()).toContain(USER_ID);
  });

  it("keeps the account when the login server can't be reached", async () => {
    auth.result.error = { name: "AuthRetryableFetchError" };
    expect(await render()).toContain(USER_ID);
  });

  it("stops waiting for a login server that never answers", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      auth.result = new Promise(() => undefined) as never;
      await act(async () =>
        root.render(
          <VaultSessionProvider repo={createMemoryRepo()} cache={null}>
            <Probe />
          </VaultSessionProvider>,
        ),
      );
      expect(container.textContent).toBe("null|null");
      await act(async () => vi.advanceTimersByTime(3_000));
      expect(container.textContent).toContain(USER_ID);
    } finally {
      vi.useRealTimers();
    }
  });

  it("signs out when the server answers that there is no session", async () => {
    auth.result.error = { name: "AuthApiError", status: 400 };
    expect(await render()).toBe("null|signed_out");
  });

  it("never uses the remembered account while offline mode is off", async () => {
    localStorage.removeItem("vault:offline-enabled");
    setOnline(false);
    expect(await render()).toBe("null|signed_out");
  });

  it("remembers the account after sign-in and forgets it on sign-out", async () => {
    localStorage.removeItem("vault:offline-user");
    auth.result.data.session = { user: { id: USER_ID } };
    await render();
    expect(localStorage.getItem("vault:offline-user")).toBe(USER_ID);
    await act(async () => auth.listener?.("SIGNED_OUT", null));
    expect(localStorage.getItem("vault:offline-user")).toBeNull();
  });
});
