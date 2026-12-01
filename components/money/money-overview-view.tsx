"use client";

import Link from "next/link";
import { ArrowLeftRight, Eye, EyeOff, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { getMoneyCategories, getMoveSources, getTotalMoney, type MoneyCategory } from "@/lib/money";
import { useVault } from "@/lib/vault-store";
import { Button } from "@/components/ui/button";
import { Amount } from "@/components/money/amount";
import { MoneySection } from "@/components/money/money-section";
import { useMoneyEditor } from "@/components/money/use-money-editor";
import { useShowAmounts } from "@/components/money/use-show-amounts";

const emptyText: Record<MoneyCategory["id"], string> = {
  bank: "No bank accounts yet.",
  wallets: "No wallets yet.",
  cash: "No cash added yet.",
  investments: "No mutual funds or stocks yet.",
};

const addClass = "size-11 text-muted-foreground md:size-9";

export function MoneyOverviewView() {
  const state = useVault();
  const [show, toggleShow] = useShowAmounts();
  const editor = useMoneyEditor();
  const categories = getMoneyCategories(state);

  function addButton({ id, label, kinds, entries }: MoneyCategory) {
    if (id === "cash" && entries.length > 0) return null;
    if (id === "bank")
      return (
        <Button variant="ghost" size="icon" className={addClass} asChild>
          <Link href="/bank-accounts?new=1" aria-label="Add bank account">
            <Plus aria-hidden />
          </Link>
        </Button>
      );
    return (
      <Button variant="ghost" size="icon" className={addClass} aria-label={`Add to ${label}`} onClick={() => editor.add(kinds)}>
        <Plus aria-hidden />
      </Button>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6">
      <section aria-label="Total money" className="rounded-xl border bg-card p-4 shadow-card md:p-6">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">Total money</p>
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
          <Amount value={getTotalMoney(categories)} show={show} />
        </p>
        <div className="mt-4 flex gap-2">
          <Button className="h-11 flex-1 px-4 sm:flex-none md:h-9" onClick={() => editor.add()}>
            <Plus aria-hidden />
            Add
          </Button>
          {getMoveSources(state).length > 0 && (
            <Button variant="outline" className="h-11 flex-1 px-4 sm:flex-none md:h-9" onClick={editor.move}>
              <ArrowLeftRight aria-hidden />
              Move money
            </Button>
          )}
        </div>
      </section>

      <ul aria-label="Categories" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {categories.map(({ id, label, icon: Icon, tint, total }) => (
          <li key={id} className="min-w-0">
            <a
              href={`#${id}`}
              className="block h-full rounded-xl border bg-card p-3 shadow-card outline-none transition-colors duration-150 hover:border-foreground/15 hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-ring md:p-4"
            >
              <span className="flex items-center gap-2">
                <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-md bg-current/10", tint)}>
                  <Icon className="size-4" aria-hidden />
                </span>
                <span className="truncate text-xs font-medium text-muted-foreground">{label}</span>
              </span>
              <span className="mt-2 block text-sm font-semibold tracking-tight wrap-anywhere md:text-base">
                <Amount value={total} show={show} />
              </span>
            </a>
          </li>
        ))}
      </ul>

      <div className="grid gap-3 lg:grid-cols-2 lg:items-start lg:gap-4">
        {categories.map((category) => (
          <MoneySection
            key={category.id}
            id={category.id}
            label={category.label}
            icon={category.icon}
            tint={category.tint}
            entries={category.entries}
            emptyText={emptyText[category.id]}
            show={show}
            onEdit={editor.edit}
            onDelete={editor.requestDelete}
          >
            {addButton(category)}
          </MoneySection>
        ))}
      </div>

      {editor.overlays}
    </div>
  );
}
