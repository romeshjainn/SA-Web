"use client";

import { useState } from "react";
import { toast } from "sonner";
import type { Holding } from "@/lib/types";
import { ADD_KINDS, sumMoney, type AddKind, type MoneyEntry, type MoneySource } from "@/lib/money";
import { byId } from "@/lib/selectors";
import { useVault } from "@/lib/vault-store";
import { ConfirmDeleteDialog } from "@/components/common/confirm-delete-dialog";
import { MoneyItemForm } from "@/components/money/money-item-form";
import { MoveMoneyForm } from "@/components/money/move-money-form";
import { useUpdateBalance } from "@/components/money/use-update-balance";

type Form = { type: "item"; kinds: AddKind[]; holding?: Holding } | { type: "move" };

export function useMoneyEditor(startAdding = false) {
  const { bankAccounts, holdings, actions } = useVault();
  const { setBalance } = useUpdateBalance();
  const addableKinds = ADD_KINDS.filter((kind) => kind !== "cash" || !holdings.some((holding) => holding.kind === "cash"));
  const [form, setForm] = useState<Form>({ type: "item", kinds: addableKinds });
  const [open, setOpen] = useState(startAdding);
  const [session, setSession] = useState(0);
  const [prevStartAdding, setPrevStartAdding] = useState(startAdding);
  const [deleting, setDeleting] = useState<Holding | undefined>();
  const [confirmOpen, setConfirmOpen] = useState(false);

  function openForm(next: Form) {
    setForm(next);
    setSession((value) => value + 1);
    setOpen(true);
  }

  if (startAdding !== prevStartAdding) {
    setPrevStartAdding(startAdding);
    if (startAdding) openForm({ type: "item", kinds: addableKinds });
  }

  function saveItem(item: MoneySource) {
    let message = "Bank account added";
    if (item.type === "bank") {
      actions.save("bankAccounts", { ...item.account, primary: bankAccounts.length === 0 });
    } else if (item.type === "card") {
      actions.save("creditCards", item.card);
      message = `${item.card.nickname} added`;
    } else {
      message = `${item.holding.name} ${byId(holdings, item.holding.id) ? "saved" : "added"}`;
      actions.save("holdings", item.holding);
    }
    setOpen(false);
    toast.success(message);
  }

  function move(from: MoneyEntry, to: MoneyEntry, amount: number) {
    setBalance(from, sumMoney([from.amount, -amount]));
    setBalance(to, sumMoney([to.amount, amount]));
    setOpen(false);
    toast.success(`Moved from ${from.title} to ${to.title}`);
  }

  function handleDelete() {
    if (!deleting) return;
    const undo = actions.remove("holdings", deleting.id);
    setConfirmOpen(false);
    toast.success(`${deleting.name} deleted`, { action: { label: "Undo", onClick: undo } });
  }

  const overlays = (
    <>
      {form.type === "item" && (
        <MoneyItemForm key={session} open={open} onOpenChange={setOpen} holding={form.holding} kinds={form.kinds} onSave={saveItem} />
      )}
      {form.type === "move" && <MoveMoneyForm key={session} open={open} onOpenChange={setOpen} onMove={move} />}
      <ConfirmDeleteDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Delete ${deleting?.name ?? ""}?`}
        description="It will be removed from your total. You can undo right after deleting."
        onConfirm={handleDelete}
      />
    </>
  );

  return {
    overlays,
    add: (kinds: AddKind[] = addableKinds) => openForm({ type: "item", kinds }),
    move: () => openForm({ type: "move" }),
    edit: ({ source }: MoneyEntry) => {
      if (source.type === "holding") openForm({ type: "item", kinds: [source.holding.kind], holding: source.holding });
    },
    requestDelete: ({ source }: MoneyEntry) => {
      if (source.type !== "holding") return;
      setDeleting(source.holding);
      setConfirmOpen(true);
    },
  };
}
