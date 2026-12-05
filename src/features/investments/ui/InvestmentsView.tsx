"use client";

import { useState } from "react";
import { Badge, Button, Field, Input, Monogram, Select, Switch, Textarea } from "@/design-system/primitives";
import { Sheet, useToast } from "@/design-system/overlays";
import { cx } from "@/design-system/utils/cx";
import { BROKERS, HOLDINGS, INVESTMENT_TYPES, typeLabel, type Holding, type InvestmentType } from "@/design-data/investments";
import { DESIGN_TODAY, formatDate, formatPercent, inr } from "@/shared/ui/patterns/d5-format";
import { Amount, BalanceButton, SectionHeader, daysSince, updatedText, type BalanceTarget } from "@/features/money/ui/parts";

const TYPE_ORDER = INVESTMENT_TYPES.map((t) => t.id);

export function holdingTarget(h: Holding): BalanceTarget {
  return { id: h.id, title: h.name, label: "Current value", amount: h.current, daysOld: daysSince(h.valuedOn) };
}

function Gain({ invested, current, hidden, className }: { invested: number; current: number; hidden: boolean; className?: string }) {
  const abs = current - invested;
  const pct = invested > 0 ? (abs / invested) * 100 : 0;
  if (hidden) return <span className={cx("text-muted", className)}>••••</span>;
  return (
    <span className={cx("tabular", abs < 0 ? "text-danger" : abs > 0 ? "text-success" : "text-muted", className)}>
      {abs >= 0 ? "+" : "−"}
      {inr(Math.abs(abs))} ({formatPercent(pct)})
    </span>
  );
}

/** Investments on the Money page: total and gain, then one row per holding. */
export function InvestmentsSection({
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
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editing, setEditing] = useState<Holding | null>(null);
  const holdings = [...HOLDINGS].sort((a, b) => TYPE_ORDER.indexOf(a.type) - TYPE_ORDER.indexOf(b.type));
  const counted = holdings.filter((h) => h.includeInNetWorth);
  const current = counted.reduce((s, h) => s + h.current, 0);
  const invested = counted.reduce((s, h) => s + h.invested, 0);
  const selected = HOLDINGS.find((h) => h.id === selectedId) ?? null;

  return (
    <section aria-labelledby="money-investments">
      <SectionHeader id="money-investments" title="Investments" total={current} hidden={hidden} />
      <p className="mt-2 text-sm text-muted">
        <Amount value={invested} hidden={hidden} className="text-text" /> put in, <Gain invested={invested} current={current} hidden={hidden} />
      </p>
      <ul className="mt-2 flex flex-col">
        {holdings.map((h) => (
          <li key={h.id} className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedId(h.id)}
              className="flex min-h-16 min-w-0 flex-1 items-center gap-4 rounded-md px-1 py-2 text-left transition-colors hover:bg-sunken"
            >
              <Monogram name={h.name} shape="square" decorative />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-base text-text">{h.name}</span>
                <span className="flex items-center gap-2 text-sm text-muted">
                  <span className="truncate">{typeLabel(h)}</span>
                  {!h.includeInNetWorth ? <Badge tone="neutral">Not counted</Badge> : null}
                </span>
              </span>
            </button>
            <BalanceButton target={holdingTarget(h)} hidden={hidden} onEdit={onEdit} />
          </li>
        ))}
      </ul>

      <HoldingSheet
        holding={selected}
        hidden={hidden}
        onClose={() => setSelectedId(null)}
        onEdit={() => {
          setEditing(selected);
          setSelectedId(null);
        }}
      />
      <HoldingFormSheet
        open={addOpen || editing !== null}
        holding={editing}
        onClose={() => {
          setEditing(null);
          onAddOpenChange(false);
        }}
      />
    </section>
  );
}

