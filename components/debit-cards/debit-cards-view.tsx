"use client";

import { useState } from "react";
import { Link2, Plus, WalletCards } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { BankAccount, DebitCard } from "@/lib/types";
import { debitCardFace, getCardExpiry } from "@/lib/cards";
import { lastFour, plural } from "@/lib/format";
import { byId } from "@/lib/selectors";
import { useVault, useTrackAccess } from "@/lib/vault-store";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/common/empty-state";
import { FormOverlay } from "@/components/common/form-overlay";
import { ConfirmDeleteDialog } from "@/components/common/confirm-delete-dialog";
import { SelectableStrip } from "@/components/common/selectable-strip";
import { PaymentCard } from "@/components/cards/payment-card";
import { DebitCardDetails } from "@/components/debit-cards/debit-card-details";
import { DEBIT_CARD_FORM_ID, DebitCardForm } from "@/components/debit-cards/debit-card-form";

type DebitCardsViewProps = { initialId?: string; startAdding?: boolean; accountId?: string };

function faceOf(card: DebitCard, accounts: BankAccount[]) {
  return debitCardFace(card, byId(accounts, card.accountId));
}

function nameOf(card: DebitCard, accounts: BankAccount[]) {
  return card.nickname || `${faceOf(card, accounts).bankName} debit card`;
}

export function DebitCardsView({ initialId, startAdding = false, accountId }: DebitCardsViewProps) {
  const { debitCards: cards, bankAccounts: accounts, actions } = useVault();
  const [selectedId, setSelectedId] = useState(initialId ?? "");
  const [formOpen, setFormOpen] = useState(startAdding);
  const [formKey, setFormKey] = useState(0);
  const [editing, setEditing] = useState<DebitCard | undefined>();
  const [deleting, setDeleting] = useState<DebitCard | undefined>();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [prevInitialId, setPrevInitialId] = useState(initialId);
  const [prevStartAdding, setPrevStartAdding] = useState(startAdding);

  if (initialId !== prevInitialId) {
    setPrevInitialId(initialId);
    if (initialId) setSelectedId(initialId);
  }
  if (startAdding !== prevStartAdding) {
    setPrevStartAdding(startAdding);
    if (startAdding) {
      setEditing(undefined);
      setFormKey((key) => key + 1);
      setFormOpen(true);
    }
  }

  const selected = byId(cards, selectedId) ?? cards[0];
  useTrackAccess("debitCards", selected?.id);
  const expiries = cards.map((card) => getCardExpiry(card.expiry)?.tone);
  const soon = expiries.filter((tone) => tone === "soon").length;
  const expired = expiries.filter((tone) => tone === "expired").length;
  const status = [
    soon > 0 && `${soon} ${soon === 1 ? "needs" : "need"} renewal soon`,
    expired > 0 && `${expired} expired`,
  ].filter(Boolean);

  function openForm(card?: DebitCard) {
    setEditing(card);
    setFormKey((key) => key + 1);
    setFormOpen(true);
  }

  function handleSave(card: DebitCard) {
    actions.save("debitCards", card);
    setSelectedId(card.id);
    setFormOpen(false);
    toast.success(editing ? "Card saved" : "Card added");
  }

  function handleDelete() {
    if (!deleting) return;
    const index = cards.findIndex((card) => card.id === deleting.id);
    const next = cards[index + 1] ?? cards[index - 1];
    const undo = actions.remove("debitCards", deleting.id);
    if (selected?.id === deleting.id) setSelectedId(next?.id ?? "");
    setDeleteOpen(false);
    toast.success("Card deleted", {
      description: nameOf(deleting, accounts),
      action: {
        label: "Undo",
        onClick: () => {
          undo();
          setSelectedId(deleting.id);
        },
      },
    });
  }

  const overlays = (
    <>
      <FormOverlay
        open={formOpen}
        onOpenChange={setFormOpen}
        title={editing ? `Edit ${nameOf(editing, accounts)}` : "Add debit card"}
        description={editing ? "Update the card, its linked account and extra details." : "Link it to an account and add the details printed on the card."}
        formId={DEBIT_CARD_FORM_ID}
        submitLabel={editing ? "Save changes" : "Add card"}
      >
        <DebitCardForm
          key={`${editing?.id ?? "new"}-${formKey}`}
          card={editing}
          accounts={accounts}
          defaultAccountId={accountId}
          onSave={handleSave}
        />
      </FormOverlay>
      <ConfirmDeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={deleting ? `Delete ${nameOf(deleting, accounts)}?` : "Delete card?"}
        description={
          deleting
            ? `The ${faceOf(deleting, accounts).bankName} card ending ${lastFour(deleting.number)} will be removed from your vault. Its bank account isn't affected.`
            : ""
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
          icon={WalletCards}
          title="No debit cards yet"
          description="Add a debit card and link it to its bank account. Numbers stay masked until you reveal them."
        >
          <Button className="h-11 px-4 md:h-9" onClick={() => openForm()}>
            <Plus aria-hidden />
            Add card
          </Button>
        </EmptyState>
        {overlays}
      </>
    );
  }

  const selectedFace = faceOf(selected, accounts);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight md:text-xl">Your cards</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {plural(cards.length, "card")} · {status.length > 0 ? status.join(" · ") : "all valid"}
          </p>
        </div>
        <Button className="h-11 px-3 md:h-9" onClick={() => openForm()}>
          <Plus aria-hidden />
          Add card
        </Button>
      </div>

      <SelectableStrip
        items={cards}
        selectedId={selected.id}
        onSelect={setSelectedId}
        getId={(card) => card.id}
        getLabel={(card) => `${nameOf(card, accounts)}, ${faceOf(card, accounts).bankName} card ending ${lastFour(card.number)}`}
        label="Your debit cards"
        noun="Card"
        addLabel="Add card"
        onAdd={() => openForm()}
        itemClassName="w-72 rounded-2xl sm:w-80"
        addClassName="aspect-[1.586/1] self-start"
        renderItem={(card) => <PaymentCard card={faceOf(card, accounts)} />}
        renderCaption={(card, isSelected) => {
          const account = byId(accounts, card.accountId);
          const expiry = getCardExpiry(card.expiry);
          return (
            <span className="mt-2.5 flex items-center justify-between gap-2 px-1 text-xs">
              <span className={cn("truncate font-medium", !isSelected && "text-muted-foreground")}>{nameOf(card, accounts)}</span>
              {expiry && expiry.tone !== "valid" ? (
                <span className={cn("shrink-0", expiry.tone === "soon" ? "text-warning" : "text-destructive")}>{expiry.label}</span>
              ) : (
                account && (
                  <span className="flex min-w-0 items-center gap-1 text-muted-foreground">
                    <Link2 className="size-3.5 shrink-0" aria-hidden />
                    <span className="truncate">{account.nickname}</span>
                  </span>
                )
              )}
            </span>
          );
        }}
      />

      <DebitCardDetails
        key={selected.id}
        card={selected}
        face={selectedFace}
        name={nameOf(selected, accounts)}
        account={byId(accounts, selected.accountId)}
        onEdit={() => openForm(selected)}
        onDelete={() => {
          setDeleting(selected);
          setDeleteOpen(true);
        }}
      />
      {overlays}
    </div>
  );
}
