"use client";

import Link from "next/link";
import { useState } from "react";
import { Badge, Button, DataTable, MoneyText, Skeleton, Tabs } from "@/design-system/primitives";
import { ArchiveIcon, CardIcon, MoreHorizontalIcon, PlusIcon, StarFilledIcon } from "@/design-system/icons";
import { EmptyState, ErrorState, LoadingState, LockedState, OfflineBanner } from "@/design-system/states";
import { DropdownMenu, useToast } from "@/design-system/overlays";
import { cx } from "@/design-system/utils/cx";
import { CREDIT_CARDS, DEBIT_CARDS, type CardKind, type CreditCard, type VaultCard } from "@/design-data/cards";
import { CardFormSheet } from "./card-form-sheet";
import {
  CardVisual,
  NETWORK_LABEL,
  UtilisationMeter,
  daysFromToday,
  formatDate,
  last4,
  relativeDays,
  utilisation,
} from "./parts";

export type CardsViewState = "ready" | "empty" | "loading" | "error" | "offline" | "locked";

function byFavourite<T extends VaultCard>(list: T[]) {
  return [...list].sort((a, b) => Number(b.favorite) - Number(a.favorite));
}

/** Mobile wallet: overlapping cards, each showing its top band; the last one shows in full. */
function Wallet({ cards }: { cards: VaultCard[] }) {
  return (
    <ul className="mx-auto flex max-w-[380px] flex-col md:hidden" aria-label="Cards">
      {cards.map((card, i) => (
        <li key={card.id} className={cx("relative", i > 0 && "-mt-[44%]")} style={{ zIndex: i }}>
          <Link
            href={`/cards/${card.id}`}
            aria-label={`${card.bankName} ${card.variant}, ${NETWORK_LABEL[card.network]} ending ${last4(card)}`}
            className="block rounded-[12px] shadow-2 transition-transform duration-[var(--pv-dur-fast)] ease-pv active:-translate-y-1"
          >
            <CardVisual card={card} />
          </Link>
        </li>
      ))}
    </ul>
  );
}

function CardCaption({ card }: { card: VaultCard }) {
  if (card.kind === "credit") {
    return (
      <div className="mt-3 flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-3">
          <span className="truncate text-sm text-text">{card.variant}</span>
          <MoneyText amount={card.outstanding} className="text-sm text-text" />
        </div>
        <UtilisationMeter ratio={utilisation(card)} compact />
      </div>
    );
  }
  return <p className="mt-3 truncate text-sm text-muted">{card.variant}</p>;
}

function DesktopGrid({ cards }: { cards: VaultCard[] }) {
  return (
    <ul className="hidden grid-cols-2 gap-x-8 gap-y-10 md:grid xl:grid-cols-3" aria-label="Cards">
      {cards.map((card) => (
        <li key={card.id}>
          <Link href={`/cards/${card.id}`} className="group block rounded-[12px]">
            <span className="sr-only">
              {card.bankName} {card.variant}, ending {last4(card)}
            </span>
            <span className="block transition-transform duration-[var(--pv-dur-fast)] ease-pv group-hover:-translate-y-0.5" aria-hidden="true">
              <CardVisual card={card} />
            </span>
          </Link>
          <CardCaption card={card} />
        </li>
      ))}
    </ul>
  );
}

function CardsTable({ cards, kind }: { cards: VaultCard[]; kind: CardKind }) {
  return (
    <DataTable<VaultCard>
      caption={kind === "credit" ? "Credit cards" : "Debit cards"}
      hideCaption
      rows={cards}
      getRowKey={(c) => c.id}
      columns={[
        {
          id: "card",
          header: "Card",
          isRowHeader: true,
          cell: (c) => (
            <Link href={`/cards/${c.id}`} className="inline-flex items-center gap-2 font-medium text-text underline-offset-4 hover:underline">
              {c.favorite ? <StarFilledIcon size={14} className="text-accent" aria-label="Favourite" /> : null}
              {c.bankName} {c.variant}
            </Link>
          ),
        },
        { id: "network", header: "Network", cell: (c) => NETWORK_LABEL[c.network] },
        { id: "last4", header: "Ending", cell: (c) => <span className="font-mono tabular">{last4(c)}</span> },
        { id: "exp", header: "Expires", cell: (c) => <span className="font-mono tabular">{c.expiry}</span> },
        kind === "credit"
          ? {
              id: "out",
              header: "Outstanding",
              align: "end" as const,
              cell: (c: VaultCard) => (c.kind === "credit" ? <MoneyText amount={c.outstanding} /> : null),
            }
          : {
              id: "acct",
              header: "Linked account",
              cell: (c: VaultCard) => (c.linkedAccount ? `${c.linkedAccount.label} ••${c.linkedAccount.last4}` : "Not linked"),
            },
        ...(kind === "credit"
          ? [
              {
                id: "due",
                header: "Due",
                cell: (c: VaultCard) => (c.kind === "credit" ? formatDate(c.dueDate) : null),
              },
            ]
          : []),
      ]}
    />
  );
}

