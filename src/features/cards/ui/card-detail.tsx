"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import {
  Badge,
  BarChart,
  Button,
  ChartFrame,
  DataTable,
  Field,
  IconButton,
  Input,
  LineChart,
  MoneyText,
  PasswordInput,
  Select,
  Tabs,
} from "@/design-system/primitives";
import { BankIcon, ChevronLeftIcon, InfoIcon, MoreHorizontalIcon, RefreshIcon, StarFilledIcon, StarIcon } from "@/design-system/icons";
import { ConfirmDialog, Dialog, DropdownMenu, Sheet, useToast } from "@/design-system/overlays";
import { LINKABLE_ACCOUNTS, type CreditCard, type DebitCard, type Emi, type LedgerEntry, type VaultCard } from "@/design-data/cards";
import { CardFormSheet } from "./card-form-sheet";
import {
  CopyButton,
  FlipCard,
  NETWORK_LABEL,
  Row,
  SecretRow,
  UtilisationMeter,
  daysFromToday,
  formatDate,
  groupNumber,
  relativeDays,
  utilisation,
} from "./parts";

function Section({ title, children, id }: { title: string; children: React.ReactNode; id: string }) {
  return (
    <section aria-labelledby={id} className="mt-10 first:mt-0">
      <h2 id={id} className="font-display text-xl text-text">
        {title}
      </h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function ReauthDialog({ open, onOpenChange, onConfirm }: { open: boolean; onOpenChange: (o: boolean) => void; onConfirm: () => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <Dialog.Content size="sm">
        <Dialog.Title>Confirm it&apos;s you</Dialog.Title>
        <Dialog.Description>Enter your master password to show card details. You won&apos;t be asked again for 5 minutes.</Dialog.Description>
        <form
          className="mt-5"
          onSubmit={(e) => {
            e.preventDefault();
            onConfirm();
            onOpenChange(false);
          }}
        >
          <Field>
            <Field.Label>Master password</Field.Label>
            <PasswordInput autoFocus />
          </Field>
          <Dialog.Footer>
            <Dialog.Close>Cancel</Dialog.Close>
            <Button type="submit">Show details</Button>
          </Dialog.Footer>
        </form>
      </Dialog.Content>
    </Dialog>
  );
}

function DebitLimits({ card }: { card: DebitCard }) {
  return (
    <dl className="divide-y divide-border border-y border-border">
      <Row label="ATM per day">
        <MoneyText amount={card.limits.atm} format={{ maximumFractionDigits: 0 }} />
      </Row>
      <Row label="In-store per day">
        <MoneyText amount={card.limits.pos} format={{ maximumFractionDigits: 0 }} />
      </Row>
      <Row label="Online per day">
        {card.limits.online ? <MoneyText amount={card.limits.online} format={{ maximumFractionDigits: 0 }} /> : <span className="text-muted">Turned off</span>}
      </Row>
      <Row label="Contactless">{card.contactless ? "On" : "Off"}</Row>
      <Row label="International">{card.international ? "On" : "Off"}</Row>
    </dl>
  );
}

function BillCycle({ card }: { card: CreditCard }) {
  const start = Date.parse(card.lastStatement.date);
  const end = Date.parse(card.dueDate);
  const today = Date.parse("2026-11-26");
  const pos = Math.max(0, Math.min(100, ((today - start) / (end - start)) * 100));
  return (
    <div>
      <div className="relative h-10">
        <span aria-hidden="true" className="absolute top-1/2 right-0 left-0 h-px bg-border-strong" />
        <span aria-hidden="true" className="absolute top-1/2 left-0 size-2.5 -translate-y-1/2 rounded-pill bg-text" />
        <span aria-hidden="true" className="absolute top-1/2 right-0 size-2.5 -translate-y-1/2 rounded-pill bg-accent" />
        <span aria-hidden="true" className="absolute top-1 bottom-1 w-0.5 bg-accent" style={{ left: `${pos}%` }} />
      </div>
      <div className="flex justify-between text-sm">
        <span>
          <span className="block text-muted">Statement</span>
          <span className="tabular">{formatDate(card.lastStatement.date)}</span>
        </span>
        <span className="text-center">
          <span className="block text-muted">Today</span>
          <span className="tabular">26 Nov</span>
        </span>
        <span className="text-right">
          <span className="block text-muted">Due</span>
          <span className="tabular">{formatDate(card.dueDate)}</span>
        </span>
      </div>
      <p className="mt-3 text-sm text-muted">
        Statement on the {card.statementDay}th of each month. Next one {relativeDays(card.nextStatement)} ({formatDate(card.nextStatement)}).
      </p>
    </div>
  );
}

function Overview({ card }: { card: CreditCard }) {
  const days = daysFromToday(card.dueDate);
  const available = Math.max(0, card.creditLimit - card.outstanding);
  const overLimit = card.outstanding > card.creditLimit;
  return (
    <div>
      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <p className="text-sm text-muted">Outstanding</p>
          <MoneyText amount={card.outstanding} className="mt-1 block font-display text-4xl text-text" />
          <p className="mt-2 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted">Due {formatDate(card.dueDate, { day: "numeric", month: "long" })}</span>
            {card.outstanding > 0 ? (
              <Badge tone={days < 0 ? "danger" : days <= 7 ? "warning" : "neutral"}>{days < 0 ? `Overdue by ${-days} days` : `Due ${relativeDays(card.dueDate)}`}</Badge>
            ) : (
              <Badge tone="success">Nothing to pay</Badge>
            )}
          </p>
        </div>
        <dl className="divide-y divide-border border-y border-border text-sm">
          <Row label="Minimum due">{card.minimumDue ? <MoneyText amount={card.minimumDue} /> : <span className="text-muted">Not entered</span>}</Row>
          <Row label="Available">
            {overLimit ? <span className="text-danger">Over limit</span> : <MoneyText amount={available} />}
          </Row>
          <Row label="Credit limit">
            <MoneyText amount={card.creditLimit} format={{ maximumFractionDigits: 0 }} />
          </Row>
        </dl>
      </div>
      <div className="mt-6">
        <UtilisationMeter ratio={utilisation(card)} />
      </div>

      <Section title="Bill cycle" id="cycle">
        <BillCycle card={card} />
      </Section>

      <Section title="Usage history" id="usage">
        <div className="grid gap-8 lg:grid-cols-2">
          <ChartFrame
            title="Outstanding at month end"
            description="Snapshots you recorded over the last six months."
            data={card.snapshots.map((s) => ({ label: s.label, value: s.outstanding }))}
            labelHeader="Month"
            valueHeader="Outstanding"
            format={{ style: "currency", currency: "INR", maximumFractionDigits: 0 }}
          >
            <LineChart
              title="Outstanding at month end"
              data={card.snapshots.map((s) => ({ label: s.label, value: s.outstanding }))}
              format={{ style: "currency", currency: "INR", notation: "compact" }}
            />
          </ChartFrame>
          <ChartFrame
            title="Utilisation"
            description="Outstanding as a share of the limit."
            data={card.snapshots.map((s) => ({ label: s.label, value: Math.round((s.outstanding / card.creditLimit) * 100) }))}
            labelHeader="Month"
            valueHeader="Utilisation %"
          >
            <BarChart
              title="Utilisation by month"
              data={card.snapshots.map((s) => ({ label: s.label, value: Math.round((s.outstanding / card.creditLimit) * 100) }))}
              highlightIndex={card.snapshots.length - 1}
            />
          </ChartFrame>
        </div>
      </Section>
    </div>
  );
}

const KIND_LABEL: Record<LedgerEntry["kind"], string> = { payment: "Payment", charge: "Charges", adjustment: "Adjustment" };

function Payments({ card }: { card: CreditCard }) {
  const { toast } = useToast();
  const [ledger, setLedger] = useState(card.ledger);
  const [recording, setRecording] = useState(false);
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-prose text-sm text-muted">Entries you added. Nothing here is fetched from your bank.</p>
        <Button onClick={() => setRecording(true)}>Record payment</Button>
      </div>
      <div className="mt-5">
        <DataTable<LedgerEntry>
          caption="Payments and charges"
          hideCaption
          rows={ledger}
          getRowKey={(e) => e.id}
          emptyMessage="No payments recorded yet."
          columns={[
            { id: "date", header: "Date", isRowHeader: true, cell: (e) => formatDate(e.date, { day: "numeric", month: "short", year: "numeric" }) },
            { id: "kind", header: "Type", cell: (e) => <Badge tone={e.kind === "payment" ? "success" : "neutral"}>{KIND_LABEL[e.kind]}</Badge> },
            { id: "from", header: "From", cell: (e) => e.from ?? e.note ?? "—" },
            {
              id: "amt",
              header: "Amount",
              align: "end",
              cell: (e) => <MoneyText amount={e.kind === "payment" ? -e.amount : e.amount} tone="neutral" />,
            },
          ]}
        />
      </div>
      <Sheet open={recording} onOpenChange={setRecording}>
        <Sheet.Content>
          <Sheet.Title>Record payment</Sheet.Title>
          <Sheet.Description>Lowers the outstanding amount. You can undo it.</Sheet.Description>
          <form
            className="mt-6 flex flex-col gap-5"
            onSubmit={(e) => {
              e.preventDefault();
              const amount = Number(new FormData(e.currentTarget).get("amount")) || 0;
              const entry: LedgerEntry = { id: `new-${Date.now()}`, date: "2026-11-26", kind: "payment", amount, note: "Recorded now" };
              setLedger((l) => [entry, ...l]);
              setRecording(false);
              toast({
                title: "Payment recorded",
                tone: "success",
                action: { label: "Undo", run: () => setLedger((l) => l.filter((x) => x.id !== entry.id)) },
              });
            }}
          >
            <Field required>
              <Field.Label>Amount (₹)</Field.Label>
              <Input name="amount" inputMode="decimal" className="tabular" autoFocus defaultValue={card.minimumDue ? String(card.minimumDue) : ""} />
            </Field>
            <Field>
              <Field.Label>Date</Field.Label>
              <Input type="date" defaultValue="2026-11-26" />
            </Field>
            <Field>
              <Field.Label>Paid from (optional)</Field.Label>
              <Select defaultValue="">
                <option value="">Not specified</option>
                {LINKABLE_ACCOUNTS.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label} ••{a.last4}
                  </option>
                ))}
              </Select>
            </Field>
            <Sheet.Footer>
              <Sheet.Close>Cancel</Sheet.Close>
              <Button type="submit">Record payment</Button>
            </Sheet.Footer>
          </form>
        </Sheet.Content>
      </Sheet>
    </div>
  );
}

