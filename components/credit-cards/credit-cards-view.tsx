"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CreditCard as CardIcon, CircleAlert, Eye, EyeOff, Plus } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { CreditCard } from "@/lib/types";
import { endingOf, formatShortDate, plural } from "@/lib/format";
import { creditCardFace } from "@/lib/cards";
import { sumMoney } from "@/lib/money";
import { availableOf } from "@/lib/credit-cards";
import { byId } from "@/lib/selectors";
import { getBills, isOpenBill, withBillingDays } from "@/lib/card-bills";
import { haptic } from "@/lib/haptics";
import { useToday } from "@/lib/use-today";
import { useSettled } from "@/lib/use-settled";
import { useVault, useTrackAccess } from "@/lib/vault-store";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteDialog } from "@/components/common/confirm-delete-dialog";
import { EmptyState } from "@/components/common/empty-state";
import { CreditCardCarousel } from "@/components/credit-cards/credit-card-carousel";
import { CreditCardDetails } from "@/components/credit-cards/credit-card-details";
import { CreditCardFormSheet } from "@/components/credit-cards/credit-card-form-sheet";
import { CardKindSwitch } from "@/components/cards/card-kind-switch";
import { useBillActions } from "@/components/credit-cards/use-bill-actions";
import { Amount } from "@/components/money/amount";
import { useShowAmounts } from "@/components/money/use-show-amounts";

type CreditCardsViewProps = { initialId?: string; startAdding?: boolean };

