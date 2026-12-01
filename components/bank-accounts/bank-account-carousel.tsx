"use client";

import type { BankAccount } from "@/lib/types";
import { bankNameOf } from "@/lib/banks";
import { lastFour } from "@/lib/format";
import { SelectableStrip } from "@/components/common/selectable-strip";
import { BankAccountCard } from "@/components/bank-accounts/bank-account-card";

type BankAccountCarouselProps = {
  accounts: BankAccount[];
  selectedId: string;
  onSelect: (id: string) => void;
  showBalance: boolean;
  cardCountOf: (account: BankAccount) => number;
};

function labelOf(account: BankAccount) {
  const ending = lastFour(account.accountNumber);
  return [bankNameOf(account.bank, account.bankName), account.nickname, ending && `account ending ${ending}`].filter(Boolean).join(", ");
}

export function BankAccountCarousel({ accounts, selectedId, onSelect, showBalance, cardCountOf }: BankAccountCarouselProps) {
  return (
    <SelectableStrip
      items={accounts}
      selectedId={selectedId}
      onSelect={onSelect}
      getId={(account) => account.id}
      getLabel={labelOf}
      label="Your bank accounts"
      noun="Account"
      renderItem={(account) => <BankAccountCard account={account} showBalance={showBalance} cardCount={cardCountOf(account)} />}
    />
  );
}
