"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ITEM_TYPES, RECENT_SEARCHES, VAULT_ITEMS, type ItemType, type VaultItem } from "@/design-data/search";
import { ClockIcon, CopyIcon, SearchIcon, StarFilledIcon, XIcon } from "@/design-system/icons";
import { useToast } from "@/design-system/overlays";
import { Button, IconButton } from "@/design-system/primitives";
import { EmptyState } from "@/design-system/states";
import { cx } from "@/design-system/utils/cx";
import { NavIcon } from "@/shared/ui/shell/nav-icons";

function Highlight({ text, query }: { text: string; query: string }) {
  const q = query.trim().toLowerCase();
  const at = q ? text.toLowerCase().indexOf(q) : -1;
  if (at === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <mark className="rounded-sm bg-accent-soft text-text">{text.slice(at, at + q.length)}</mark>
      {text.slice(at + q.length)}
    </>
  );
}

const CHIP =
  "inline-flex min-h-touch shrink-0 items-center rounded-pill border px-3.5 text-sm touch-manipulation transition-colors duration-[var(--pv-dur-fast)] ease-pv";

/** Full search page (design pass: in-memory synthetic items, local state only). */
export function SearchResults({ initialQuery, forceEmpty }: { initialQuery: string; forceEmpty: boolean }) {
  const { toast } = useToast();
  const [query, setQuery] = useState(initialQuery);
  const [type, setType] = useState<ItemType | "all">("all");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [recent, setRecent] = useState(forceEmpty ? [] : RECENT_SEARCHES);

  const items = forceEmpty ? [] : VAULT_ITEMS;
  const text = query.trim().toLowerCase();
  const matches = useMemo(
    () =>
      text
        ? items.filter(
            (i) =>
              (type === "all" || i.type === type) &&
              (!favoritesOnly || i.favorite) &&
              `${i.title} ${i.subtitle}`.toLowerCase().includes(text),
          )
        : [],
    [items, text, type, favoritesOnly],
  );
  const groups = ITEM_TYPES.map((t) => ({ ...t, items: matches.filter((m) => m.type === t.id) })).filter((g) => g.items.length > 0);

  const chips: { id: ItemType | "all"; label: string }[] = [{ id: "all", label: "All" }, ...ITEM_TYPES];

  return (
    <div>
      <form role="search" onSubmit={(e) => e.preventDefault()} className="relative">
        <label htmlFor="search-q" className="sr-only">
          Search your vault
        </label>
        <SearchIcon size={20} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
        <input
          id="search-q"
          type="search"
          autoFocus
          autoComplete="off"
          spellCheck={false}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Passwords, cards, documents, notes…"
          className="h-14 w-full rounded-md border border-border-strong bg-raised pr-4 pl-12 text-lg text-text placeholder:text-subtle"
        />
      </form>

      <div role="group" aria-label="Filter by type" className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {chips.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={type === c.id}
            onClick={() => setType(c.id)}
            className={cx(CHIP, type === c.id ? "border-text bg-text text-surface" : "border-border text-muted hover:text-text")}
          >
            {c.label}
          </button>
        ))}
        <button
          type="button"
          aria-pressed={favoritesOnly}
          onClick={() => setFavoritesOnly((f) => !f)}
          className={cx(CHIP, "gap-1.5", favoritesOnly ? "border-accent bg-accent-soft text-accent" : "border-border text-muted hover:text-text")}
        >
          <StarFilledIcon size={14} />
          Favorites only
        </button>
      </div>

      <p role="status" className="mt-6 text-sm text-muted">
        {text ? `${matches.length} ${matches.length === 1 ? "result" : "results"} for “${query.trim()}”` : ""}
      </p>

      {!text ? (
        recent.length > 0 ? (
          <section aria-labelledby="recent-searches" className="mt-2">
            <div className="flex items-center justify-between">
              <h2 id="recent-searches" className="text-sm font-medium text-muted">
                Recent searches
              </h2>
              <Button variant="ghost" size="sm" onClick={() => setRecent([])}>
                Clear
              </Button>
            </div>
            <ul className="mt-1 divide-y divide-border border-y border-border">
              {recent.map((r) => (
                <li key={r} className="flex items-center">
                  <button
                    type="button"
                    onClick={() => setQuery(r)}
                    className="flex min-h-14 flex-1 items-center gap-3 text-left text-text hover:text-accent"
                  >
                    <ClockIcon size={18} className="text-subtle" />
                    {r}
                  </button>
                  <IconButton label={`Remove “${r}” from recent searches`} icon={<XIcon size={16} />} onClick={() => setRecent((all) => all.filter((x) => x !== r))} />
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-subtle">Recent searches stay on this device, encrypted.</p>
          </section>
        ) : (
          <EmptyState
            className="mt-10"
            icon={<SearchIcon size={20} />}
            title={forceEmpty ? "Nothing to search yet" : "Search everything in your vault"}
            description={
              forceEmpty
                ? "Once you add passwords, cards or documents, you can find them here."
                : "Search runs on this device. Passwords, card numbers and ID numbers are never indexed."
            }
            action={forceEmpty ? <Button href="/passwords">Add a password</Button> : undefined}
          />
        )
      ) : groups.length === 0 ? (
        <EmptyState
          className="mt-10"
          icon={<SearchIcon size={20} />}
          title={`No matches for “${query.trim()}”`}
          description="Try fewer letters, another word, or clear the filters."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setType("all");
                setFavoritesOnly(false);
              }}
            >
              Clear filters
            </Button>
          }
        />
      ) : (
        <div className="mt-2 flex flex-col gap-8">
          {groups.map((g) => (
            <section key={g.id} aria-labelledby={`group-${g.id}`}>
              <h2 id={`group-${g.id}`} className="flex items-baseline gap-2 font-display text-lg font-medium text-text">
                {g.label}
                <span className="font-sans text-sm font-normal text-subtle tabular">{g.items.length}</span>
              </h2>
              <ul className="mt-2 divide-y divide-border border-y border-border">
                {g.items.map((item: VaultItem) => (
                  <li key={item.id} className="flex items-center">
                    <Link href={item.href} className="flex min-h-14 min-w-0 flex-1 items-center gap-3 py-2 pr-2 hover:bg-sunken">
                      <NavIcon name={g.icon} label={g.label} size={20} className="ml-1 shrink-0 text-muted" />
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate text-base text-text">
                          <Highlight text={item.title} query={query} />
                        </span>
                        <span className="truncate text-sm text-muted">
                          <Highlight text={item.subtitle} query={query} />
                        </span>
                      </span>
                      {item.favorite ? <StarFilledIcon size={14} className="ml-auto shrink-0 text-accent" title="Favorite" /> : null}
                    </Link>
                    {item.copyLabel ? (
                      <IconButton
                        label={`Copy ${item.copyLabel.toLowerCase()} for ${item.title}`}
                        icon={<CopyIcon size={18} />}
                        onClick={() => toast({ title: `${item.copyLabel} copied`, tone: "success" })}
                      />
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
