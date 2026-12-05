"use client";

import { useState } from "react";
import {
  Badge,
  Button,
  Field,
  IconButton,
  Input,
  MoneyText,
  SecretText,
  Select,
  Tabs,
  Textarea,
  formatMoney,
} from "@/design-system/primitives";
import { DropdownMenu, Sheet } from "@/design-system/overlays";
import { EmptyState } from "@/design-system/states";
import {
  CarIcon,
  CheckIcon,
  ChevronDownIcon,
  CopyIcon,
  EyeIcon,
  EyeOffIcon,
  FileIcon,
  LinkIcon,
  MoreHorizontalIcon,
  PlusIcon,
  StarFilledIcon,
  UploadIcon,
} from "@/design-system/icons";
import { vehicleTypeLabel, vehicles as allVehicles, type Vehicle } from "@/design-data/vehicles";
import { expiryStatus, formatDate, formatKm, type ExpiryStatus } from "./format";

function cx(...parts: (string | false | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

const VEHICLE_TINTS = [
  "bg-tint-3-soft text-tint-3-ink",
  "bg-tint-1-soft text-tint-1-ink",
  "bg-tint-4-soft text-tint-4-ink",
  "bg-tint-5-soft text-tint-5-ink",
  "bg-tint-2-soft text-tint-2-ink",
  "bg-tint-6-soft text-tint-6-ink",
] as const;

const monthYear = new Intl.DateTimeFormat("en-IN", { month: "short", year: "numeric", timeZone: "UTC" });

/** Compact date text for a chip: "Expired", "Today", "12 days", "Mar 2027". */
function shortWhen(iso: string, s: ExpiryStatus): string {
  if (s.days < 0) return "Expired";
  if (s.days === 0) return "Today";
  if (s.days <= 30) return `${s.days} ${s.days === 1 ? "day" : "days"}`;
  return monthYear.format(new Date(`${iso}T00:00:00Z`));
}

const CHIP_TONE: Record<ExpiryStatus["tone"], string> = {
  danger: "bg-danger-soft text-danger",
  warning: "bg-warning-soft text-warning",
  neutral: "bg-sunken text-muted",
  accent: "bg-accent-soft text-accent",
  success: "bg-success-soft text-success",
};

/** One key date as a small chip; the label and text carry the meaning, colour only reinforces it. */
function DateChip({ label, iso, verb }: { label: string; iso: string; verb?: string }) {
  const s = expiryStatus(iso, verb);
  return (
    <span className={cx("inline-flex items-center gap-1.5 rounded-pill px-2.5 py-1 text-xs", CHIP_TONE[s.tone])}>
      <span className="font-medium">{label}</span>
      <span className="tabular-nums">{shortWhen(iso, s)}</span>
    </span>
  );
}

export function VehiclesScreen({ initialId, openAdd = false }: { initialId?: string; openAdd?: boolean }) {
  const [view, setView] = useState<"active" | "archived">("active");
  const list = allVehicles.filter((v) => (view === "archived" ? v.archived : !v.archived));
  const [selectedId, setSelectedId] = useState<string>(initialId ?? allVehicles[0]?.id ?? "");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(openAdd);
  const selected = allVehicles.find((v) => v.id === selectedId);

  const select = (id: string) => {
    setSelectedId(id);
    setMobileOpen(true);
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-24 pt-8 sm:px-6 md:pt-12">
      <header className="flex items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-text">Vehicles</h1>
        <div className="flex items-center gap-1">
          <Button leadingIcon={<PlusIcon size={18} />} onClick={() => setAddOpen(true)}>
            Add
          </Button>
          <DropdownMenu>
            <DropdownMenu.Trigger aria-label="More vehicle options" tone="ghost" className="size-touch px-0">
              <MoreHorizontalIcon size={20} />
            </DropdownMenu.Trigger>
            <DropdownMenu.Content side="bottom" align="end">
              <DropdownMenu.Item onSelect={() => setView(view === "archived" ? "active" : "archived")}>
                {view === "archived" ? "Show active" : "Show archived"}
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu>
        </div>
      </header>

      <div className="mt-8 lg:grid lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-10">
        <section aria-labelledby="vehicle-list-heading">
          <h2 id="vehicle-list-heading" className={view === "archived" ? "mb-3 text-sm text-muted" : "sr-only"}>
            {view === "archived" ? "Archived" : "Your vehicles"}
          </h2>

          {list.length === 0 ? (
            <p className="py-10 text-sm text-muted">Nothing archived.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {list.map((v, i) => {
                const active = v.id === selectedId;
                return (
                  <li key={v.id}>
                    <button
                      type="button"
                      onClick={() => select(v.id)}
                      aria-current={active ? "true" : undefined}
                      className={cx(
                        "flex w-full flex-col gap-3 rounded-lg border p-4 text-left transition-colors duration-[var(--pv-dur-fast)] hover:border-border-strong",
                        active ? "border-border-strong bg-raised" : "border-border",
                      )}
                    >
                      <span className="flex items-center gap-3">
                        <span className={cx("grid size-12 shrink-0 place-items-center rounded-md", VEHICLE_TINTS[i % VEHICLE_TINTS.length])} aria-hidden>
                          <CarIcon size={22} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-1.5">
                            <span className="truncate font-medium text-text">{v.name}</span>
                            {v.favorite ? <StarFilledIcon size={14} className="shrink-0 text-accent" title="Favourite" /> : null}
                          </span>
                          <span className="mt-0.5 block truncate text-sm text-muted">
                            {v.manufacturer} {v.model} <span className="font-mono tabular-nums">••{v.registrationNumber.slice(-4)}</span>
                          </span>
                        </span>
                      </span>
                      <span className="flex flex-wrap gap-1.5">
                        <DateChip label="Insurance" iso={v.insurance.expiry} verb="Renews" />
                        {v.puc.expiry ? <DateChip label="PUC" iso={v.puc.expiry} /> : null}
                        <DateChip label="Service" iso={v.nextService.date} />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section aria-label="Vehicle details" className="hidden lg:block">
          {selected ? <VehicleDetail vehicle={selected} headingLevel="h2" /> : null}
        </section>
      </div>

      <div className="lg:hidden">
        <Sheet open={mobileOpen && !!selected} onOpenChange={setMobileOpen}>
          <Sheet.Content side="bottom">
            {selected ? (
              <>
                <Sheet.Title>{selected.name}</Sheet.Title>
                <Sheet.Description>
                  {selected.manufacturer} {selected.model}, {selected.year}
                </Sheet.Description>
                <div className="mt-4">
                  <VehicleDetail vehicle={selected} headingLevel="h3" hideHeader />
                </div>
              </>
            ) : null}
            <Sheet.Footer>
              <Sheet.Close>Done</Sheet.Close>
            </Sheet.Footer>
          </Sheet.Content>
        </Sheet>
      </div>

      <AddVehicleSheet open={addOpen} onOpenChange={setAddOpen} />
    </div>
  );
}

function VehicleDetail({
  vehicle: v,
  headingLevel: H,
  hideHeader = false,
}: {
  vehicle: Vehicle;
  headingLevel: "h2" | "h3";
  hideHeader?: boolean;
}) {
  return (
    <article>
      {hideHeader ? null : (
        <header className="flex flex-wrap items-end justify-between gap-3 pb-2">
          <div>
            <H className="font-display text-2xl font-semibold tracking-tight text-text">{v.name}</H>
            <p className="mt-1 text-sm text-muted">
              {v.manufacturer} {v.model}, {v.year}
            </p>
          </div>
          <p className="text-right">
            <span className="block font-mono text-lg tabular-nums text-text">{formatKm(v.odometerKm)}</span>
            <span className="block text-xs text-subtle">Odometer</span>
          </p>
        </header>
      )}

      <Tabs defaultValue="overview" className="mt-4">
        <Tabs.List aria-label={`${v.name} sections`}>
          <Tabs.Tab value="overview">Overview</Tabs.Tab>
          <Tabs.Tab value="service">Service</Tabs.Tab>
          <Tabs.Tab value="expenses">Expenses</Tabs.Tab>
          <Tabs.Tab value="documents">Documents</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="overview" className="pt-6">
          <Overview v={v} />
        </Tabs.Panel>
        <Tabs.Panel value="service" className="pt-6">
          <ServiceTimeline v={v} />
        </Tabs.Panel>
        <Tabs.Panel value="expenses" className="pt-6">
          <ExpenseLog v={v} />
        </Tabs.Panel>
        <Tabs.Panel value="documents" className="pt-6">
          <Documents v={v} />
        </Tabs.Panel>
      </Tabs>
    </article>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h4 className="font-display text-lg font-semibold text-text">{children}</h4>;
}

function Overview({ v }: { v: Vehicle }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const renewals = [
    { label: "Insurance", date: v.insurance.expiry, status: expiryStatus(v.insurance.expiry, "Renews") },
    ...(v.puc.expiry ? [{ label: "PUC", date: v.puc.expiry, status: expiryStatus(v.puc.expiry) }] : []),
    ...(v.fitnessExpiry ? [{ label: "Fitness", date: v.fitnessExpiry, status: expiryStatus(v.fitnessExpiry) }] : []),
    { label: "Service", date: v.nextService.date, status: expiryStatus(v.nextService.date) },
    { label: "Registration", date: v.registrationValidUntil, status: expiryStatus(v.registrationValidUntil, "Valid until") },
  ].sort((a, b) => a.status.days - b.status.days);

  return (
    <div className="space-y-10">
      <section aria-label="Renewals">
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {renewals.map((r) => (
            <li key={r.label} className={cx("rounded-md px-3 py-2.5", CHIP_TONE[r.status.tone])}>
              <p className="text-xs">{r.label}</p>
              <p className="mt-0.5 text-base font-medium tabular-nums">{shortWhen(r.date, r.status)}</p>
              <p className="sr-only">{r.status.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <SectionTitle>Registration</SectionTitle>
        <dl className="mt-3 divide-y divide-border border-y border-border text-sm">
          <SecretRow label="Registration number" value={v.registrationNumber} />
          <SecretRow label="Chassis number" value={v.chassisNumber} />
          <SecretRow label="Engine number" value={v.engineNumber} />
          <Row label="Registered on">{formatDate(v.registrationDate)}</Row>
          <Row label="RC valid until">{formatDate(v.registrationValidUntil)}</Row>
        </dl>
      </section>

      <section>
        <SectionTitle>Insurance</SectionTitle>
        <dl className="mt-3 divide-y divide-border border-y border-border text-sm">
          <Row label="Provider">{v.insurance.provider}</Row>
          <SecretRow label="Policy number" value={v.insurance.policyNumber} />
          <Row label="Cover">
            {formatDate(v.insurance.start)} to {formatDate(v.insurance.expiry)}
          </Row>
          <Row label="Premium">
            <MoneyText amount={v.insurance.premium} tone="neutral" />
          </Row>
        </dl>
      </section>

      <section>
        <button
          type="button"
          aria-expanded={moreOpen}
          aria-controls={`vehicle-more-${v.id}`}
          onClick={() => setMoreOpen((o) => !o)}
          className="flex min-h-touch w-full items-center justify-between border-t border-border text-sm text-muted hover:text-text"
        >
          Purchase and notes
          <ChevronDownIcon size={18} className={cx("transition-transform duration-[var(--pv-dur-fast)]", moreOpen && "rotate-180")} />
        </button>
        <div id={`vehicle-more-${v.id}`} hidden={!moreOpen}>
          <dl className="divide-y divide-border border-y border-border text-sm">
            <Row label="Type">{vehicleTypeLabel[v.type]}, {v.colour}</Row>
            <Row label="Bought on">{formatDate(v.purchase.date)}</Row>
            <Row label="Price">
              <MoneyText amount={v.purchase.price} tone="neutral" />
            </Row>
            <Row label="Seller">{v.purchase.seller}</Row>
            {v.puc.expiry ? null : <Row label="PUC">{v.puc.certificateNumber}</Row>}
          </dl>
          {v.notes ? <p className="mt-4 max-w-prose text-sm leading-relaxed text-muted">{v.notes}</p> : null}
        </div>
      </section>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-3">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right text-text">{children}</dd>
    </div>
  );
}

function SecretRow({ label, value }: { label: string; value: string }) {
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-1.5">
      <dt className="text-muted">{label}</dt>
      <dd className="flex items-center gap-1">
        <SecretText value={value} revealed={revealed} visibleTail={4} label={label} className="font-mono tabular-nums text-text" />
        <IconButton
          label={revealed ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          icon={revealed ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
          variant="ghost"
          onClick={() => setRevealed((r) => !r)}
        />
        <IconButton
          label={`Copy ${label.toLowerCase()}`}
          icon={copied ? <CheckIcon size={18} /> : <CopyIcon size={18} />}
          variant="ghost"
          onClick={() => setCopied(true)}
          onBlur={() => setCopied(false)}
        />
        <span aria-live="polite" className="sr-only">
          {copied ? `${label} copied` : ""}
        </span>
      </dd>
    </div>
  );
}

function ServiceTimeline({ v }: { v: Vehicle }) {
  const total = v.service.reduce((sum, s) => sum + s.cost, 0);
  if (v.service.length === 0) {
    return <EmptyState title="No service records yet" description="Log a service to start the history." level={4} />;
  }
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <SectionTitle>Service history</SectionTitle>
        <p className="text-sm text-muted">
          {v.service.length} visits · <MoneyText amount={total} tone="neutral" /> in total
        </p>
      </div>
      <ol className="mt-5 border-l border-border-strong pl-6">
        <li className="relative pb-7">
          <span className="absolute -left-[1.85rem] top-1 size-3 rounded-full border-2 border-accent bg-surface" aria-hidden />
          <p className="text-sm font-medium text-accent">Next service due</p>
          <p className="text-sm text-muted">
            {formatDate(v.nextService.date)} or at {formatKm(v.nextService.odometerKm)}, whichever comes first
          </p>
        </li>
        {v.service.map((s) => (
          <li key={s.id} className="relative pb-7 last:pb-0">
            <span className="absolute -left-[1.85rem] top-1 size-3 rounded-full bg-border-strong" aria-hidden />
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <p className="font-medium text-text">{s.type}</p>
              <MoneyText amount={s.cost} tone="neutral" className="text-sm" />
            </div>
            <p className="mt-0.5 text-sm text-muted">
              <time dateTime={s.date}>{formatDate(s.date)}</time> · <span className="font-mono tabular-nums">{formatKm(s.odometerKm)}</span> ·{" "}
              {s.workshop}
            </p>
            {s.notes ? <p className="mt-1 max-w-prose text-sm text-subtle">{s.notes}</p> : null}
          </li>
        ))}
      </ol>
      <Button variant="secondary" size="sm" className="mt-6" leadingIcon={<PlusIcon size={16} />}>
        Log a service
      </Button>
    </div>
  );
}

function ExpenseLog({ v }: { v: Vehicle }) {
  if (v.expenses.length === 0) {
    return <EmptyState title="No expenses logged" description="Fuel, tolls, parking and repairs show up here." level={4} />;
  }
  const byCategory = new Map<string, number>();
  for (const e of v.expenses) byCategory.set(e.category, (byCategory.get(e.category) ?? 0) + e.amount);
  const data = [...byCategory.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
  const total = v.expenses.reduce((s, e) => s + e.amount, 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <SectionTitle>Last 60 days</SectionTitle>
        <MoneyText amount={total} tone="neutral" className="font-mono text-lg tabular-nums" />
      </div>
      {data.length > 1 ? <SpendBars data={data} /> : null}
      <table className="w-full text-sm">
        <caption className="sr-only">Expense log</caption>
        <thead>
          <tr className="border-b border-border text-left text-xs text-subtle">
            <th scope="col" className="py-2 font-medium">Date</th>
            <th scope="col" className="py-2 font-medium">Category</th>
            <th scope="col" className="hidden py-2 font-medium sm:table-cell">Note</th>
            <th scope="col" className="py-2 text-right font-medium">Amount</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {v.expenses.map((e) => (
            <tr key={e.id}>
              <td className="py-3 text-muted">{formatDate(e.date)}</td>
              <td className="py-3 text-text">{e.category}</td>
              <td className="hidden py-3 text-muted sm:table-cell">{e.note || "—"}</td>
              <td className="py-3 text-right">
                <MoneyText amount={e.amount} tone="neutral" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <Button variant="secondary" size="sm" leadingIcon={<PlusIcon size={16} />}>
        Add expense
      </Button>
    </div>
  );
}

/** Horizontal bars, one series: labels sit above each bar so long category names never collide. */
function SpendBars({ data }: { data: { label: string; value: number }[] }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <ul aria-label="Spend by category" className="flex flex-col gap-3">
      {data.map((d, i) => (
        <li key={d.label}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate text-muted">{d.label}</span>
            <span className="text-text tabular-nums">{formatMoney(d.value, "INR", "en-IN", { maximumFractionDigits: 0 })}</span>
          </div>
          <div className="mt-1.5 h-2 w-full rounded-pill bg-sunken" aria-hidden="true">
            <div
              className={cx("h-full rounded-pill", i === 0 ? "bg-accent" : "bg-border-strong")}
              style={{ width: `${Math.max(2, (d.value / max) * 100)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

function Documents({ v }: { v: Vehicle }) {
  return (
    <div>
      <ul className="divide-y divide-border border-y border-border">
        {v.documents.map((d) => (
          <li key={d.id} className="flex min-h-touch items-center gap-3 py-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-md bg-sunken text-muted" aria-hidden>
              <FileIcon size={18} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-text">{d.title}</span>
              <span className="block text-xs text-subtle">
                Added {formatDate(d.addedOn)} · {d.sizeKb} KB
              </span>
            </span>
            <Badge tone="neutral">{d.kind}</Badge>
          </li>
        ))}
      </ul>
      <div className="mt-5 flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" leadingIcon={<UploadIcon size={16} />}>
          Upload document
        </Button>
        <Button variant="ghost" size="sm" leadingIcon={<LinkIcon size={16} />}>
          Link existing
        </Button>
      </div>
    </div>
  );
}

function AddVehicleSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <Sheet.Content>
        <Sheet.Title>Add vehicle</Sheet.Title>
        <Sheet.Description>Only a name and type are needed.</Sheet.Description>
        <form
          className="mt-6 space-y-8"
          onSubmit={(e) => {
            e.preventDefault();
            onOpenChange(false);
          }}
        >
          <fieldset className="space-y-4">
            <legend className="font-display text-lg font-semibold text-text">Basics</legend>
            <Field required>
              <Field.Label>Name</Field.Label>
              <Input name="name" placeholder="Family hatchback" autoComplete="off" />
            </Field>
            <Field>
              <Field.Label>Type</Field.Label>
              <Select name="type" defaultValue="car">
                {Object.entries(vehicleTypeLabel).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <Field.Label>Manufacturer</Field.Label>
                <Input name="manufacturer" autoComplete="off" />
              </Field>
              <Field>
                <Field.Label>Model</Field.Label>
                <Input name="model" autoComplete="off" />
              </Field>
            </div>
          </fieldset>

          <fieldset className="space-y-4">
            <legend className="font-display text-lg font-semibold text-text">Registration</legend>
            <Field>
              <Field.Label>Registration number</Field.Label>
              <Input name="reg" className="font-mono uppercase" autoComplete="off" spellCheck={false} />
              <Field.Hint>Shown masked in lists and search.</Field.Hint>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <Field.Label>Chassis number</Field.Label>
                <Input name="chassis" className="font-mono uppercase" autoComplete="off" spellCheck={false} />
              </Field>
              <Field>
                <Field.Label>Engine number</Field.Label>
                <Input name="engine" className="font-mono uppercase" autoComplete="off" spellCheck={false} />
              </Field>
            </div>
            <Field>
              <Field.Label>RC valid until</Field.Label>
              <Input name="rcValid" type="date" />
            </Field>
          </fieldset>

          <fieldset className="space-y-4">
            <legend className="font-display text-lg font-semibold text-text">Insurance and PUC</legend>
            <Field>
              <Field.Label>Insurance provider</Field.Label>
              <Input name="insurer" autoComplete="off" />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <Field.Label>Policy expires</Field.Label>
                <Input name="insExpiry" type="date" />
              </Field>
              <Field>
                <Field.Label>Premium (₹)</Field.Label>
                <Input name="premium" inputMode="decimal" autoComplete="off" />
              </Field>
            </div>
            <Field>
              <Field.Label>PUC expires</Field.Label>
              <Input name="pucExpiry" type="date" />
              <Field.Hint>Leave blank for electric vehicles.</Field.Hint>
            </Field>
          </fieldset>

          <Field>
            <Field.Label>Notes</Field.Label>
            <Textarea name="notes" rows={3} />
          </Field>

          <Sheet.Footer>
            <Sheet.Close>Cancel</Sheet.Close>
            <Button type="submit">Save vehicle</Button>
          </Sheet.Footer>
        </form>
      </Sheet.Content>
    </Sheet>
  );
}

export function VehiclesEmpty() {
  return (
    <EmptyState
      icon={<CarIcon size={24} />}
      title="No vehicles yet"
      description="Track insurance, PUC and service dates in one place."
      action={<Button leadingIcon={<PlusIcon size={18} />}>Add vehicle</Button>}
    />
  );
}
