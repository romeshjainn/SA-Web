"use client";

import { ArrowLeftRight, Eye, EyeOff, Plus, Wallet } from "lucide-react";
import { HOLDING_KINDS, entriesTotal, getMoveSources, holdingEntries, holdingKinds } from "@/lib/money";
import { useVault } from "@/lib/vault-store";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/common/empty-state";
import { Amount } from "@/components/money/amount";
import { MoneySection } from "@/components/money/money-section";
import { useMoneyEditor } from "@/components/money/use-money-editor";
import { useShowAmounts } from "@/components/money/use-show-amounts";

type InvestmentsWalletsViewProps = { startAdding?: boolean };

export function InvestmentsWalletsView({ startAdding = false }: InvestmentsWalletsViewProps) {
  const state = useVault();
  const [show, toggleShow] = useShowAmounts();
  const editor = useMoneyEditor(startAdding);
  const all = holdingEntries(state, HOLDING_KINDS);

  return (
    <>
      {all.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="Nothing added yet"
          description="Add a wallet, cash, mutual fund or stock. A name and an amount is all it takes."
        >
          <Button className="h-11 px-4 md:h-9" onClick={() => editor.add()}>
            <Plus aria-hidden />
            Add money
          </Button>
        </EmptyState>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm text-muted-foreground">Total here</p>
              <p className="text-xl font-semibold tracking-tight wrap-anywhere md:text-2xl">
                <Amount value={entriesTotal(all)} show={show} />
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              <Button
                variant="outline"
                size="icon"
                className="size-11 md:size-9"
                aria-label="Show amounts"
                aria-pressed={show}
                onClick={toggleShow}
              >
                {show ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
              </Button>
              {getMoveSources(state).length > 0 && (
                <Button variant="outline" className="h-11 px-3 md:h-9" onClick={editor.move}>
                  <ArrowLeftRight aria-hidden />
                  <span className="sr-only sm:not-sr-only">Move money</span>
                </Button>
              )}
              <Button className="h-11 px-3 md:h-9" onClick={() => editor.add()}>
                <Plus aria-hidden />
                Add
              </Button>
            </div>
          </div>

          <div className="grid gap-3 lg:grid-cols-2 lg:items-start lg:gap-4">
            {HOLDING_KINDS.map((kind) => {
              const meta = holdingKinds[kind];
              const entries = holdingEntries(state, [kind]);
              return (
                <MoneySection
                  key={kind}
                  id={kind}
                  label={meta.plural}
                  icon={meta.icon}
                  tint={meta.tint}
                  entries={entries}
                  emptyText="Nothing added yet."
                  show={show}
                  onEdit={editor.edit}
                  onDelete={editor.requestDelete}
                >
                  {(kind !== "cash" || entries.length === 0) && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-11 text-muted-foreground md:size-9"
                      aria-label={`Add ${meta.label.toLowerCase()}`}
                      onClick={() => editor.add([kind])}
                    >
                      <Plus aria-hidden />
                    </Button>
                  )}
                </MoneySection>
              );
            })}
          </div>
        </div>
      )}
      {editor.overlays}
    </>
  );
}