function schedule(emi: Emi) {
  const r = emi.ratePct / 1200;
  let balance = emi.principal * (emi.monthsLeft / emi.tenureMonths);
  const months = ["Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov"];
  return Array.from({ length: emi.monthsLeft }, (_, i) => {
    const interest = balance * r;
    balance = Math.max(0, balance - (emi.monthly - interest));
    return { label: months[i % 12] ?? `M${i + 1}`, value: Math.round(balance) };
  });
}

function Emis({ card }: { card: CreditCard }) {
  const [selected, setSelected] = useState(card.emis[0]?.id ?? "");
  const emi = card.emis.find((e) => e.id === selected);
  if (card.emis.length === 0) {
    return <p className="text-muted">No EMIs on this card. EMIs you convert at the bank can be added here to track what&apos;s left.</p>;
  }
  const monthly = card.emis.reduce((s, e) => s + e.monthly, 0);
  return (
    <div>
      <p className="text-sm text-muted">
        <MoneyText amount={monthly} className="text-text" /> a month across {card.emis.length} EMIs, included in each bill.
      </p>
      <ul className="mt-4 divide-y divide-border border-y border-border">
        {card.emis.map((e) => {
          const paid = e.tenureMonths - e.monthsLeft;
          return (
            <li key={e.id}>
              <button
                type="button"
                aria-pressed={selected === e.id}
                onClick={() => setSelected(e.id)}
                className="flex w-full flex-col gap-2 px-1 py-3 text-left hover:bg-sunken aria-pressed:bg-sunken"
              >
                <span className="flex items-baseline justify-between gap-3">
                  <span className="text-text">{e.label}</span>
                  <MoneyText amount={e.monthly} className="text-text" />
                </span>
                <span className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted tabular">
                  <span>
                    Principal <MoneyText amount={e.principal} format={{ maximumFractionDigits: 0 }} />
                  </span>
                  <span>{e.ratePct === 0 ? "No-cost" : `${e.ratePct}% a year`}</span>
                  <span>
                    {e.monthsLeft} of {e.tenureMonths} months left
                  </span>
                </span>
                <span aria-hidden="true" className="h-1 w-full overflow-hidden rounded-pill bg-sunken">
                  <span className="block h-full bg-accent" style={{ width: `${(paid / e.tenureMonths) * 100}%` }} />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {emi ? (
        <div className="mt-8">
          <ChartFrame
            title={`${emi.label}: principal left`}
            description="Estimated from the rate and months left. Your bank's schedule is the source of truth."
            data={schedule(emi)}
            labelHeader="Month"
            valueHeader="Principal left"
            format={{ style: "currency", currency: "INR", maximumFractionDigits: 0 }}
          >
            <BarChart title={`${emi.label} principal left by month`} data={schedule(emi)} format={{ style: "currency", currency: "INR", notation: "compact" }} />
          </ChartFrame>
        </div>
      ) : null}
    </div>
  );
}

function Rewards({ card }: { card: CreditCard }) {
  const r = card.rewards;
  const waiver = card.feeWaiverSpend ? Math.min(1, card.yearSpend / card.feeWaiverSpend) : 0;
  return (
    <div className="grid gap-8 sm:grid-cols-2">
      <div>
        <p className="text-sm text-muted">{r.program}</p>
        <p className="mt-1 font-display text-4xl text-text tabular">{r.points.toLocaleString("en-IN")}</p>
        <p className="mt-1 text-sm text-muted">
          Worth about <MoneyText amount={r.points * r.valuePerPoint} format={{ maximumFractionDigits: 0 }} /> at {r.valuePerPoint} per point.
        </p>
        {r.expiring > 0 ? (
          <p className="mt-3 flex items-center gap-2 text-sm">
            <Badge tone="warning">Expiring</Badge>
            {r.expiring.toLocaleString("en-IN")} points on {formatDate(r.expiringOn, { day: "numeric", month: "short", year: "numeric" })}
          </p>
        ) : null}
      </div>
      <div>
        <p className="text-sm text-muted">Annual fee</p>
        <p className="mt-1 text-text">
          {card.annualFee ? <MoneyText amount={card.annualFee} format={{ maximumFractionDigits: 0 }} /> : "No annual fee"}
        </p>
        {card.feeWaiverSpend ? (
          <div className="mt-4">
            <div className="mb-1.5 flex justify-between text-sm">
              <span className="text-muted">Spend to waive the fee</span>
              <span className="tabular">{Math.round(waiver * 100)}%</span>
            </div>
            <div role="meter" aria-label="Fee waiver progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(waiver * 100)} className="h-2 overflow-hidden rounded-pill bg-sunken">
              <span className="block h-full bg-accent" style={{ width: `${waiver * 100}%` }} />
            </div>
            <p className="mt-2 text-sm text-muted">
              <MoneyText amount={card.yearSpend} format={{ maximumFractionDigits: 0 }} /> of{" "}
              <MoneyText amount={card.feeWaiverSpend} format={{ maximumFractionDigits: 0 }} /> this card year.
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function CardDetail({ card, initialTab = "overview" }: { card: VaultCard; initialTab?: string }) {
  const { toast } = useToast();
  const [flipped, setFlipped] = useState(false);
  const [verified, setVerified] = useState(false);
  const [reauth, setReauth] = useState<null | "number" | "cvv" | "expiry">(null);
  const [shown, setShown] = useState({ number: false, cvv: false, expiry: false });
  const [favorite, setFavorite] = useState(card.favorite);
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState<null | "archive" | "delete">(null);

  const setReveal = useCallback(
    (key: "number" | "cvv" | "expiry") => (next: boolean) => {
      if (next && !verified) return setReauth(key);
      setShown((s) => ({ ...s, [key]: next }));
      if (key === "cvv") setFlipped(next);
    },
    [verified],
  );

  const name = `${card.bankName} ${card.variant}`;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-6 pb-16 sm:px-6 md:pt-10">
      <Link href={card.kind === "credit" ? "/cards?tab=credit" : "/cards"} className="-ml-2 inline-flex min-h-touch items-center gap-1 rounded-sm px-2 text-sm text-muted hover:text-text">
        <ChevronLeftIcon size={16} /> Cards
      </Link>

      <div className="mt-4 grid gap-10 lg:grid-cols-[380px_1fr]">
        <aside className="lg:sticky lg:top-8 lg:self-start">
          <div className="mx-auto max-w-[380px]">
            <FlipCard card={card} flipped={flipped} cvvRevealed={shown.cvv} />
            <div className="mt-4 flex items-center justify-between">
              <Button variant="ghost" size="sm" leadingIcon={<RefreshIcon size={16} />} aria-pressed={flipped} onClick={() => setFlipped((f) => !f)}>
                {flipped ? "Show front" : "Show back"}
              </Button>
              <div className="flex items-center">
                <IconButton
                  label="Favourite"
                  aria-pressed={favorite}
                  icon={favorite ? <StarFilledIcon size={18} className="text-accent" /> : <StarIcon size={18} />}
                  onClick={() => setFavorite((f) => !f)}
                />
                <Button variant="secondary" size="sm" onClick={() => setEditing(true)}>
                  Edit
                </Button>
                <DropdownMenu>
                  <DropdownMenu.Trigger aria-label="More card actions" tone="ghost">
                    <MoreHorizontalIcon size={18} />
                  </DropdownMenu.Trigger>
                  <DropdownMenu.Content side="bottom" align="end">
                    <DropdownMenu.Item onSelect={() => setConfirm("archive")}>Archive</DropdownMenu.Item>
                    <DropdownMenu.Separator />
                    <DropdownMenu.Item tone="danger" onSelect={() => setConfirm("delete")}>
                      Delete
                    </DropdownMenu.Item>
                  </DropdownMenu.Content>
                </DropdownMenu>
              </div>
            </div>
          </div>
        </aside>

        <div className="min-w-0">
          <header>
            <h1 className="font-display text-3xl font-semibold tracking-tight text-text">{name}</h1>
            <p className="mt-1 text-sm text-muted">
              {card.kind === "credit" ? "Credit card" : "Debit card"} · {NETWORK_LABEL[card.network]} · added{" "}
              {formatDate(card.addedOn, { month: "short", year: "numeric" })}
            </p>
          </header>

          {card.kind === "credit" ? (
            <Tabs defaultValue={initialTab} className="mt-8">
              <Tabs.List aria-label="Card sections">
                <Tabs.Tab value="overview">Overview</Tabs.Tab>
                <Tabs.Tab value="payments">Payments</Tabs.Tab>
                <Tabs.Tab value="emis">EMIs</Tabs.Tab>
                <Tabs.Tab value="rewards">Rewards</Tabs.Tab>
                <Tabs.Tab value="details">Details</Tabs.Tab>
              </Tabs.List>
              <Tabs.Panel value="overview" className="pt-6">
                <Overview card={card} />
              </Tabs.Panel>
              <Tabs.Panel value="payments" className="pt-6">
                <Payments card={card} />
              </Tabs.Panel>
              <Tabs.Panel value="emis" className="pt-6">
                <Emis card={card} />
              </Tabs.Panel>
              <Tabs.Panel value="rewards" className="pt-6">
                <Rewards card={card} />
              </Tabs.Panel>
              <Tabs.Panel value="details" className="pt-6">
                <Details card={card} shown={shown} setReveal={setReveal} />
              </Tabs.Panel>
            </Tabs>
          ) : (
            <div className="mt-8">
              <Details card={card} shown={shown} setReveal={setReveal} />
              <Section title="Limits" id="limits">
                <DebitLimits card={card} />
                <p className="mt-2 text-sm text-muted">As set with your bank. Change them in your bank&apos;s app; this is a note for reference.</p>
              </Section>
            </div>
          )}
        </div>
      </div>

      <ReauthDialog
        open={reauth !== null}
        onOpenChange={(o) => !o && setReauth(null)}
        onConfirm={() => {
          setVerified(true);
          if (reauth) {
            setShown((s) => ({ ...s, [reauth]: true }));
            if (reauth === "cvv") setFlipped(true);
          }
        }}
      />
      <CardFormSheet open={editing} onOpenChange={setEditing} card={card} />
      <ConfirmDialog
        open={confirm === "archive"}
        onOpenChange={(o) => !o && setConfirm(null)}
        title="Archive this card?"
        body="It leaves your wallet and search. You can restore it from Archived at any time."
        confirmLabel="Archive"
        onConfirm={() => void toast({ title: "Card archived", tone: "neutral" })}
      />
      <ConfirmDialog
        open={confirm === "delete"}
        onOpenChange={(o) => !o && setConfirm(null)}
        tone="danger"
        title="Delete this card?"
        body="It moves to Trash for 30 days, then it's gone for good."
        confirmLabel="Delete"
        onConfirm={() => void toast({ title: "Card deleted", tone: "neutral" })}
      />
    </div>
  );
}

function Details({
  card,
  shown,
  setReveal,
}: {
  card: VaultCard;
  shown: { number: boolean; cvv: boolean; expiry: boolean };
  setReveal: (key: "number" | "cvv" | "expiry") => (next: boolean) => void;
}) {
  return (
    <div>
      <Section title="Card details" id="details">
        <dl className="divide-y divide-border border-y border-border">
          <SecretRow label="Card number" value={card.number} display={groupNumber(card.number)} tail={4} revealed={shown.number} onRevealedChange={setReveal("number")} />
          <Row label="Expiry" action={<CopyButton label="Expiry" value={card.expiry} />}>
            <span className="font-mono tabular">{card.expiry}</span>
          </Row>
          {card.cvv ? (
            <SecretRow label="CVV" value={card.cvv} revealed={shown.cvv} onRevealedChange={setReveal("cvv")} />
          ) : (
            <Row label="CVV">
              <span className="text-muted">Not stored, as recommended</span>
            </Row>
          )}
          <Row label="Name on card" action={<CopyButton label="Name" value={card.holder} />}>
            {card.holder}
          </Row>
          <Row label="Network">{NETWORK_LABEL[card.network]}</Row>
        </dl>
        <p className="mt-3 flex gap-2 text-sm text-muted">
          <InfoIcon size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          Your PIN is never stored here. Your bank will never ask for it by phone, message or email.
        </p>
      </Section>

      <Section title="Linked account" id="linked">
        {card.linkedAccount ? (
          <Link
            href={`/money/banks/${card.linkedAccount.id}`}
            className="flex min-h-14 items-center gap-3 rounded-md border border-border px-4 py-3 hover:bg-sunken"
          >
            <BankIcon size={20} className="text-muted" aria-hidden="true" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-text">{card.linkedAccount.label}</span>
              <span className="block font-mono text-sm text-muted">••{card.linkedAccount.last4}</span>
            </span>
          </Link>
        ) : (
          <p className="text-muted">Not linked to an account. Edit the card to link one.</p>
        )}
      </Section>

      <Section title="If this card is lost" id="lost">
        <div className="rounded-md border border-border bg-sunken p-4">
          <p className="text-text">Block it first, then report it.</p>
          <ol className="mt-2 list-decimal pl-5 text-sm text-muted">
            <li>Call {card.bankName} or block it in your bank&apos;s app.</li>
            <li>Ask for a replacement and note the reference number here.</li>
          </ol>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button href={`tel:${card.helpline.replace(/\s/g, "")}`} variant="primary">
              Call {card.helpline}
            </Button>
            <CopyButton label="Helpline" value={card.helpline} />
          </div>
        </div>
      </Section>

      {card.notes ? (
        <Section title="Notes" id="notes">
          <p className="text-text">{card.notes}</p>
        </Section>
      ) : null}
    </div>
  );
}
