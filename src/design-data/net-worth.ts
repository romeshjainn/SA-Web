/**
 * Synthetic net-worth data for the Money screen. All values are fake.
 * Banks, wallets and investments are summed from their own records, so every figure on Money
 * agrees. Only things with no section of their own (a vehicle's resale value, loans, card dues,
 * adjustments) are listed here.
 */
import { BANK_ACCOUNTS } from "./banks";
import { HOLDINGS } from "./investments";
import { WALLETS } from "./wallets";

export type NwSide = "asset" | "liability";
export type NwCategoryId = "banks" | "wallets" | "investments" | "other-assets" | "cards" | "loans" | "adjustments";

export interface NwCategory {
  id: NwCategoryId;
  side: NwSide;
  label: string;
}

export const NW_CATEGORIES: NwCategory[] = [
  { id: "banks", side: "asset", label: "Banks" },
  { id: "wallets", side: "asset", label: "Wallets" },
  { id: "investments", side: "asset", label: "Investments" },
  { id: "other-assets", side: "asset", label: "Other assets" },
  { id: "cards", side: "liability", label: "Credit card dues" },
  { id: "loans", side: "liability", label: "Loans" },
  { id: "adjustments", side: "liability", label: "Other money owed" },
];

/** A manual entry for something that has no section of its own. Amount is always positive. */
export interface NwItem {
  id: string;
  category: Extract<NwCategoryId, "other-assets" | "cards" | "loans" | "adjustments">;
  name: string;
  amount: number;
  asOf: string;
  included: boolean;
}

export const NW_ITEMS: NwItem[] = [
  { id: "o1", category: "other-assets", name: "2021 hatchback (resale value)", amount: 420_000, asOf: "2026-09-01", included: true },
  { id: "k1", category: "cards", name: "Northwind Visa •••• 0002", amount: 38_420, asOf: "2026-11-25", included: true },
  { id: "k2", category: "cards", name: "Example Mastercard •••• 4444", amount: 12_760, asOf: "2026-11-23", included: true },
  { id: "l1", category: "loans", name: "Car loan, Example Bank", amount: 214_000, asOf: "2026-11-05", included: true },
  { id: "l2", category: "loans", name: "Education loan, Northwind Bank", amount: 365_500, asOf: "2026-11-01", included: true },
  { id: "a1", category: "adjustments", name: "Owed to a friend", amount: 15_000, asOf: "2026-11-18", included: true },
];

const sum = (values: number[]) => values.reduce((s, v) => s + v, 0);

/** Totals per category, from the source records. */
export function netWorthTotals(): Record<NwCategoryId, number> {
  const manual = (id: NwItem["category"]) => sum(NW_ITEMS.filter((i) => i.category === id && i.included).map((i) => i.amount));
  return {
    banks: sum(BANK_ACCOUNTS.filter((a) => !a.closed).map((a) => a.balance)),
    wallets: sum(WALLETS.map((w) => w.balance)),
    investments: sum(HOLDINGS.filter((h) => h.includeInNetWorth).map((h) => h.current)),
    "other-assets": manual("other-assets"),
    cards: manual("cards"),
    loans: manual("loans"),
    adjustments: manual("adjustments"),
  };
}

export function netWorthSummary(): { owned: number; owed: number; net: number } {
  const t = netWorthTotals();
  const owned = sum(NW_CATEGORIES.filter((c) => c.side === "asset").map((c) => t[c.id]));
  const owed = sum(NW_CATEGORIES.filter((c) => c.side === "liability").map((c) => t[c.id]));
  return { owned, owed, net: owned - owed };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WOBBLE = [0, 1.2, -0.8, 0.6, 1.5, -1.9, 0.4, 0.9, -0.3, 1.1, -0.6, 0.2];

/** 12 month-end figures, Dec 2025 to Nov 2026, ending at today's net worth. */
export const NW_TREND: { label: string; value: number }[] = (() => {
  const end = Math.round(netWorthSummary().net);
  const start = Math.round(end * 0.88);
  return Array.from({ length: 12 }, (_, i) => {
    const monthIndex = (11 + i) % 12;
    const base = start + ((end - start) * i) / 11;
    const value = i === 11 ? end : Math.round(base * (1 + (WOBBLE[i] ?? 0) / 100));
    return { label: MONTHS[monthIndex] ?? "", value };
  });
})();
