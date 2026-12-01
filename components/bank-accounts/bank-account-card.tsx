import { CreditCard } from "lucide-react";
import { cn } from "@/lib/utils";
import type { BankAccount } from "@/lib/types";
import { bankFace, bankInitials, bankNameOf } from "@/lib/banks";
import { MASKED_AMOUNT, formatInr, lastFour, plural } from "@/lib/format";

type BankAccountCardProps = {
  account: BankAccount;
  showBalance: boolean;
  cardCount: number;
};

export function BankAccountCard({ account, showBalance, cardCount }: BankAccountCardProps) {
  return (
    <span
      className={cn(
        "relative isolate flex h-48 flex-col justify-between overflow-hidden rounded-2xl p-5 text-face-foreground shadow-card ring-1 ring-face-foreground/10 select-none ring-inset",
        bankFace(account.bank, account.bankName)
      )}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-br from-face-foreground/14 via-face-foreground/0 to-face-foreground/0"
      />

      <span className="flex items-center gap-3">
        <span
          aria-hidden
          className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-face-foreground/15 text-base font-semibold tracking-tight"
        >
          {bankInitials(account.bank, account.bankName)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold tracking-tight">{bankNameOf(account.bank, account.bankName)}</span>
          <span className="block truncate text-xs text-face-foreground/75">
            {[account.nickname, account.type].filter(Boolean).join(" · ")}
          </span>
        </span>
        {account.primary && (
          <span className="shrink-0 rounded-md bg-face-foreground/15 px-2 py-0.5 text-xs font-medium">Primary</span>
        )}
      </span>

      <span className="block font-mono text-sm tracking-wider text-face-foreground/85 tabular-nums">
        {account.accountNumber ? `•••• •••• ${lastFour(account.accountNumber)}` : "Number not added"}
      </span>

      <span className="flex items-end justify-between gap-3">
        <span className="min-w-0">
          <span className="block text-xs text-face-foreground/75">Current balance</span>
          <span
            key={String(showBalance)}
            className="block truncate font-mono text-xl font-semibold tracking-tight tabular-nums motion-safe:animate-in motion-safe:fade-in motion-safe:duration-150"
          >
            {account.balance === undefined ? "Not added" : showBalance ? formatInr(account.balance) : MASKED_AMOUNT}
          </span>
        </span>
        {cardCount > 0 && (
          <span className="flex shrink-0 items-center gap-1 pb-1 text-xs text-face-foreground/75">
            <CreditCard className="size-3.5" aria-hidden />
            {plural(cardCount, "card")}
          </span>
        )}
      </span>
    </span>
  );
}
