"use client";

import { useEffect, useState } from "react";
import { CheckIcon, CopyIcon, EyeIcon, EyeOffIcon } from "@/design-system/icons";
import { Button, Field, IconButton, Input, Monogram, RadioGroup, SecretText, Textarea } from "@/design-system/primitives";
import { Sheet, useToast } from "@/design-system/overlays";
import { cx } from "@/design-system/utils/cx";
import { WALLETS, WALLET_KIND_LABEL, type Wallet, type WalletKind } from "@/design-data/wallets";
import { DESIGN_TODAY, daysBetween, formatDate } from "@/shared/ui/patterns/d5-format";
import { BalanceButton, SectionHeader, type BalanceTarget } from "./parts";

const KINDS: WalletKind[] = ["app", "cash", "gift-card"];

export function walletTitle(w: Wallet): string {
  return w.label ? `${w.name}, ${w.label}` : w.name;
}

export function walletTarget(w: Wallet): BalanceTarget {
  return { id: w.id, title: walletTitle(w), label: "Balance", amount: w.balance, daysOld: w.updatedDaysAgo };
}

function ExpiryChip({ iso }: { iso: string }) {
  const days = daysBetween(DESIGN_TODAY, iso);
  const soon = days <= 30;
  return (
    <span
      className={cx(
        "inline-flex shrink-0 items-center rounded-pill px-2 py-0.5 text-xs tabular",
        days < 0 ? "bg-danger-soft text-danger" : soon ? "bg-warning-soft text-warning" : "bg-sunken text-muted",
      )}
    >
      {days < 0 ? "Expired" : soon ? `Expires in ${days} days` : `Expires ${formatDate(iso)}`}
    </span>
  );
}

function WalletRow({ wallet, hidden, onOpen, onEdit }: { wallet: Wallet; hidden: boolean; onOpen: () => void; onEdit: (t: BalanceTarget) => void }) {
  return (
    <li className="flex items-center gap-2">
      <button
        type="button"
        onClick={onOpen}
        className="flex min-h-16 min-w-0 flex-1 items-center gap-4 rounded-md px-1 py-2 text-left transition-colors hover:bg-sunken"
      >
        <Monogram name={wallet.kind === "cash" ? (wallet.label ?? wallet.name) : wallet.name} shape="square" decorative />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-base text-text">{wallet.kind === "cash" ? (wallet.label ?? "Cash") : wallet.name}</span>
          <span className="flex flex-wrap items-center gap-2 text-sm text-muted">
            {wallet.kind === "gift-card" && wallet.expiresOn ? (
              <ExpiryChip iso={wallet.expiresOn} />
            ) : (
              <span className="truncate">{wallet.kind === "cash" ? "Cash" : (wallet.linkedTo ?? "App wallet")}</span>
            )}
          </span>
        </span>
      </button>
      <BalanceButton target={walletTarget(wallet)} hidden={hidden} onEdit={onEdit} />
    </li>
  );
}

/** Wallets on the Money page, grouped as app wallets, cash, and gift cards. */
export function WalletsSection({
  hidden,
  onEdit,
  addOpen,
  onAddOpenChange,
}: {
  hidden: boolean;
  onEdit: (t: BalanceTarget) => void;
  addOpen: boolean;
  onAddOpenChange: (open: boolean) => void;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const total = WALLETS.reduce((s, w) => s + w.balance, 0);
  const opened = WALLETS.find((w) => w.id === openId) ?? null;

  return (
    <section aria-labelledby="money-wallets">
      <SectionHeader id="money-wallets" title="Wallets" total={total} hidden={hidden} />
      {KINDS.map((kind) => {
        const list = WALLETS.filter((w) => w.kind === kind);
        if (list.length === 0) return null;
        return (
          <div key={kind} className="mt-4">
            <h3 className="px-1 text-sm text-subtle">{WALLET_KIND_LABEL[kind]}</h3>
            <ul className="flex flex-col">
              {list.map((w) => (
                <WalletRow key={w.id} wallet={w} hidden={hidden} onOpen={() => setOpenId(w.id)} onEdit={onEdit} />
              ))}
            </ul>
          </div>
        );
      })}
      <WalletSheet wallet={opened} hidden={hidden} onClose={() => setOpenId(null)} onEdit={onEdit} />
      <AddWalletSheet open={addOpen} onOpenChange={onAddOpenChange} />
    </section>
  );
}

function GiftCode({ code }: { code: string }) {
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!revealed) return;
    const t = setTimeout(() => setRevealed(false), 20_000);
    return () => clearTimeout(t);
  }, [revealed]);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 3_000);
    return () => clearTimeout(t);
  }, [copied]);
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <SecretText value={code} revealed={revealed} visibleTail={4} label="Card code" className="text-base" />
        <span className="flex">
          <IconButton
            label={revealed ? "Hide code" : "Show code"}
            aria-pressed={revealed}
            icon={revealed ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
            onClick={() => setRevealed((r) => !r)}
          />
          <IconButton
            label="Copy code"
            icon={copied ? <CheckIcon size={18} className="text-success" /> : <CopyIcon size={18} />}
            onClick={() => setCopied(true)}
          />
        </span>
      </div>
      <p aria-live="polite" className="text-xs text-subtle">
        {copied ? "Copied. The clipboard clears in 30 seconds." : ""}
      </p>
    </div>
  );
}

