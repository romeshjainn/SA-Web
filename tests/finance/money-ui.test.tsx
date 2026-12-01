// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { generateVaultKey } from "@/lib/crypto/keys";
import type { BankAccount } from "@/lib/types";
import { account } from "../relations/fixtures";
import { createFakeEngine, createFakeServices, encryptedRow, USER_ID, type FakeEngine } from "../store/fake-engine";

vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({}) }));
vi.mock("@/lib/vault/session-provider", () => ({
  useVaultSession: () => ({ status: "unlocked", userId: USER_ID, getVaultKey: () => null, lock: () => undefined, onLock: () => () => undefined }),
}));
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), toast) }));

const { VaultStoreProvider, useVault } = await import("@/lib/vault-store");
const { MoneyOverviewView } = await import("@/components/money/money-overview-view");
const { InvestmentsWalletsView } = await import("@/components/money/investments-wallets-view");

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const valueSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
const probe: { vault?: ReturnType<typeof useVault> } = {};
const vault = () => probe.vault!;

let container: HTMLDivElement;
let root: Root;
let engine: FakeEngine;

beforeEach(() => {
  toast.success.mockClear();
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
  window.HTMLElement.prototype.hasPointerCapture ??= () => false;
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
  document.body.innerHTML = "";
});

function Probe({ onVault }: { onVault: (value: ReturnType<typeof useVault>) => void }) {
  onVault(useVault());
  return null;
}

async function render(view: React.ReactNode, accounts: BankAccount[] = []) {
  const key = await generateVaultKey();
  engine = createFakeEngine([
    await encryptedRow(key, "preferences", { maskByDefault: false }, { id: "preferences" }),
    ...(await Promise.all(accounts.map((item) => encryptedRow(key, "bankAccounts", item as unknown as Record<string, unknown>)))),
  ]);
  const deps = { userId: USER_ID, getVaultKey: () => key, createEngine: () => engine, createServices: () => createFakeServices() };
  await act(async () => {
    root.render(
      <VaultStoreProvider deps={deps}>
        <Probe onVault={(value) => void (probe.vault = value)} />
        {view}
      </VaultStoreProvider>
    );
  });
  await act(async () => {
    await vi.waitFor(() => {
      expect(vault().bankAccounts).toHaveLength(accounts.length);
      expect(vault().preferences.maskByDefault).toBe(false);
    });
  });
}

function button(name: string, from: ParentNode = document) {
  const found = [...from.querySelectorAll<HTMLElement>("button, [role=menuitem]")].find(
    (el) => (el.getAttribute("aria-label") ?? el.textContent ?? "").trim() === name
  );
  if (!found) throw new Error(`No button "${name}"`);
  return found;
}

const click = (el: HTMLElement) => act(async () => el.click());

