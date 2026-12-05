/** Synthetic wallet data for the design-first build (ADR-0006). Not real accounts. */

export type WalletKind = "app" | "cash" | "gift-card";

export const WALLET_KIND_LABEL: Record<WalletKind, string> = {
  app: "UPI and app wallets",
  cash: "Cash",
  "gift-card": "Gift cards and vouchers",
};

export interface Wallet {
  id: string;
  kind: WalletKind;
  /** Provider or store, e.g. "Example Pay" or "Example Books". */
  name: string;
  /** Optional label you gave it, e.g. "Home safe". */
  label?: string;
  balance: number;
  /** Phone or login it is tied to (app wallets). */
  linkedTo?: string;
  /** Card or voucher code (gift cards); masked by default in the UI. */
  code?: string;
  /** ISO date (gift cards). */
  expiresOn?: string;
  updatedDaysAgo: number;
  notes?: string;
}

export const WALLETS: Wallet[] = [
  { id: "w-example-pay", kind: "app", name: "Example Pay", balance: 2_340, linkedTo: "+91 90000 00001", updatedDaysAgo: 3 },
  { id: "w-northwind-wallet", kind: "app", name: "Northwind Wallet", balance: 860, linkedTo: "+91 90000 00001", updatedDaysAgo: 21 },
  { id: "w-cash-home", kind: "cash", name: "Cash", label: "Home safe", balance: 25_000, updatedDaysAgo: 40 },
  { id: "w-cash-purse", kind: "cash", name: "Cash", label: "Wallet", balance: 3_200, updatedDaysAgo: 2 },
  {
    id: "w-gift-books",
    kind: "gift-card",
    name: "Example Books",
    balance: 1_500,
    code: "EXBK-4000-0000-0002",
    expiresOn: "2027-03-31",
    updatedDaysAgo: 60,
  },
  {
    id: "w-gift-mart",
    kind: "gift-card",
    name: "Example Mart",
    balance: 750,
    code: "EXMT-1234-5678",
    expiresOn: "2026-12-20",
    updatedDaysAgo: 12,
    notes: "Birthday voucher",
  },
];

export const findWallet = (id: string): Wallet | undefined => WALLETS.find((w) => w.id === id);