function WalletSheet({ wallet: w, hidden, onClose, onEdit }: { wallet: Wallet | null; hidden: boolean; onClose: () => void; onEdit: (t: BalanceTarget) => void }) {
  return (
    <Sheet open={w !== null} onOpenChange={(o) => !o && onClose()}>
      <Sheet.Content>
        {w ? (
          <>
            <Sheet.Title>{walletTitle(w)}</Sheet.Title>
            <Sheet.Description>{WALLET_KIND_LABEL[w.kind]}</Sheet.Description>
            <dl className="mt-6 divide-y divide-border border-y border-border text-sm">
              {w.code ? (
                <div className="py-3">
                  <dt className="text-xs text-subtle">Card code</dt>
                  <dd className="mt-1">
                    <GiftCode code={w.code} />
                  </dd>
                </div>
              ) : null}
              {w.expiresOn ? (
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="text-muted">Expires</dt>
                  <dd>
                    <ExpiryChip iso={w.expiresOn} />
                  </dd>
                </div>
              ) : null}
              {w.linkedTo ? (
                <div className="flex justify-between gap-4 py-3">
                  <dt className="text-muted">Linked to</dt>
                  <dd className="text-text tabular">{w.linkedTo}</dd>
                </div>
              ) : null}
            </dl>
            {w.notes ? <p className="mt-4 text-sm text-muted">{w.notes}</p> : null}
            <Sheet.Footer>
              <Sheet.Close>Close</Sheet.Close>
              <Button
                onClick={() => {
                  onClose();
                  onEdit(walletTarget(w));
                }}
              >
                Update balance
              </Button>
            </Sheet.Footer>
          </>
        ) : null}
      </Sheet.Content>
    </Sheet>
  );
}

function AddWalletSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <Sheet.Content>
        <AddWalletForm key={String(open)} onDone={() => onOpenChange(false)} />
      </Sheet.Content>
    </Sheet>
  );
}

function AddWalletForm({ onDone }: { onDone: () => void }) {
  const { toast } = useToast();
  const [kind, setKind] = useState<WalletKind>("app");
  return (
    <>
      <Sheet.Title>Add wallet</Sheet.Title>
      <form
        className="mt-6 flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          toast({ title: "Wallet added", tone: "success" });
          onDone();
        }}
      >
        <RadioGroup
          legend="Kind"
          name="wallet-kind"
          value={kind}
          onValueChange={(v) => setKind(v as WalletKind)}
          options={KINDS.map((k) => ({ value: k, label: WALLET_KIND_LABEL[k] }))}
        />
        <Field required>
          <Field.Label>{kind === "cash" ? "Where it is kept" : kind === "gift-card" ? "Store" : "App"}</Field.Label>
          <Input autoComplete="off" placeholder={kind === "cash" ? "e.g. Home safe" : kind === "gift-card" ? "e.g. Example Books" : "e.g. Example Pay"} />
        </Field>
        <Field required>
          <Field.Label>Balance (₹)</Field.Label>
          <Input inputMode="decimal" autoComplete="off" className="font-mono tabular" />
        </Field>
        {kind === "gift-card" ? (
          <div className="grid gap-5 sm:grid-cols-2">
            <Field>
              <Field.Label>Card code</Field.Label>
              <Input autoComplete="off" spellCheck={false} className="font-mono" />
            </Field>
            <Field>
              <Field.Label>Expires</Field.Label>
              <Input type="date" />
            </Field>
          </div>
        ) : null}
        {kind === "app" ? (
          <Field>
            <Field.Label>Linked phone or login</Field.Label>
            <Input autoComplete="off" />
          </Field>
        ) : null}
        <Field>
          <Field.Label>Notes</Field.Label>
          <Textarea rows={2} />
        </Field>
        <Sheet.Footer>
          <Sheet.Close>Cancel</Sheet.Close>
          <Button type="submit">Add wallet</Button>
        </Sheet.Footer>
      </form>
    </>
  );
}