async function type(id: string, value: string) {
  await act(async () => {
    const field = document.getElementById(id) as HTMLInputElement;
    valueSetter.call(field, value);
    field.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

const submit = (formId: string) => act(async () => (document.getElementById(formId) as HTMLFormElement).requestSubmit());

const press = (el: HTMLElement) =>
  act(async () => {
    el.focus();
    el.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  });

async function choose(triggerId: string, option: string) {
  await press(document.getElementById(triggerId)!);
  const item = [...document.querySelectorAll<HTMLElement>("[role=option]")].find((el) => el.textContent?.trim() === option);
  if (!item) throw new Error(`No option "${option}"`);
  await press(item);
}

const total = () => container.querySelector('[aria-label="Total money"]')!.textContent;

describe("total money overview", () => {
  it("adds, edits, deletes and restores an item, updating the total each time", async () => {
    await render(<MoneyOverviewView />, [account("a1", { balance: 1000 })]);
    expect(total()).toContain("₹1,000");

    await click(button("Add"));
    await click(button("Stock"));
    await type("holding-name", "Infosys");
    await type("holding-amount", "2500.50");
    await submit("holding-form");
    expect(vault().holdings).toMatchObject([{ kind: "stock", name: "Infosys", amount: 2500.5 }]);
    expect(total()).toContain("₹3,500.5");
    expect(container.querySelector("#investments")!.textContent).toContain("Infosys");

    await click(container.querySelector<HTMLElement>("#investments li button")!);
    await type("holding-amount", "3,000");
    await submit("holding-form");
    expect(vault().holdings).toHaveLength(1);
    expect(total()).toContain("₹4,000");

    await press(button("Actions for Infosys"));
    await click(button("Delete"));
    await click(button("Delete", document.querySelector("[role=alertdialog]")!));
    expect(total()).toContain("₹1,000");

    const undo = toast.success.mock.lastCall![1].action.onClick as () => void;
    await act(async () => undo());
    expect(total()).toContain("₹4,000");
    await act(async () => {
      await vi.waitFor(() => expect(engine.enqueued.filter((change) => change.collection === "holdings")).toHaveLength(4));
    });
    expect(JSON.stringify(engine.enqueued)).not.toContain("Infosys");
  });

  it("requires a name and an amount, and nothing else", async () => {
    await render(<MoneyOverviewView />);
    await click(button("Add to Investments"));
    expect(document.querySelectorAll("#holding-form input")).toHaveLength(2);
    await submit("holding-form");
    expect(document.getElementById("holding-name-error")?.textContent).toBe("Enter a name");
    expect(document.getElementById("holding-amount-error")?.textContent).toBe("Enter an amount");
    expect(vault().holdings).toEqual([]);
  });

  it("edits a bank balance in place and follows bank account deletion", async () => {
    await render(<MoneyOverviewView />, [account("a1", { balance: 1000, holder: "Asha Rao" })]);
    await click(container.querySelector<HTMLElement>("#bank li button")!);
    await type("bank-balance-amount", "1500");
    await submit("bank-balance-form");
    expect(total()).toContain("₹1,500");
    expect(vault().bankAccounts[0]).toMatchObject({ balance: 1500, holder: "Asha Rao" });
    await act(async () => void vault().actions.remove("bankAccounts", "a1"));
    expect(total()).toContain("₹0");
  });

  it("moves bank money to cash without changing the total", async () => {
    await render(<MoneyOverviewView />, [account("a1", { balance: 1000, nickname: "Salary" })]);
    const bank = container.querySelector("#bank li .truncate")!.textContent!;
    await click(button("Move money"));
    await choose("move-from", bank);
    await choose("move-to", "Cash");
    await type("move-amount", "1000.01");
    await submit("move-money-form");
    expect(document.getElementById("move-amount-error")?.textContent).toContain("doesn't have that much");
    expect(vault().holdings).toEqual([]);

    await type("move-amount", "250.25");
    await submit("move-money-form");
    expect(vault().bankAccounts[0].balance).toBe(749.75);
    expect(vault().holdings).toEqual([{ id: "cash", kind: "cash", name: "Cash", amount: 250.25 }]);
    expect(total()).toContain("₹1,000");
  });
});

describe("investments and wallets", () => {
  it("keeps cash as one amount", async () => {
    await render(<InvestmentsWalletsView />);
    await click(button("Add money"));
    await click(button("Cash"));
    expect(document.getElementById("holding-name")).toBeNull();
    await type("holding-amount", "500");
    await submit("holding-form");
    expect(vault().holdings).toEqual([{ id: "cash", kind: "cash", name: "Cash", amount: 500 }]);

    expect(container.querySelector('[aria-label="Add cash"]')).toBeNull();
    await click(button("Add"));
    expect(() => button("Cash", document.querySelector("#holding-form")!)).toThrow();
  });

  it("opens the add form from a quick add link", async () => {
    await render(<InvestmentsWalletsView startAdding />);
    expect(document.getElementById("holding-form")).not.toBeNull();
  });
});
