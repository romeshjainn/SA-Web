"use client";

import Link from "next/link";
import { Eye, EyeOff, Plus, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatRelative } from "@/lib/format";
import { getMoneySummary, type MoneyCategoryId } from "@/lib/money";
import { useVault } from "@/lib/vault-store";
import { Button } from "@/components/ui/button";
import { Amount } from "@/components/money/amount";
import { CreditUtilization } from "@/components/money/credit-utilization";
import { MoneySection } from "@/components/money/money-section";
import { SmsSyncStatus } from "@/components/money/sms-sync-status";
import { useMoneyEditor } from "@/components/money/use-money-editor";
import { useShowAmounts } from "@/components/money/use-show-amounts";

type MoneyOverviewViewProps = { startAdding?: boolean };

const emptyText: Record<MoneyCategoryId, string> = {
  bank: "No bank accounts yet.",
  wallets: "No wallets yet.",
  cash: "No cash added yet.",
  investments: "No mutual funds or stocks yet.",
  cards: "No credit cards yet.",
};

export function MoneyOverviewView({ startAdding = false }: MoneyOverviewViewProps) {
  const state = useVault();
  const [show, toggleShow] = useShowAmounts();
  const editor = useMoneyEditor(startAdding);
  const { categories, total, outstanding, net, updatedOn, count, hasCards } = getMoneySummary(state);

  return (
    <div className="space-y-4 md:space-y-6">
      <section aria-label="Total money" className="rounded-xl border bg-card p-4 shadow-card md:p-6">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">Total money you own</p>
          <Button
            variant="ghost"
            size="icon"
            className="-my-2 -mr-2 size-11 text-muted-foreground md:size-9"
            aria-label="Show amounts"
            aria-pressed={show}
            onClick={toggleShow}
          >
            {show ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
          </Button>
        </div>
        <p className="mt-1 text-3xl font-semibold tracking-tight wrap-anywhere md:text-4xl">
          <Amount value={total} show={show} />
        </p>
        {updatedOn && <p className="mt-1 text-xs text-muted-foreground">Last updated {formatRelative(updatedOn)}</p>}

        {hasCards && (
          <dl className="mt-4 grid grid-cols-2 gap-3 border-t pt-3 sm:flex sm:gap-10">
            <div className="min-w-0">
              <dt className="text-xs text-muted-foreground">You owe on cards</dt>
              <dd className="mt-0.5 text-sm font-medium wrap-anywhere md:text-base">
                <Amount value={outstanding} show={show} />
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs text-muted-foreground">Left after cards</dt>
              <dd className="mt-0.5 text-sm font-medium wrap-anywhere md:text-base">
                <Amount value={net} show={show} />
              </dd>
            </div>
          </dl>
        )}

        <div className="mt-4 flex gap-2">
          {count > 0 && (
            <Button className="h-11 flex-1 px-4 sm:flex-none md:h-9" asChild>
              <Link href="/money/update">
                <Zap aria-hidden />
                Quick update
              </Link>
            </Button>
          )}
          <Button variant={count > 0 ? "outline" : "default"} className="h-11 flex-1 px-4 sm:flex-none md:h-9" onClick={() => editor.add()}>
            <Plus aria-hidden />
            Add
          </Button>
        </div>
      </section>

      <SmsSyncStatus />

      <CreditUtilization cards={state.creditCards} show={show} />

      <ul aria-label="Categories" className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {categories.map(({ id, label, icon: Icon, tint, total: amount }) => (
          <li key={id} className="min-w-0 last:col-span-2 lg:last:col-span-1">
            <a
              href={`#${id}`}
              className="block h-full rounded-xl border bg-card p-3 shadow-card outline-none transition-colors duration-150 hover:border-foreground/15 hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-ring md:p-4"
            >
              <span className="flex items-center gap-2">
                <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-md bg-current/10", tint)}>
                  <Icon className="size-4" aria-hidden />
                </span>
                <span className="truncate text-xs font-medium text-muted-foreground">{id === "cards" ? "Cards (you owe)" : label}</span>
              </span>
              <span className="mt-2 block text-sm font-semibold tracking-tight wrap-anywhere md:text-base">
                <Amount value={amount} show={show} />
              </span>
            </a>
          </li>
        ))}
      </ul>

      <div className="grid gap-3 lg:grid-cols-2 lg:items-start lg:gap-4">
        {categories.map(({ id, label, icon, tint, kinds, entries }) => (
          <MoneySection
            key={id}
            id={id}
            label={label}
            icon={icon}
            tint={tint}
            entries={entries}
            emptyText={emptyText[id]}
            show={show}
            onEdit={editor.edit}
            onDelete={editor.requestDelete}
          >
            {(id !== "cash" || entries.length === 0) && (
              <Button
                variant="ghost"
                size="icon"
                className="size-11 text-muted-foreground md:size-9"
                aria-label={`Add to ${label}`}
                onClick={() => editor.add(kinds)}
              >
                <Plus aria-hidden />
              </Button>
            )}
          </MoneySection>
        ))}
      </div>

      {editor.overlays}
    </div>
  );
}
