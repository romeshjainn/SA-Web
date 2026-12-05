"use client";

import { useId, useState, type ReactNode } from "react";
import { Button, Field, Input, MoneyText } from "@/design-system/primitives";
import { Sheet, useToast } from "@/design-system/overlays";
import { cx } from "@/design-system/utils/cx";
import { DESIGN_TODAY, daysBetween } from "@/shared/ui/patterns/d5-format";

export const STALE_DAYS = 30;
export const INR0 = { maximumFractionDigits: 0 } as const;

/** Days since an ISO date, against the design "today". */
export function daysSince(iso: string): number {
  return Math.max(0, daysBetween(iso, DESIGN_TODAY));
}

export function updatedText(days: number): string {
  if (days === 0) return "Updated today";
  if (days === 1) return "Updated yesterday";
  if (days < 45) return `Updated ${days} days ago`;
  const months = Math.round(days / 30);
  return months < 12 ? `Updated ${months} months ago` : "Updated over a year ago";
}

/** Money that respects "hide amounts". */
export function Amount({
  value,
  hidden,
  className,
  exact = false,
}: {
  value: number;
  hidden: boolean;
  className?: string;
  /** Show paise; otherwise whole rupees. */
  exact?: boolean;
}) {
  if (hidden)
    return (
      <span className={cx("tabular", className)} aria-label="Amount hidden">
        ₹ ••••
      </span>
    );
  return <MoneyText amount={value} tone="neutral" format={exact ? undefined : INR0} className={cx("tabular", className)} />;
}

/** One value someone can change from a row: a bank balance, a wallet balance or a holding's current value. */
export interface BalanceTarget {
  id: string;
  title: string;
  /** "Balance" or "Current value". */
  label: string;
  amount: number;
  daysOld: number;
}

/** The tappable amount at the end of a row. Opens the single-value editor. */
export function BalanceButton({
  target,
  hidden,
  onEdit,
}: {
  target: BalanceTarget;
  hidden: boolean;
  onEdit: (target: BalanceTarget) => void;
}) {
  const stale = target.daysOld > STALE_DAYS;
  return (
    <button
      type="button"
      onClick={() => onEdit(target)}
      aria-label={`${target.title}: ${target.label.toLowerCase()}, ${updatedText(target.daysOld).toLowerCase()}. Edit`}
      className="flex min-h-touch shrink-0 flex-col items-end justify-center rounded-md px-2 py-1 text-right transition-colors hover:bg-sunken"
    >
      <Amount value={target.amount} hidden={hidden} className="text-base text-text" />
      <span className={cx("text-xs", stale ? "text-warning" : "text-subtle")}>{stale ? "Check balance" : updatedText(target.daysOld)}</span>
    </button>
  );
}

/** Section heading with its total, shared by Banks, Wallets and Investments. */
export function SectionHeader({ id, title, total, hidden, action }: { id: string; title: string; total: number; hidden: boolean; action?: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-border pb-2">
      <h2 id={id} className="font-display text-xl font-semibold text-text">
        {title}
      </h2>
      <span className="flex items-baseline gap-2">
        <Amount value={total} hidden={hidden} className="text-base text-muted" />
        {action}
      </span>
    </div>
  );
}

function parseAmount(raw: string): number | null {
  const cleaned = raw.replace(/[₹,\s]/g, "");
  if (cleaned === "") return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

/** Live "+₹1,200" / "−₹300" difference against the old value. */
export function Difference({ before, raw }: { before: number; raw: string }) {
  const next = parseAmount(raw);
  if (next === null || next === before) return null;
  const diff = next - before;
  return (
    <span className={cx("text-xs tabular", diff > 0 ? "text-success" : "text-danger")}>
      {diff > 0 ? "+" : "−"}
      <MoneyText amount={Math.abs(diff)} tone="neutral" format={INR0} />
    </span>
  );
}

export { parseAmount };

/** Small sheet to change one value. */
export function EditBalanceSheet({ target, onClose }: { target: BalanceTarget | null; onClose: () => void }) {
  return (
    <Sheet open={target !== null} onOpenChange={(o) => !o && onClose()}>
      <Sheet.Content>{target ? <EditBalanceForm key={target.id} target={target} onClose={onClose} /> : null}</Sheet.Content>
    </Sheet>
  );
}

function EditBalanceForm({ target, onClose }: { target: BalanceTarget; onClose: () => void }) {
  const { toast } = useToast();
  const [raw, setRaw] = useState(String(target.amount));
  const hintId = useId();
  const invalid = raw.trim() !== "" && parseAmount(raw) === null;
  return (
    <>
      <Sheet.Title>{target.title}</Sheet.Title>
      <form
        className="mt-5 flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (invalid) return;
          toast({ title: `${target.label} updated`, tone: "success" });
          onClose();
        }}
      >
        <Field invalid={invalid}>
          <Field.Label>{target.label} (₹)</Field.Label>
          <Input
            autoFocus
            inputMode="decimal"
            enterKeyHint="done"
            autoComplete="off"
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            onFocus={(e) => e.currentTarget.select()}
            aria-describedby={hintId}
            className="font-mono text-lg tabular"
          />
          {invalid ? <Field.Error>Enter an amount in rupees, like 25000.</Field.Error> : null}
        </Field>
        <p id={hintId} className="flex items-center justify-between text-sm text-muted">
          <span>
            Was <MoneyText amount={target.amount} tone="neutral" format={INR0} className="tabular" />
          </span>
          <Difference before={target.amount} raw={raw} />
        </p>
        <Sheet.Footer>
          <Sheet.Close>Cancel</Sheet.Close>
          <Button type="submit">Save</Button>
        </Sheet.Footer>
      </form>
    </>
  );
}
