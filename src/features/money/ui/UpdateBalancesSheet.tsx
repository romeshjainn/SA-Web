"use client";

import { useState } from "react";
import { Button, Field, Input, MoneyText } from "@/design-system/primitives";
import { Sheet, useToast } from "@/design-system/overlays";
import { cx } from "@/design-system/utils/cx";
import { BANK_ACCOUNTS } from "@/design-data/banks";
import { HOLDINGS } from "@/design-data/investments";
import { WALLETS } from "@/design-data/wallets";
import { bankTarget } from "@/features/banks/ui/BanksList";
import { holdingTarget } from "@/features/investments/ui/InvestmentsView";
import { Difference, INR0, STALE_DAYS, parseAmount, updatedText, type BalanceTarget } from "./parts";
import { walletTarget } from "./WalletsSection";

const GROUPS: { id: string; title: string; rows: BalanceTarget[] }[] = [
  { id: "banks", title: "Banks", rows: BANK_ACCOUNTS.filter((a) => !a.closed).map(bankTarget) },
  { id: "wallets", title: "Wallets", rows: WALLETS.map(walletTarget) },
  { id: "investments", title: "Investments", rows: HOLDINGS.map(holdingTarget) },
];

const ALL = GROUPS.flatMap((g) => g.rows);

/** Every balance in one place, oldest first within each group, saved together. */
export function UpdateBalancesSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <Sheet.Content side="bottom" className="md:mx-auto md:max-w-2xl">
        <UpdateBalancesForm key={String(open)} onDone={() => onOpenChange(false)} />
      </Sheet.Content>
    </Sheet>
  );
}

function UpdateBalancesForm({ onDone }: { onDone: () => void }) {
  const { toast } = useToast();
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(ALL.map((r) => [r.id, String(r.amount)])));
  const changed = ALL.filter((r) => {
    const n = parseAmount(values[r.id] ?? "");
    return n !== null && n !== r.amount;
  });
  const invalid = ALL.filter((r) => (values[r.id] ?? "").trim() !== "" && parseAmount(values[r.id] ?? "") === null);
  const stale = ALL.filter((r) => r.daysOld > STALE_DAYS).length;

  return (
    <>
      <Sheet.Title>Update balances</Sheet.Title>
      <Sheet.Description>{stale > 0 ? `${stale} haven't been updated in over a month.` : "Change any that moved, then save once."}</Sheet.Description>
      <form
        className="mt-4 flex flex-col"
        onSubmit={(e) => {
          e.preventDefault();
          if (invalid.length > 0 || changed.length === 0) return;
          toast({ title: `${changed.length} ${changed.length === 1 ? "balance" : "balances"} updated`, tone: "success" });
          onDone();
        }}
      >
        {GROUPS.map((g) => (
          <fieldset key={g.id} className="mt-4 first:mt-0">
            <legend className="text-sm font-medium text-text">{g.title}</legend>
            <ul className="mt-1 divide-y divide-border">
              {[...g.rows]
                .sort((a, b) => b.daysOld - a.daysOld)
                .map((r) => {
                  const raw = values[r.id] ?? "";
                  const bad = invalid.includes(r);
                  return (
                    <li key={r.id} className="grid grid-cols-[minmax(0,1fr)_9.5rem] items-center gap-x-3 gap-y-0.5 py-2.5 sm:grid-cols-[minmax(0,1fr)_11rem]">
                      <Field invalid={bad} className="contents">
                        <span className="min-w-0">
                          <Field.Label className="block truncate text-sm text-text">{r.title}</Field.Label>
                          <span className={cx("block text-xs", r.daysOld > STALE_DAYS ? "text-warning" : "text-subtle")}>
                            {updatedText(r.daysOld)}
                          </span>
                        </span>
                        <span className="flex flex-col items-end">
                          <Input
                            inputMode="decimal"
                            enterKeyHint="next"
                            autoComplete="off"
                            value={raw}
                            onChange={(e) => setValues((v) => ({ ...v, [r.id]: e.target.value }))}
                            onFocus={(e) => e.currentTarget.select()}
                            className="text-right font-mono tabular"
                          />
                          <span className="min-h-4">
                            {bad ? <span className="text-xs text-danger">Not a number</span> : <Difference before={r.amount} raw={raw} />}
                          </span>
                        </span>
                      </Field>
                    </li>
                  );
                })}
            </ul>
          </fieldset>
        ))}
        <Sheet.Footer className="sticky bottom-0 -mx-1 bg-raised px-1 pt-3">
          <span className="mr-auto text-sm text-muted tabular" aria-live="polite">
            {changed.length === 0 ? (
              "No changes yet"
            ) : (
              <>
                {changed.length} changed,{" "}
                <MoneyText
                  amount={changed.reduce((s, r) => s + ((parseAmount(values[r.id] ?? "") ?? r.amount) - r.amount), 0)}
                  format={INR0}
                  tone="auto"
                />
              </>
            )}
          </span>
          <Sheet.Close>Cancel</Sheet.Close>
          <Button type="submit" disabled={changed.length === 0 || invalid.length > 0}>
            Save all
          </Button>
        </Sheet.Footer>
      </form>
    </>
  );
}
