import type { LucideIcon } from "lucide-react";
import { Banknote, ChartPie, Landmark, TrendingUp, Wallet } from "lucide-react";
import type { BankAccount, Holding, HoldingKind } from "@/lib/types";
import type { VaultState } from "@/lib/vault-store";
import { bankNameOf } from "@/lib/banks";
import { accountLabel } from "@/lib/selectors";

export type MoneyState = Pick<VaultState, "bankAccounts" | "holdings">;

export type MoneyEntry = {
  id: string;
  title: string;
  subtitle: string;
  amount?: number;
  source: { type: "bank"; account: BankAccount } | { type: "holding"; holding: Holding };
};

export type MoneyCategoryId = "bank" | "wallets" | "cash" | "investments";

export type MoneyCategory = {
  id: MoneyCategoryId;
  label: string;
  icon: LucideIcon;
  tint: string;
  kinds: HoldingKind[];
  entries: MoneyEntry[];
  total: number;
};

type HoldingKindMeta = {
  label: string;
  plural: string;
  amountLabel: string;
  placeholder: string;
  icon: LucideIcon;
  tint: string;
};

export const CASH_ID = "cash";
export const HOLDING_NAME_MAX = 60;

export const HOLDING_KINDS: HoldingKind[] = ["wallet", "cash", "mutual-fund", "stock"];

export const holdingKinds: Record<HoldingKind, HoldingKindMeta> = {
  wallet: { label: "Wallet", plural: "Wallets", amountLabel: "Balance", placeholder: "Wallet name", icon: Wallet, tint: "text-cat-contact" },
  cash: { label: "Cash", plural: "Cash", amountLabel: "Current amount", placeholder: "", icon: Banknote, tint: "text-cat-vehicle" },
  "mutual-fund": {
    label: "Mutual fund",
    plural: "Mutual Funds",
    amountLabel: "Current value",
    placeholder: "Fund name",
    icon: ChartPie,
    tint: "text-cat-card",
  },
  stock: { label: "Stock", plural: "Stocks", amountLabel: "Current value", placeholder: "Company name", icon: TrendingUp, tint: "text-cat-identity" },
};

const toPaise = (amount: number) => Math.round(amount * 100);

export function sumMoney(amounts: (number | undefined)[]) {
  return amounts.reduce<number>((sum, amount) => sum + toPaise(amount ?? 0), 0) / 100;
}

export function entriesTotal(entries: MoneyEntry[]) {
  return sumMoney(entries.map((entry) => entry.amount));
}

export function holdingEntry(holding: Holding): MoneyEntry {
  return {
    id: holding.id,
    title: holding.name,
    subtitle: holding.kind === "cash" ? "In hand" : holdingKinds[holding.kind].label,
    amount: holding.amount,
    source: { type: "holding", holding },
  };
}

function bankEntry(account: BankAccount): MoneyEntry {
  return {
    id: account.id,
    title: accountLabel(account),
    subtitle: account.nickname ? bankNameOf(account.bank, account.bankName) : `${account.type} account`,
    amount: account.balance,
    source: { type: "bank", account },
  };
}

export function holdingEntries({ holdings }: Pick<MoneyState, "holdings">, kinds: HoldingKind[]) {
  return kinds.flatMap((kind) => holdings.filter((holding) => holding.kind === kind)).map(holdingEntry);
}

export function getMoneyCategories(state: MoneyState): MoneyCategory[] {
  const category = (id: MoneyCategoryId, label: string, icon: LucideIcon, tint: string, kinds: HoldingKind[]): MoneyCategory => {
    const entries = id === "bank" ? state.bankAccounts.map(bankEntry) : holdingEntries(state, kinds);
    return { id, label, icon, tint, kinds, entries, total: entriesTotal(entries) };
  };

  return [
    category("bank", "Bank", Landmark, "text-cat-bank", []),
    category("wallets", "Wallets", holdingKinds.wallet.icon, holdingKinds.wallet.tint, ["wallet"]),
    category("cash", "Cash", holdingKinds.cash.icon, holdingKinds.cash.tint, ["cash"]),
    category("investments", "Investments", TrendingUp, "text-cat-card", ["mutual-fund", "stock"]),
  ];
}

export function getTotalMoney(categories: MoneyCategory[]) {
  return sumMoney(categories.map((category) => category.total));
}

export function getMoveTargets(state: MoneyState): MoneyEntry[] {
  const entries = getMoneyCategories(state).flatMap((category) => category.entries);
  if (entries.some((entry) => entry.id === CASH_ID)) return entries;
  return [...entries, holdingEntry({ id: CASH_ID, kind: "cash", name: "Cash", amount: 0 })];
}

export function getMoveSources(state: MoneyState): MoneyEntry[] {
  return getMoveTargets(state).filter((entry) => (entry.amount ?? 0) > 0);
}

export function canMove(from: MoneyEntry, amount: number) {
  return toPaise(amount) > 0 && toPaise(amount) <= toPaise(from.amount ?? 0);
}
