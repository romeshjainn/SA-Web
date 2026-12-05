"use client";

import { useState } from "react";
import Link from "next/link";
import { Monogram } from "@/design-system/primitives";
import { BANK_ACCOUNTS, type BankAccount } from "@/design-data/banks";
import { BalanceButton, SectionHeader, type BalanceTarget } from "@/features/money/ui/parts";

export function bankTarget(account: BankAccount): BalanceTarget {
  return { id: account.id, title: account.nickname, label: "Balance", amount: account.balance, daysOld: account.updatedDaysAgo };
}

function AccountRow({ account, hidden, onEdit }: { account: BankAccount; hidden: boolean; onEdit: (t: BalanceTarget) => void }) {
  return (
    <li className="flex items-center gap-2">
      <Link
        href={`/money/banks/${account.id}`}
        className="flex min-h-16 min-w-0 flex-1 items-center gap-4 rounded-md px-1 py-2 transition-colors hover:bg-sunken"
      >
        <Monogram name={account.bank} shape="square" decorative />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-base text-text">{account.nickname}</span>
          <span className="block truncate text-sm text-muted">
            {account.bank}{" "}
            <span className="font-mono text-subtle">
              <span className="sr-only">ending </span>••{account.accountNumber.slice(-4)}
            </span>
          </span>
        </span>
      </Link>
      {account.closed ? (
        <span className="shrink-0 px-2 text-sm text-subtle">Closed</span>
      ) : (
        <BalanceButton target={bankTarget(account)} hidden={hidden} onEdit={onEdit} />
      )}
    </li>
  );
}

/** Banks on the Money page: total, one row per open account, closed accounts behind a toggle. */
export function BanksSection({ hidden, onEdit }: { hidden: boolean; onEdit: (t: BalanceTarget) => void }) {
  const [showClosed, setShowClosed] = useState(false);
  const open = BANK_ACCOUNTS.filter((a) => !a.closed);
  const closed = BANK_ACCOUNTS.filter((a) => a.closed);
  const total = open.reduce((sum, a) => sum + a.balance, 0);

  return (
    <section aria-labelledby="money-banks">
      <SectionHeader id="money-banks" title="Banks" total={total} hidden={hidden} />
      <ul className="mt-2 flex flex-col">
        {open.map((a) => (
          <AccountRow key={a.id} account={a} hidden={hidden} onEdit={onEdit} />
        ))}
      </ul>
      {closed.length > 0 ? (
        <>
          <button
            type="button"
            aria-expanded={showClosed}
            onClick={() => setShowClosed((v) => !v)}
            className="mt-1 min-h-touch text-sm text-muted hover:text-text"
          >
            {showClosed ? "Hide closed accounts" : `Closed accounts (${closed.length})`}
          </button>
          {showClosed ? (
            <ul className="flex flex-col opacity-80">
              {closed.map((a) => (
                <AccountRow key={a.id} account={a} hidden={hidden} onEdit={onEdit} />
              ))}
            </ul>
          ) : null}
        </>
      ) : null}
    </section>
  );
}
