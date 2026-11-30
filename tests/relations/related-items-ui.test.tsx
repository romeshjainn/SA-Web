// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { generateVaultKey } from "@/lib/crypto/keys";
import type { ItemRef } from "@/lib/types";
import { createFakeEngine, createFakeServices, encryptedRow, USER_ID } from "../store/fake-engine";
import { account, contact, debitCard, doc, note } from "./fixtures";

const toastMock = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), toastMock) }));
vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ push: () => undefined, replace: () => undefined, refresh: () => undefined, prefetch: () => undefined }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({}) }));
vi.mock("@/lib/vault/session-provider", () => ({
  useVaultSession: () => ({ status: "unlocked", userId: USER_ID, getVaultKey: () => null, lock: () => undefined, onLock: () => () => undefined }),
}));

const { VaultStoreProvider } = await import("@/lib/vault-store");
const { RelatedItemsSection } = await import("@/components/relations/related-items-section");

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  toastMock.success.mockReset();
  toastMock.error.mockReset();
  window.matchMedia = ((query: string) => ({
    matches: true,
    media: query,
    onchange: null,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
    dispatchEvent: () => false,
  })) as typeof window.matchMedia;
  window.HTMLElement.prototype.scrollIntoView ??= () => undefined;
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  document.body.innerHTML = "";
});

const ref = (collection: ItemRef["collection"], id: string): ItemRef => ({ collection, id });

function buttonByText(scope: ParentNode, text: string) {
  const match = [...scope.querySelectorAll("button")].find((button) => button.textContent?.trim() === text);
  if (!match) throw new Error(`No button "${text}"`);
  return match;
}

async function click(element: Element) {
  await act(async () => {
    (element as HTMLElement).click();
  });
}

describe("RelatedItemsSection", () => {
  it("shows explicit and implicit relations grouped, with deep links and unlink only for explicit links", async () => {
    const key = await generateVaultKey();
    const rows = [
      await encryptedRow(key, "bankAccounts", account("a1", { links: [ref("notes", "n1")] })),
      await encryptedRow(key, "debitCards", debitCard("dc1", "a1")),
      await encryptedRow(key, "notes", note("n1", { title: "Branch visit" })),
    ];
    const local = createFakeEngine(rows);
    const deps = { userId: USER_ID, getVaultKey: () => key, createEngine: () => local, createServices: () => createFakeServices() };
    await act(async () => {
      root.render(
        <VaultStoreProvider deps={deps}>
          <RelatedItemsSection item={ref("bankAccounts", "a1")} />
        </VaultStoreProvider>
      );
    });
    await act(async () => {
      await vi.waitFor(() => expect(local.syncCalls).toBe(1));
    });

    const headings = [...container.querySelectorAll("h4")].map((h) => h.textContent);
    expect(headings).toEqual(["Debit cards", "Notes"]);
    const links = [...container.querySelectorAll("a")].map((a) => a.getAttribute("href"));
    expect(links).toEqual(["/debit-cards?id=dc1", "/notes?id=n1"]);
    expect(container.textContent).toContain("Card on this account");
    expect(container.querySelector('[aria-label="Unlink HDFC Bank"]')).toBeNull();
    const unlink = container.querySelector('[aria-label="Unlink Branch visit"]');
    expect(unlink).not.toBeNull();

    await click(unlink!);
    expect(container.textContent).not.toContain("Branch visit");
    expect(toastMock.success).toHaveBeenCalledTimes(1);
    const [message, options] = toastMock.success.mock.calls[0] as [string, { action: { label: string; onClick: () => void } }];
    expect(message).toBe("Unlinked Branch visit");
    expect(options.action.label).toBe("Undo");

    await act(async () => options.action.onClick());
    expect(container.textContent).toContain("Branch visit");
  });

  it("shows an empty state and links items through the picker with search, filters and already-linked state", async () => {
    const key = await generateVaultKey();
    const local = createFakeEngine([
      await encryptedRow(key, "notes", note("n1", { title: "Insurance claim" })),
      await encryptedRow(key, "documents", doc("d1", { title: "Policy copy" })),
      await encryptedRow(key, "documents", doc("d2", { title: "Passport" })),
      await encryptedRow(key, "contacts", contact("c1", { value: "agent@example.com", links: [ref("notes", "n1")] })),
    ]);
    const deps = { userId: USER_ID, getVaultKey: () => key, createEngine: () => local, createServices: () => createFakeServices() };
    await act(async () => {
      root.render(
        <VaultStoreProvider deps={deps}>
          <RelatedItemsSection item={ref("documents", "d1")} />
        </VaultStoreProvider>
      );
    });
    await act(async () => {
      await vi.waitFor(() => expect(local.syncCalls).toBe(1));
    });

    expect(container.textContent).toContain("No related items");
    await click(buttonByText(container, "Link item"));

    const dialog = document.querySelector('[role="dialog"]') as HTMLElement;
    expect(dialog).not.toBeNull();
    const options = () => [...dialog.querySelectorAll('[role="checkbox"]')].map((el) => el.textContent ?? "");
    expect(options().some((text) => text.includes("Policy copy"))).toBe(false);
    expect(options()).toHaveLength(3);

    await click(buttonByText(dialog, "Link items"));
    expect(dialog.querySelector('[role="alert"]')?.textContent).toBe("Select at least one item to link.");

    const search = dialog.querySelector('input[type="search"]') as HTMLInputElement;
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
      setter.call(search, "zzz");
      search.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(dialog.textContent).toContain("No matches for “zzz”");
    await click(buttonByText(dialog, "Clear filters"));
    expect(options()).toHaveLength(3);

    await click(buttonByText(dialog, "Notes"));
    expect(options()).toHaveLength(1);
    await click(buttonByText(dialog, "All"));

    const passport = [...dialog.querySelectorAll('[role="checkbox"]')].find((el) => el.textContent?.includes("Passport")) as HTMLElement;
    const claim = [...dialog.querySelectorAll('[role="checkbox"]')].find((el) => el.textContent?.includes("Insurance claim")) as HTMLElement;
    await click(passport);
    await click(claim);
    expect(passport.getAttribute("aria-checked")).toBe("true");
    await click(buttonByText(dialog, "Link 2 items"));

    expect(toastMock.success).toHaveBeenCalledWith("Linked 2 items");
    const hrefs = [...container.querySelectorAll("a")].map((a) => a.getAttribute("href"));
    expect(hrefs).toEqual(["/documents?id=d2", "/notes?id=n1"]);

    await click(buttonByText(container, "Link item"));
    const reopened = document.querySelector('[role="dialog"]') as HTMLElement;
    const linked = [...reopened.querySelectorAll('[role="checkbox"]')].find((el) => el.textContent?.includes("Passport")) as HTMLElement;
    expect(linked.getAttribute("aria-disabled")).toBe("true");
    expect(linked.textContent).toContain("Linked");
  });
});
