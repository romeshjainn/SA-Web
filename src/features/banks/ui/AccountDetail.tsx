"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckIcon, ChevronLeftIcon, CopyIcon, EyeIcon, EyeOffIcon, PlusIcon } from "@/design-system/icons";
import { Badge, Button, IconButton, LineChart, Monogram, MoneyText, PaymentCard, SecretText } from "@/design-system/primitives";
import { updatedLabel, type BankAccount } from "@/design-data/banks";
import { EditBalanceSheet, type BalanceTarget } from "@/features/money/ui/parts";
import { bankTarget } from "./BanksList";

const REVEAL_MS = 20_000;

function groupDigits(value: string) {
  return value.replace(/(.{4})(?=.)/g, "$1 ");
}

function AccountNumber({ value }: { value: string }) {
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!revealed) return;
    const t = setTimeout(() => setRevealed(false), REVEAL_MS);
    return () => clearTimeout(t);
  }, [revealed]);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 3_000);
    return () => clearTimeout(t);
  }, [copied]);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <SecretText
        value={groupDigits(value)}
        revealed={revealed}
        visibleTail={4}
        label="Account number"
        className="font-mono text-base tracking-wide text-text"
      />
      <span className="flex items-center gap-1">
        <IconButton
          variant="ghost"
          label={revealed ? "Hide account number" : "Show account number"}
          icon={revealed ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
          onClick={() => setRevealed((v) => !v)}
          aria-pressed={revealed}
        />
        <IconButton
          variant="ghost"
          label="Copy account number"
          icon={copied ? <CheckIcon size={18} className="text-success" /> : <CopyIcon size={18} />}
          onClick={() => setCopied(true)}
        />
      </span>
      <p aria-live="polite" className="w-full text-xs text-subtle">
        {copied ? "Copied. The clipboard clears in 30 seconds." : revealed ? "Hides again in 20 seconds." : ""}
      </p>
    </div>
  );
}

function Row({ term, children }: { term: string; children: React.ReactNode }) {
  return (
    <div className="py-3">
      <dt className="text-xs text-subtle">{term}</dt>
      <dd className="mt-0.5 min-w-0 text-base text-text">{children}</dd>
    </div>
  );
}

export function AccountDetail({ account }: { account: BankAccount }) {
  const [editing, setEditing] = useState<BalanceTarget | null>(null);
  const first = account.history[0]?.value ?? 0;
  const last = account.history[account.history.length - 1]?.value ?? 0;
  const change = last - first;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-24 pt-6 sm:px-6 md:pt-10">
      <Link
        href="/money"
        className="-ml-2 inline-flex min-h-touch items-center gap-1 rounded-md px-2 text-sm text-muted hover:text-text"
      >
        <ChevronLeftIcon size={18} aria-hidden="true" /> Money
      </Link>

      <header className="mt-4">
        <div className="flex items-center gap-4">
          <Monogram name={account.bank} size="lg" shape="square" decorative />
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-display text-3xl font-semibold tracking-tight text-text">{account.nickname}</h1>
            <p className="text-sm text-muted">
              {account.bank}, {account.type.toLowerCase()}
              {account.closed ? (
                <Badge tone="neutral" className="ml-2">
                  Closed
                </Badge>
              ) : null}
            </p>
          </div>
        </div>
        <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-display text-display font-semibold text-text">
              <MoneyText amount={account.balance} currency={account.currency} tone="neutral" className="tabular-nums" />
            </p>
            <p className={account.updatedDaysAgo > 30 ? "mt-3 text-sm text-warning" : "mt-3 text-sm text-subtle"}>
              {updatedLabel(account.updatedDaysAgo)}
            </p>
          </div>
          {account.closed ? null : <Button onClick={() => setEditing(bankTarget(account))}>Update balance</Button>}
        </div>
      </header>

      <div className="mt-10 grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-14">
        <section aria-labelledby="acc-details">
          <h2 id="acc-details" className="sr-only">
            Account details
          </h2>
          <dl className="divide-y divide-border border-y border-border">
            <Row term="Account number">
              <AccountNumber value={account.accountNumber} />
            </Row>
            <Row term="Account holder">{account.holder}</Row>
            <Row term="IFSC">
              <span className="font-mono tracking-wide">{account.ifsc}</span>
            </Row>
            <Row term="Branch">{account.branch}</Row>
            <Row term="Nominee">
              {account.nominee ?? (
                <span className="flex flex-wrap items-center gap-2">
                  <span className="text-warning">No nominee recorded</span>
                  <button type="button" className="min-h-touch text-sm text-accent underline-offset-4 hover:underline">
                    Add nominee
                  </button>
                </span>
              )}
            </Row>
          </dl>
        </section>

        <section aria-labelledby="acc-history">
          <h2 id="acc-history" className="sr-only">
            Balance history
          </h2>
          <LineChart
            title="Balance, last 12 months"
            description={`${change >= 0 ? "Up" : "Down"} ₹${Math.abs(change).toLocaleString("en-IN")} since December.`}
            data={account.history}
            format={{ style: "currency", currency: account.currency, maximumFractionDigits: 0 }}
          />
        </section>
      </div>

      <section aria-labelledby="acc-cards" className="mt-12">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="acc-cards" className="font-display text-xl font-semibold text-text">
            Linked cards
          </h2>
        </div>
        {account.linkedCards.length > 0 ? (
          <ul className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {account.linkedCards.map((c) => (
              <li key={c.id}>
                <PaymentCard network={c.network} last4={c.last4} holder={account.holder} expiry={c.expiry} bankName={account.bank} />
                <p className="mt-2 text-sm text-muted">
                  {c.kind} card · ends <span className="font-mono">{c.last4}</span>
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-subtle">None linked</p>
        )}
      </section>

      <section aria-labelledby="acc-deposits" className="mt-12">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <h2 id="acc-deposits" className="font-display text-xl font-semibold text-text">
            Deposits
          </h2>
          {account.closed ? null : (
            <Button variant="ghost" size="sm" leadingIcon={<PlusIcon size={16} aria-hidden="true" />}>
              Add deposit
            </Button>
          )}
        </div>
        {account.deposits.length > 0 ? (
          <ul className="mt-3 divide-y divide-border border-y border-border">
            {account.deposits.map((d) => (
              <li key={d.id} className="grid gap-x-6 gap-y-1 py-4 sm:grid-cols-[1fr_auto]">
                <div>
                  <p className="text-base font-medium text-text">
                    {d.kind} <span className="font-normal text-muted">at {d.ratePct.toFixed(2)}%</span>
                  </p>
                  <p className="text-sm text-muted">
                    {d.kind === "Recurring deposit" ? "Monthly " : ""}
                    <MoneyText amount={d.principal} tone="neutral" className="font-mono tabular-nums" /> · opened {d.opened}
                  </p>
                </div>
                <div className="sm:text-right">
                  <p className="text-sm text-muted">Matures {d.maturity}</p>
                  <MoneyText amount={d.maturityAmount} tone="neutral" className="font-mono text-base tabular-nums text-text" />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-subtle">None yet</p>
        )}
      </section>
      <EditBalanceSheet target={editing} onClose={() => setEditing(null)} />
    </div>
  );
}