function HoldingSheet({ holding, hidden, onClose, onEdit }: { holding: Holding | null; hidden: boolean; onClose: () => void; onEdit: () => void }) {
  const h = holding;
  return (
    <Sheet open={h !== null} onOpenChange={(o) => !o && onClose()}>
      <Sheet.Content>
        {h ? (
          <>
            <Sheet.Title>{h.name}</Sheet.Title>
            <Sheet.Description>
              {typeLabel(h)}, {h.broker}
            </Sheet.Description>
            <div className="mt-6">
              <p className="font-display text-3xl font-semibold text-text">
                <Amount value={h.current} hidden={hidden} />
              </p>
              <p className="mt-1 text-sm">
                <Gain invested={h.invested} current={h.current} hidden={hidden} />
              </p>
            </div>
            <dl className="mt-6 divide-y divide-border border-y border-border text-sm">
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-muted">Put in</dt>
                <dd className="text-text">
                  <Amount value={h.invested} hidden={hidden} />
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-muted">Value as of</dt>
                <dd className={daysSince(h.valuedOn) > 30 ? "text-warning" : "text-text"}>
                  {formatDate(h.valuedOn)}
                  <span className="sr-only">, {updatedText(daysSince(h.valuedOn)).toLowerCase()}</span>
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-muted">In net worth</dt>
                <dd className="text-text">{h.includeInNetWorth ? "Counted" : "Not counted"}</dd>
              </div>
            </dl>
            {h.notes ? <p className="mt-4 text-sm text-muted">{h.notes}</p> : null}
            <Sheet.Footer>
              <Sheet.Close>Close</Sheet.Close>
              <Button onClick={onEdit}>Edit</Button>
            </Sheet.Footer>
          </>
        ) : null}
      </Sheet.Content>
    </Sheet>
  );
}

/** Add or edit a holding: just the values, plus name, type, broker and notes. */
export function HoldingFormSheet({ open, holding, onClose }: { open: boolean; holding: Holding | null; onClose: () => void }) {
  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <Sheet.Content>
        <HoldingForm key={holding?.id ?? "new"} holding={holding} onClose={onClose} />
      </Sheet.Content>
    </Sheet>
  );
}

function HoldingForm({ holding: h, onClose }: { holding: Holding | null; onClose: () => void }) {
  const { toast } = useToast();
  const [type, setType] = useState<InvestmentType>(h?.type ?? "mutual-fund");
  const isNew = h === null;
  return (
    <>
      <Sheet.Title>{isNew ? "Add investment" : "Edit investment"}</Sheet.Title>
      <form
        className="mt-6 flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          toast({ title: isNew ? "Investment added" : "Changes saved", tone: "success" });
          onClose();
        }}
      >
        <Field required>
          <Field.Label>Name</Field.Label>
          <Input defaultValue={h?.name ?? ""} placeholder="e.g. Example Flexi Cap Fund" autoComplete="off" />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field>
            <Field.Label>Type</Field.Label>
            <Select value={type} onChange={(e) => setType(e.target.value as InvestmentType)}>
              {INVESTMENT_TYPES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.singular}
                </option>
              ))}
            </Select>
          </Field>
          <Field>
            <Field.Label>Held with</Field.Label>
            <Select defaultValue={h?.broker ?? BROKERS[0]}>
              {BROKERS.map((b) => (
                <option key={b}>{b}</option>
              ))}
            </Select>
          </Field>
        </div>
        {type === "custom" ? (
          <Field>
            <Field.Label>Type name</Field.Label>
            <Input defaultValue={h?.customType ?? ""} placeholder="e.g. Provident fund" autoComplete="off" />
          </Field>
        ) : null}
        <div className="grid grid-cols-2 gap-4">
          <Field>
            <Field.Label>Put in (₹)</Field.Label>
            <Input inputMode="decimal" className="font-mono tabular" defaultValue={h ? String(h.invested) : ""} autoComplete="off" />
          </Field>
          <Field required>
            <Field.Label>Worth now (₹)</Field.Label>
            <Input inputMode="decimal" className="font-mono tabular" defaultValue={h ? String(h.current) : ""} autoComplete="off" />
          </Field>
        </div>
        <Field>
          <Field.Label>Value as of</Field.Label>
          <Input type="date" defaultValue={h?.valuedOn ?? DESIGN_TODAY} />
        </Field>
        <Switch label="Count in net worth" defaultChecked={h?.includeInNetWorth ?? true} />
        <Field>
          <Field.Label>Notes</Field.Label>
          <Textarea rows={2} defaultValue={h?.notes ?? ""} />
        </Field>
        <Sheet.Footer>
          <Sheet.Close>Cancel</Sheet.Close>
          <Button type="submit">{isNew ? "Add investment" : "Save"}</Button>
        </Sheet.Footer>
      </form>
    </>
  );
}