export function CreditCardsView({ initialId, startAdding = false }: CreditCardsViewProps) {
  const { creditCards: cards, bankAccounts, actions } = useVault();
  const router = useRouter();
  const billing = useBillActions();
  const [showAmounts, toggleAmounts] = useShowAmounts();
  const [selectedId, setSelectedId] = useState(initialId ?? "");
  const [prevInitialId, setPrevInitialId] = useState(initialId);
  const [revealedId, setRevealedId] = useState<string | undefined>();
  const [formOpen, setFormOpen] = useState(startAdding);
  const [prevStartAdding, setPrevStartAdding] = useState(startAdding);
  const [editing, setEditing] = useState<CreditCard | undefined>();
  const [deleting, setDeleting] = useState<CreditCard | undefined>();
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (initialId !== prevInitialId) {
    setPrevInitialId(initialId);
    if (initialId) setSelectedId(initialId);
  }
  if (startAdding !== prevStartAdding) {
    setPrevStartAdding(startAdding);
    if (startAdding) {
      setEditing(undefined);
      setFormOpen(true);
    }
  }

  useEffect(() => {
    if (startAdding && !formOpen) router.replace("/credit-cards", { scroll: false });
  }, [startAdding, formOpen, router]);

  const selected = byId(cards, selectedId) ?? cards[0];
  const settledId = useSettled(selected?.id);
  useTrackAccess("creditCards", settledId === selected?.id ? settledId : undefined);
  const bills = getBills(cards, useToday());
  const pending = bills.filter(isOpenBill);
  const overdue = pending.filter((bill) => bill.tone === "overdue").length;
  const nextDue = pending.find((bill) => bill.dueDate && bill.tone !== "overdue" && (bill.daysLeft ?? 0) >= 0);
  const paymentsMeta =
    overdue > 0
      ? `${overdue} overdue`
      : nextDue?.dueDate
        ? `Next due ${formatShortDate(nextDue.dueDate)}`
        : pending.length === 0 && bills.some((bill) => bill.tone === "paid")
          ? "All paid up"
          : "Nothing due";
  const paymentsTone = overdue > 0 ? "text-destructive" : pending.length === 0 && bills.some((bill) => bill.tone === "paid") ? "text-success" : undefined;
  const limited = cards.filter((card) => card.creditLimit > 0);
  const totalLimit = sumMoney(limited.map((card) => card.creditLimit));
  const totalAvailable = sumMoney(limited.map(availableOf));

  function select(id: string) {
    setSelectedId(id);
    setRevealedId(undefined);
  }

  function openForm(card?: CreditCard) {
    setEditing(card);
    setFormOpen(true);
  }

  function handleSave(card: CreditCard) {
    actions.save("creditCards", editing ? withBillingDays(editing, card) : card);
    select(card.id);
    setFormOpen(false);
    haptic("success");
    toast.success(editing ? `${card.nickname} saved` : `${card.nickname} added`);
  }

  function requestDelete(card: CreditCard) {
    setDeleting(card);
    setConfirmOpen(true);
  }

  function handleDelete() {
    if (!deleting) return;
    const undo = actions.remove("creditCards", deleting.id);
    toast.success(`${deleting.nickname} deleted`, { action: { label: "Undo", onClick: undo } });
    setConfirmOpen(false);
  }

  const overlays = (
    <>
      {billing.overlay}
      <CreditCardFormSheet open={formOpen} onOpenChange={setFormOpen} card={editing} onSave={handleSave} />
      <ConfirmDeleteDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Delete ${deleting?.nickname ?? "card"}?`}
        description={
          deleting &&
          `The ${creditCardFace(deleting).bankName} credit card${endingOf(deleting.number, " ending ")} and its details will be removed from your vault. Your actual card isn't affected.`
        }
        confirmLabel="Delete card"
        onConfirm={handleDelete}
      />
    </>
  );

  if (!selected) {
    return (
      <div className="space-y-4">
        <CardKindSwitch />
        <EmptyState
          icon={CardIcon}
          title="No credit cards yet"
          description="Add a card with just its name and what you owe. Available credit is worked out for you."
        >
          <Button className="h-11 px-4 md:h-9" onClick={() => openForm()}>
            <Plus aria-hidden />
            Add credit card
          </Button>
        </EmptyState>
        {overlays}
      </div>
    );
  }

  return (
    <>
      <div className="space-y-6 md:space-y-8">
        <div className="flex items-center justify-between gap-3">
          <div className="flex-1 sm:flex-none">
            <CardKindSwitch />
          </div>
          <Button className="h-11 px-3 max-md:hidden md:h-9" onClick={() => openForm()}>
            <Plus aria-hidden />
            Add card
          </Button>
        </div>

        <section aria-labelledby="credit-summary-title" className="rounded-xl border bg-card shadow-card">
          <div className="flex items-start justify-between gap-3 p-4 md:p-5">
            <div className="min-w-0">
              <h2 id="credit-summary-title" className="text-sm text-muted-foreground">
                Owed across {plural(cards.length, "card")}
              </h2>
              <p className="mt-1 text-metric wrap-anywhere">
                <Amount value={sumMoney(cards.map((card) => card.outstanding))} show={showAmounts} />
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              aria-pressed={showAmounts}
              aria-label={showAmounts ? "Hide amounts" : "Show amounts"}
              onClick={toggleAmounts}
              className="-mt-1 -mr-1 size-11 shrink-0 text-muted-foreground hover:text-foreground md:size-9"
            >
              {showAmounts ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
            </Button>
          </div>
          <dl className="grid grid-cols-2 divide-x border-t">
            <div className="min-w-0 px-4 py-3 md:px-5">
              <dt className="text-xs text-muted-foreground">Available</dt>
              <dd className="mt-0.5 truncate text-sm font-medium">
                {totalLimit > 0 ? (
                  <>
                    <Amount value={totalAvailable} show={showAmounts} />
                    <span className="font-normal text-muted-foreground max-sm:hidden">
                      {" "}of <Amount value={totalLimit} show={showAmounts} />
                    </span>
                  </>
                ) : (
                  <span className="text-muted-foreground">No limits added</span>
                )}
              </dd>
            </div>
            <div className="min-w-0 px-4 py-3 md:px-5">
              <dt className="text-xs text-muted-foreground">Payments</dt>
              <dd className={cn("mt-0.5 flex items-center gap-1.5 truncate text-sm font-medium", paymentsTone)}>
                {overdue > 0 && <CircleAlert className="size-4 shrink-0" aria-hidden />}
                {paymentsMeta}
              </dd>
            </div>
          </dl>
        </section>

        <section aria-label="Credit cards" className="min-w-0">
          <CreditCardCarousel cards={cards} selectedId={selected.id} revealedId={revealedId} onSelect={select} />
        </section>

        <CreditCardDetails
          key={selected.id}
          card={selected}
          autopayAccount={selected.autopay ? byId(bankAccounts, selected.autopayAccountId) : undefined}
          showAmounts={showAmounts}
          revealed={revealedId === selected.id}
          onRevealedChange={(revealed) => setRevealedId(revealed ? selected.id : undefined)}
          onEdit={() => openForm(selected)}
          onMarkPaid={(statement) => billing.markPaid(selected, statement)}
          onEditBill={(statement) => billing.editBill(selected, statement)}
          onDelete={() => requestDelete(selected)}
        />
      </div>
      {overlays}
    </>
  );
}