function CreditSummary({ cards }: { cards: CreditCard[] }) {
  const outstanding = cards.reduce((s, c) => s + c.outstanding, 0);
  const limit = cards.reduce((s, c) => s + c.creditLimit, 0);
  return (
    <section aria-labelledby="credit-summary" className="grid gap-6 border-y border-border py-6 sm:grid-cols-[1.2fr_1fr]">
      <div>
        <h2 id="credit-summary" className="text-sm text-muted">
          Owed across {cards.length} cards
        </h2>
        <MoneyText amount={outstanding} className="mt-1 block font-display text-3xl text-text" />
        <p className="mt-1 text-sm text-muted">
          A liability, not counted as money you have. Limits total <MoneyText amount={limit} format={{ maximumFractionDigits: 0 }} />.
        </p>
      </div>
      <div className="self-end">
        <UtilisationMeter ratio={limit ? outstanding / limit : 0} />
        <p className="mt-2 text-xs text-muted">The line marks 30%, a common guide for keeping utilisation low.</p>
      </div>
    </section>
  );
}

type Due = { id: string; date: string; title: string; amount: number; kind: "due" | "statement" | "emi"; href: string };

function DuesTimeline({ cards }: { cards: CreditCard[] }) {
  const items: Due[] = cards.flatMap((c) => {
    const name = `${c.bankName} ${c.variant}`;
    const list: Due[] = [
      { id: `${c.id}-due`, date: c.dueDate, title: `${name} payment due`, amount: c.outstanding, kind: "due", href: `/cards/${c.id}` },
      { id: `${c.id}-st`, date: c.nextStatement, title: `${name} statement`, amount: 0, kind: "statement", href: `/cards/${c.id}` },
    ];
    for (const e of c.emis) list.push({ id: e.id, date: c.dueDate, title: `${e.label} EMI · ${name}`, amount: e.monthly, kind: "emi", href: `/cards/${c.id}?tab=emis` });
    return list;
  });
  items.sort((a, b) => a.date.localeCompare(b.date));
  return (
    <section aria-labelledby="dues-title">
      <h2 id="dues-title" className="font-display text-xl text-text">
        Coming up
      </h2>
      <ol className="mt-4 border-l border-border">
        {items.slice(0, 8).map((d) => {
          const days = daysFromToday(d.date);
          const overdue = d.kind === "due" && days < 0 && d.amount > 0;
          return (
            <li key={d.id} className="relative pb-5 pl-5 last:pb-0">
              <span
                aria-hidden="true"
                className={cx(
                  "absolute top-1.5 -left-[5px] size-2.5 rounded-pill border-2 border-surface",
                  overdue ? "bg-danger" : d.kind === "due" ? "bg-accent" : "bg-border-strong",
                )}
              />
              <Link href={d.href} className="block rounded-sm hover:underline underline-offset-4">
                <span className="block text-sm text-muted tabular">
                  {formatDate(d.date, { weekday: "short", day: "numeric", month: "short" })} · {relativeDays(d.date)}
                </span>
                <span className="block text-text">{d.title}</span>
              </Link>
              <span className="mt-1 flex items-center gap-2">
                {d.amount > 0 ? <MoneyText amount={d.amount} className="text-sm text-text" /> : <span className="text-sm text-muted">Statement generates</span>}
                {overdue ? <Badge tone="danger">Overdue</Badge> : null}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Archived({ cards }: { cards: VaultCard[] }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  if (cards.length === 0) return null;
  return (
    <div className="mt-10 border-t border-border pt-4">
      <Button variant="ghost" size="sm" leadingIcon={<ArchiveIcon size={16} />} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {open ? "Hide archived" : `Show archived (${cards.length})`}
      </Button>
      {open ? (
        <ul className="mt-2 divide-y divide-border">
          {cards.map((c) => (
            <li key={c.id} className="flex min-h-14 items-center gap-3 py-2">
              <span className="min-w-0 flex-1 truncate text-muted">
                {c.bankName} {c.variant} <span className="font-mono">••{last4(c)}</span>
              </span>
              <Button variant="secondary" size="sm" onClick={() => toast({ title: "Card restored", tone: "success" })}>
                Restore
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function KindPanel({ kind, view }: { kind: CardKind; view: "grid" | "list" }) {
  const all: VaultCard[] = kind === "debit" ? DEBIT_CARDS : CREDIT_CARDS;
  const active = byFavourite(all.filter((c) => !c.archived));
  const archived = all.filter((c) => c.archived);
  return (
    <div className="flex flex-col gap-8">
      {kind === "credit" ? <CreditSummary cards={active as CreditCard[]} /> : null}
      <div className={cx(kind === "credit" && "grid gap-10 lg:grid-cols-[1fr_18rem]")}>
        <div>
          <Wallet cards={active} />
          {view === "grid" ? (
            <DesktopGrid cards={active} />
          ) : (
            <div className="hidden md:block">
              <CardsTable cards={active} kind={kind} />
            </div>
          )}
          <Archived cards={archived} />
        </div>
        {kind === "credit" ? <DuesTimeline cards={active as CreditCard[]} /> : null}
      </div>
    </div>
  );
}

export function CardsScreen({
  initialTab = "debit",
  state = "ready",
  initialAdding = false,
}: {
  initialTab?: CardKind;
  state?: CardsViewState;
  initialAdding?: boolean;
}) {
  const [tab, setTab] = useState<CardKind>(initialTab);
  const [view, setView] = useState<"grid" | "list">("grid");
  const [adding, setAdding] = useState(initialAdding);

  let body;
  if (state === "loading") {
    body = (
      <LoadingState label="Loading cards…">
        <div className="mx-auto grid max-w-[380px] gap-4 md:mx-0 md:max-w-none md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} shape="block" className="aspect-[85.6/53.98] w-full" />
          ))}
        </div>
      </LoadingState>
    );
  } else if (state === "error") {
    body = <ErrorState message="Your cards couldn't be opened on this device." onRetry={() => undefined} />;
  } else if (state === "locked") {
    body = <LockedState onUnlock={() => undefined} />;
  } else if (state === "empty") {
    body = (
      <EmptyState
        icon={<CardIcon size={20} />}
        title="No cards yet"
        description="Add a debit or credit card to keep its details, limits and due dates in one place."
        action={
          <Button leadingIcon={<PlusIcon size={18} />} onClick={() => setAdding(true)}>
            Add card
          </Button>
        }
      />
    );
  } else {
    body = (
      <Tabs value={tab} defaultValue={initialTab} onValueChange={(v) => setTab(v as CardKind)}>
        <Tabs.List aria-label="Card type">
          <Tabs.Tab value="debit">
            Debit <span className="ml-1.5 text-subtle tabular">{DEBIT_CARDS.filter((c) => !c.archived).length}</span>
          </Tabs.Tab>
          <Tabs.Tab value="credit">
            Credit <span className="ml-1.5 text-subtle tabular">{CREDIT_CARDS.filter((c) => !c.archived).length}</span>
          </Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="debit" className="pt-8">
          <KindPanel kind="debit" view={view} />
        </Tabs.Panel>
        <Tabs.Panel value="credit" className="pt-8">
          <KindPanel kind="credit" view={view} />
        </Tabs.Panel>
      </Tabs>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-8 pb-16 sm:px-6 md:pt-12">
      {state === "offline" ? <OfflineBanner pending={1} className="mb-6" /> : null}
      <header className="mb-6 flex items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-text">Cards</h1>
        {state === "ready" || state === "offline" ? (
          <div className="flex items-center gap-1">
            <Button leadingIcon={<PlusIcon size={18} />} onClick={() => setAdding(true)}>
              Add
            </Button>
            <DropdownMenu>
              <DropdownMenu.Trigger aria-label="More card options" tone="ghost" className="hidden size-touch px-0 md:inline-flex">
                <MoreHorizontalIcon size={20} />
              </DropdownMenu.Trigger>
              <DropdownMenu.Content side="bottom" align="end">
                <DropdownMenu.Item onSelect={() => setView(view === "grid" ? "list" : "grid")}>
                  {view === "grid" ? "Show as list" : "Show as cards"}
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu>
          </div>
        ) : null}
      </header>
      {body}
      <CardFormSheet open={adding} onOpenChange={setAdding} defaultKind={tab} />
    </div>
  );
}
