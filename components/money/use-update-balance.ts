"use client";

import { useEffect, useRef } from "react";
import { toast } from "sonner";
import {
  sameAmount,
  undoBankBalance,
  undoHoldingAmount,
  undoOutstanding,
  withBankBalance,
  withHoldingAmount,
  withOutstanding,
} from "@/lib/balances";
import { nowIso } from "@/lib/format";
import type { MoneyEntry, MoneySource } from "@/lib/money";
import { byId } from "@/lib/selectors";
import { useVault } from "@/lib/vault-store";

export function useUpdateBalance() {
  const vault = useVault();
  const { bankAccounts, holdings, creditCards, actions } = vault;
  const latest = useRef(vault);
  const toastId = useRef<string | undefined>(undefined);

  useEffect(() => {
    latest.current = vault;
  });

  useEffect(
    () => () => {
      if (toastId.current) toast.dismiss(toastId.current);
    },
    []
  );

  function currentAmount(source: MoneySource) {
    if (source.type === "bank") return byId(latest.current.bankAccounts, source.account.id)?.balance;
    if (source.type === "card") return byId(latest.current.creditCards, source.card.id)?.outstanding;
    return byId(latest.current.holdings, source.holding.id)?.amount;
  }

  function restore(source: MoneySource) {
    if (source.type === "bank") {
      const current = byId(latest.current.bankAccounts, source.account.id);
      if (current) actions.save("bankAccounts", undoBankBalance(current, source.account));
    } else if (source.type === "card") {
      const current = byId(latest.current.creditCards, source.card.id);
      if (current) actions.save("creditCards", undoOutstanding(current, source.card));
    } else {
      const current = byId(latest.current.holdings, source.holding.id);
      if (current) actions.save("holdings", undoHoldingAmount(current, source.holding));
    }
  }

  function undoChanges(changes: { source: MoneySource; amount: number }[]) {
    if (changes.some(({ source, amount }) => !sameAmount(currentAmount(source), amount))) {
      toast.error("Can't undo", { description: "A balance has changed since then." });
      return;
    }
    changes.forEach(({ source }) => restore(source));
  }

  function setBalance({ source }: MoneyEntry, amount: number) {
    if (source.type === "bank") {
      actions.save("bankAccounts", withBankBalance(byId(bankAccounts, source.account.id) ?? source.account, amount));
    } else if (source.type === "card") {
      actions.save("creditCards", withOutstanding(byId(creditCards, source.card.id) ?? source.card, amount));
    } else {
      const saved = byId(holdings, source.holding.id);
      actions.save("holdings", saved ? withHoldingAmount(saved, amount) : { ...source.holding, amount, balanceUpdatedOn: nowIso() });
    }
  }

  function updateBalance(entry: MoneyEntry, amount: number) {
    setBalance(entry, amount);
    toastId.current = `balance-${entry.id}`;
    toast.success(`${entry.title} updated`, {
      id: toastId.current,
      action: { label: "Undo", onClick: () => undoChanges([{ source: entry.source, amount }]) },
    });
  }

  return { setBalance, updateBalance, restore, undoChanges };
}
