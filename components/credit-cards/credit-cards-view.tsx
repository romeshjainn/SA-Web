"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CreditCard as CardIcon, Eye, EyeOff, Plus } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { CreditCard } from "@/lib/types";
import { endingOf, formatShortDate, plural } from "@/lib/format";
import { creditCardFace } from "@/lib/cards";
import { sumMoney } from "@/lib/money";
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
      ? `${plural(overdue, "payment")} overdue`
      : nextDue?.dueDate
        ? `Next payment ${formatShortDate(nextDue.dueDate)}`
        : pending.length === 0 && bills.some((bill) => bill.tone === "paid")
          ? "All paid up"
          : undefined;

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
        <CardKindSwitch />
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-sm text-muted-foreground">You owe on {plural(cards.length, "credit card")}</h2>
            <p className="mt-0.5 text-metric wrap-anywhere">
              <Amount value={sumMoney(cards.map((card) => card.outstanding))} show={showAmounts} />
            </p>
            {paymentsMeta && <p className={cn("mt-0.5 text-sm", overdue > 0 ? "text-destructive" : "text-muted-foreground")}>{paymentsMeta}</p>}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={toggleAmounts} className="h-11 px-3 md:h-9">
              {showAmounts ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
              {showAmounts ? "Hide amounts" : "Show amounts"}
            </Button>
            <Button className="h-11 px-3 max-md:hidden md:h-9" onClick={() => openForm()}>
              <Plus aria-hidden />
              Add card
            </Button>
          </div>
        </div>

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
