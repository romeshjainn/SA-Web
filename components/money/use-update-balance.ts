"use client";

import { toast } from "sonner";
import { withBankBalance, withHoldingAmount, withOutstanding } from "@/lib/balances";
import { nowIso } from "@/lib/format";
import type { MoneyEntry, MoneySource } from "@/lib/money";
import { byId } from "@/lib/selectors";
import { useVault } from "@/lib/vault-store";

export function useUpdateBalance() {
  const { bankAccounts, holdings, creditCards, actions } = useVault();

  function restore(source: MoneySource) {
    if (source.type === "bank") actions.save("bankAccounts", source.account);
    else if (source.type === "card") actions.save("creditCards", source.card);
    else actions.save("holdings", source.holding);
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
    toast.success(`${entry.title} updated`, {
      id: `balance-${entry.id}`,
      action: { label: "Undo", onClick: () => restore(entry.source) },
    });
  }

  return { setBalance, updateBalance, restore };
}
