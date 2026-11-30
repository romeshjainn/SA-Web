"use client";

import { useRef, useState } from "react";
import { CreditCard as CardIcon, Eye, EyeOff, Plus } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { toast } from "sonner";
import type { CreditCard } from "@/lib/types";
import { lastFour, plural } from "@/lib/format";
import { creditCardFace } from "@/lib/cards";
import { byId } from "@/lib/selectors";
import { getPaymentStatus } from "@/lib/credit-cards";
import { useVault, useTrackAccess } from "@/lib/vault-store";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ConfirmDeleteDialog } from "@/components/common/confirm-delete-dialog";
import { EmptyState } from "@/components/common/empty-state";
import { CreditCardCarousel } from "@/components/credit-cards/credit-card-carousel";
import { CreditCardDetails } from "@/components/credit-cards/credit-card-details";
import { CreditCardFormSheet } from "@/components/credit-cards/credit-card-form-sheet";
import { CreditCardsSummary } from "@/components/credit-cards/credit-cards-summary";
import { SpendingBreakdown } from "@/components/credit-cards/spending-breakdown";
import { UpcomingPayments } from "@/components/credit-cards/upcoming-payments";

type CreditCardsViewProps = { initialId?: string; startAdding?: boolean };

export function CreditCardsView({ initialId, startAdding = false }: CreditCardsViewProps) {
  const { creditCards: cards, bankAccounts, preferences, actions } = useVault();
  const reduceMotion = useReducedMotion();
  const cardsSection = useRef<HTMLElement>(null);
  const [showAmounts, setShowAmounts] = useState(!preferences.maskByDefault);
  const [selectedId, setSelectedId] = useState(initialId ?? "");
  const [prevInitialId, setPrevInitialId] = useState(initialId);
  const [revealedId, setRevealedId] = useState<string | undefined>();
  const [formOpen, setFormOpen] = useState(startAdding);
  const [prevStartAdding, setPrevStartAdding] = useState(startAdding);
  const [editing, setEditing] = useState<CreditCard | undefined>();
  const [deleting, setDeleting] = useState<CreditCard | undefined>();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [tab, setTab] = useState(initialId ? "card" : "overview");

  if (initialId !== prevInitialId) {
    setPrevInitialId(initialId);
    if (initialId) {
      setSelectedId(initialId);
      setTab("card");
    }
  }
  if (startAdding !== prevStartAdding) {
    setPrevStartAdding(startAdding);
    if (startAdding) {
      setEditing(undefined);
      setFormOpen(true);
    }
  }

  const selected = byId(cards, selectedId) ?? cards[0];
  useTrackAccess("creditCards", selected?.id, tab === "card");
  const pending = cards
    .map((card) => getPaymentStatus(card))
    .filter((status) => status.tone !== "paid")
    .sort((a, b) => a.daysLeft - b.daysLeft);
  const overdue = pending.filter((status) => status.tone === "overdue").length;
  const nextDue = pending.find((status) => status.tone !== "overdue");
  const paymentsMeta = overdue > 0 ? `${plural(overdue, "payment")} overdue` : nextDue ? `next payment ${nextDue.when}` : "all paid up";

  function select(id: string) {
    setSelectedId(id);
    setRevealedId(undefined);
  }

  function showCard(card: CreditCard) {
    select(card.id);
    setTab("card");
    cardsSection.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  }

  function openForm(card?: CreditCard) {
    setEditing(card);
    setFormOpen(true);
  }

  function markPaid(card: CreditCard) {
    actions.save("creditCards", { ...card, outstanding: 0, minimumDue: 0 });
    toast.success(`${card.nickname} marked as paid`, {
      description: "Its available limit is restored for this cycle.",
      action: { label: "Undo", onClick: () => actions.save("creditCards", card) },
    });
  }

  function handleSave(card: CreditCard) {
    actions.save("creditCards", card);
    select(card.id);
    setFormOpen(false);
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
      <CreditCardFormSheet open={formOpen} onOpenChange={setFormOpen} card={editing} onSave={handleSave} />
      <ConfirmDeleteDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Delete ${deleting?.nickname ?? "card"}?`}
        description={
          deleting &&
          `The ${creditCardFace(deleting).bankName} credit card ending ${lastFour(deleting.number)} and its billing details will be removed from your vault. Your actual card isn't affected.`
        }
        confirmLabel="Delete card"
        onConfirm={handleDelete}
      />
    </>
  );

  if (!selected) {
    return (
      <>
        <EmptyState
          icon={CardIcon}
          title="No credit cards yet"
          description="Add a card to keep its limit, statement date and payment due date in one place. Numbers stay masked."
        >
          <Button className="h-11 px-4 md:h-9" onClick={() => openForm()}>
            <Plus aria-hidden />
            Add credit card
          </Button>
        </EmptyState>
        {overlays}
      </>
    );
  }

  return (
    <>
      <div className="space-y-6 md:space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold tracking-tight md:text-xl">Your credit cards</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {plural(cards.length, "card")} · <span className={overdue > 0 ? "text-destructive" : undefined}>{paymentsMeta}</span>
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              aria-pressed={showAmounts}
              onClick={() => setShowAmounts((value) => !value)}
              className="h-11 px-3 md:h-9"
            >
              {showAmounts ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
              {showAmounts ? "Hide amounts" : "Show amounts"}
            </Button>
            <Button className="h-11 px-3 md:h-9" onClick={() => openForm()}>
              <Plus aria-hidden />
              <span className="sr-only sm:not-sr-only">Add card</span>
            </Button>
          </div>
        </div>

        <section ref={cardsSection} aria-label="Credit cards" className="min-w-0 scroll-mt-20">
          <CreditCardCarousel
            cards={cards}
            selectedId={selected.id}
            revealedId={revealedId}
            onSelect={(id) => {
              select(id);
              setTab("card");
            }}
            onAdd={() => openForm()}
          />
        </section>

        <Tabs value={tab} onValueChange={setTab} className="gap-4">
          <TabsList className="w-full md:w-fit group-data-horizontal/tabs:h-11 md:group-data-horizontal/tabs:h-9">
            <TabsTrigger value="overview" className="md:px-4">
              Overview
            </TabsTrigger>
            <TabsTrigger value="card" className="md:px-4">
              Card details
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="grid gap-3 md:grid-cols-2 md:gap-4">
            <CreditCardsSummary cards={cards} showAmounts={showAmounts} />
            <SpendingBreakdown cards={cards} showAmounts={showAmounts} />
            <div className="md:col-span-2">
              <UpcomingPayments cards={cards} showAmounts={showAmounts} onOpen={showCard} onMarkPaid={markPaid} />
            </div>
          </TabsContent>

          <TabsContent value="card">
            <CreditCardDetails
              key={selected.id}
              card={selected}
              autopayAccount={selected.autopay ? byId(bankAccounts, selected.autopayAccountId) : undefined}
              showAmounts={showAmounts}
              revealed={revealedId === selected.id}
              onRevealedChange={(revealed) => setRevealedId(revealed ? selected.id : undefined)}
              onEdit={() => openForm(selected)}
              onMarkPaid={() => markPaid(selected)}
              onDelete={() => requestDelete(selected)}
            />
          </TabsContent>
        </Tabs>
      </div>
      {overlays}
    </>
  );
}
