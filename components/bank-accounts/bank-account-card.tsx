import { CreditCard } from "lucide-react";
import { cn } from "@/lib/utils";
import type { BankAccount } from "@/lib/types";
import { banks, bankNameOf } from "@/lib/banks";
import { MASKED_AMOUNT, formatInr, lastFour, plural } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { BankMark } from "@/components/cards/bank-mark";

type BankAccountCardProps = {
  account: BankAccount;
  showBalance: boolean;
  cardCount: number;
};

export function BankAccountCard({ account, showBalance, cardCount }: BankAccountCardProps) {
  return (
    <span className="relative flex flex-col overflow-hidden rounded-xl border bg-card shadow-card">
      <span aria-hidden className={cn("absolute inset-y-0 left-0 w-0.5", banks[account.bank].bar)} />

      <span className="flex items-center gap-3 p-4 pb-3">
        <BankMark bank={account.bank} />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="truncate text-sm font-semibold tracking-tight">{bankNameOf(account.bank, account.bankName)}</span>
            {account.primary && (
              <Badge variant="secondary" className="shrink-0">
                Primary
              </Badge>
            )}
          </span>
          <span className="mt-0.5 block truncate text-xs text-muted-foreground">
            {[account.nickname, account.type].filter(Boolean).join(" · ")}
          </span>
        </span>
      </span>

      <span className="block px-4 pb-3 font-mono text-sm tabular-nums">•••• •••• {lastFour(account.accountNumber)}</span>

      <span className="flex items-end justify-between gap-3 border-t bg-subtle px-4 py-3">
        <span className="min-w-0">
          <span className="block text-xs text-muted-foreground">Available balance</span>
          <span
            key={String(showBalance)}
            className="mt-0.5 block truncate font-mono text-base font-semibold tabular-nums motion-safe:animate-in motion-safe:fade-in motion-safe:duration-150"
          >
            {account.balance === undefined ? "Not added" : showBalance ? formatInr(account.balance) : MASKED_AMOUNT}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
          <CreditCard className="size-3.5" aria-hidden />
          {cardCount === 0 ? "No cards" : plural(cardCount, "card")}
        </span>
      </span>
    </span>
  );
}
