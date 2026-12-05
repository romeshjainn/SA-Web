"use client";

import { useMemo, useState } from "react";
import { Button, Badge, IconButton, Input, Monogram, Select, Skeleton, Switch } from "@/design-system/primitives";
import { FilterIcon, KeyIcon, MoreHorizontalIcon, PlusIcon, SearchIcon, ShieldIcon, StarFilledIcon } from "@/design-system/icons";
import { DropdownMenu, Sheet } from "@/design-system/overlays";
import { EmptyState, ErrorState, LoadingState, LockedState, OfflineBanner } from "@/design-system/states";
import { useMediaQuery } from "@/design-system/a11y";
import { cx } from "@/design-system/utils/cx";
import {
  CREDENTIAL_TYPE_LABEL,
  FOLDERS,
  STRENGTH_LABEL,
  credentials,
  serviceGroups,
  type Credential,
  type CredentialType,
} from "@/design-data/passwords";
import { CredentialDetail } from "./CredentialDetail";
import { CredentialFormSheet } from "./CredentialForm";
import { GeneratorDialog } from "./Generator";
import { ageInDays, relativeAge } from "./parts";

export type PasswordsViewState = "ready" | "empty" | "loading" | "error" | "offline" | "locked";
type Sort = "name" | "recent" | "changed" | "strength";
type View = "items" | "health";

const STRENGTH_ORDER = { weak: 0, fair: 1, strong: 2, "very-strong": 3 } as const;

function subtitle(c: Credential): string {
  if (c.type === "wifi") return c.wifi?.ssid ?? "Wi-Fi";
  if (c.type === "api-key") return c.apiKey?.service ?? "API key";
  if (c.type === "pin") return c.pinFor ?? "PIN";
  if (c.type === "note") return "Secure note";
  return c.username ?? c.email ?? c.phone ?? "";
}

function issuesOf(c: Credential): string[] {
  const out: string[] = [];
  if (c.strength === "weak") out.push("Weak");
  if (c.reusedWith.length > 0) out.push("Reused");
  if (c.secretChangedAt && ageInDays(c.secretChangedAt) > 365 && c.type !== "note") out.push("Old");
  return out;
}

export function PasswordsScreen({ state = "ready" }: { state?: PasswordsViewState }) {
  const desktop = useMediaQuery("(min-width: 1024px)");
  const [view, setView] = useState<View>("items");
  const [query, setQuery] = useState("");
  const [type, setType] = useState<CredentialType | "all" | "favorites">("all");
  const [folder, setFolder] = useState<string>("");
  const [tag, setTag] = useState<string>("");
  const [sort, setSort] = useState<Sort>("name");
  const [archived, setArchived] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>("c-google-personal");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Credential | undefined>();
  const [genOpen, setGenOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const active = credentials.filter((c) => !c.archived);
  const allTags = useMemo(() => Array.from(new Set(active.flatMap((c) => c.tags))).sort(), [active]);
  const weak = active.filter((c) => c.strength === "weak");
  const reused = active.filter((c) => c.reusedWith.length > 0);
  const old = active.filter((c) => c.secretChangedAt && c.type !== "note" && ageInDays(c.secretChangedAt) > 365);

  const filtered = credentials
    .filter((c) => c.archived === archived)
    .filter((c) => (type === "all" ? true : type === "favorites" ? c.favorite : c.type === type))
    .filter((c) => (folder ? c.folder === folder : true))
    .filter((c) => (tag ? c.tags.includes(tag) : true))
    .filter((c) => {
      const q = query.trim().toLowerCase();
      if (!q) return true;
      return [c.title, c.username, c.email, c.url, c.wifi?.ssid, ...c.tags].some((v) => v?.toLowerCase().includes(q));
    })
    .sort((a, b) => {
      if (sort === "recent") return (b.lastUsedAt ?? "").localeCompare(a.lastUsedAt ?? "");
      if (sort === "changed") return (b.secretChangedAt ?? b.updatedAt).localeCompare(a.secretChangedAt ?? a.updatedAt);
      if (sort === "strength") return STRENGTH_ORDER[a.strength ?? "very-strong"] - STRENGTH_ORDER[b.strength ?? "very-strong"];
      return a.title.localeCompare(b.title);
    });

  // Group accounts of the same service together when sorting by name.
  const sections = useMemo(() => {
    if (sort !== "name") return [{ key: "all", group: undefined, items: filtered }];
    const out: { key: string; group?: (typeof serviceGroups)[number]; items: Credential[] }[] = [];
    for (const c of filtered) {
      const g = serviceGroups.find((x) => x.id === c.groupId);
      const key = g?.id ?? c.id;
      const existing = out.find((s) => s.key === key);
      if (existing) existing.items.push(c);
      else out.push({ key, group: g, items: [c] });
    }
    return out;
  }, [filtered, sort]);

  const selected = credentials.find((c) => c.id === selectedId) ?? null;

  function open(c: Credential) {
    setSelectedId(c.id);
    if (!desktop) setSheetOpen(true);
  }
  function edit(c?: Credential) {
    setSheetOpen(false);
    setEditing(c);
    setFormOpen(true);
  }

  const flagged = new Set([...weak, ...reused, ...old].map((c) => c.id)).size;
  const activeFilters = [type !== "all", folder !== "", tag !== "", sort !== "name", archived].filter(Boolean).length;

  const header = (
    <header className="flex items-center justify-between gap-4">
      <h1 className="font-display text-3xl font-semibold tracking-tight text-text">Passwords</h1>
      <div className="flex items-center gap-1">
        <Button leadingIcon={<PlusIcon size={18} />} onClick={() => edit(undefined)}>Add</Button>
        <DropdownMenu>
          <DropdownMenu.Trigger aria-label="More password actions" tone="ghost" className="size-touch px-0">
            <MoreHorizontalIcon size={20} />
          </DropdownMenu.Trigger>
          <DropdownMenu.Content side="bottom" align="end">
            <DropdownMenu.Item onSelect={() => setGenOpen(true)}>Password generator</DropdownMenu.Item>
            <DropdownMenu.Item onSelect={() => setView("health")}>Security check</DropdownMenu.Item>
            <DropdownMenu.Item onSelect={() => setArchived((a) => !a)}>{archived ? "Hide archived" : "Show archived"}</DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu>
      </div>
    </header>
  );

  if (state === "locked") {
    return <Frame>{header}<div className="mt-16"><LockedState /></div></Frame>;
  }
  if (state === "loading") {
    return (
      <Frame>
        {header}
        <LoadingState label="Opening passwords…" className="mt-8">
          <div className="flex flex-col divide-y divide-border border-y border-border">
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="flex items-center gap-3 py-3">
                <Skeleton shape="block" className="size-10" />
                <div className="flex-1 space-y-2"><Skeleton className="w-2/5" /><Skeleton className="w-1/4" /></div>
              </div>
            ))}
          </div>
        </LoadingState>
      </Frame>
    );
  }
  if (state === "error") {
    return <Frame>{header}<div className="mt-16"><ErrorState message="Your passwords couldn't be opened. Nothing was changed." onRetry={() => undefined} /></div></Frame>;
  }
  if (state === "empty") {
    return (
      <Frame>
        {header}
        <div className="mt-16">
          <EmptyState
            icon={<KeyIcon size={20} />}
            title="No passwords yet"
            description="Add your first login, PIN or Wi-Fi password. It's encrypted before it's saved."
            action={<Button leadingIcon={<PlusIcon size={18} />} onClick={() => edit(undefined)}>Add password</Button>}
          />
        </div>
        <CredentialFormSheet open={formOpen} onOpenChange={setFormOpen} item={editing} />
      </Frame>
    );
  }

  const list = (
    <div className="min-w-0">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <SearchIcon size={18} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
          <Input
            type="search"
            aria-label="Search passwords"
            placeholder="Search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <span className="relative">
          <IconButton
            label={activeFilters > 0 ? `Filters, ${activeFilters} on` : "Filters"}
            icon={<FilterIcon size={18} />}
            aria-haspopup="dialog"
            aria-expanded={filtersOpen}
            onClick={() => setFiltersOpen(true)}
            className="border border-border"
          />
          {activeFilters > 0 ? (
            <span aria-hidden="true" className="absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-pill bg-accent text-xs text-accent-contrast tabular">
              {activeFilters}
            </span>
          ) : null}
        </span>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="text-sm text-muted" aria-live="polite">
          {filtered.length} {archived ? "archived " : ""}{filtered.length === 1 ? "item" : "items"}
        </p>
        {flagged > 0 && !archived ? (
          <button
            type="button"
            onClick={() => setView("health")}
            className="flex min-h-touch items-center gap-1.5 rounded-pill px-3 text-sm text-warning hover:bg-warning-soft"
          >
            <ShieldIcon size={16} />
            {flagged} need attention
          </button>
        ) : null}
      </div>

      {filtered.length === 0 ? (
        <div className="mt-8">
          <EmptyState title="Nothing matches" description="Try another word or clear the filters." action={<Button variant="secondary" onClick={() => { setQuery(""); setType("all"); setFolder(""); setTag(""); }}>Clear filters</Button>} />
        </div>
      ) : (
        <ul className="mt-2 border-t border-border">
          {sections.map((s) => (
            <li key={s.key} className="border-b border-border">
              {s.group && s.items.length > 1 ? (
                <div className="flex items-center gap-3 px-1 pt-3 pb-1">
                  <Monogram name={s.group.name} shape="square" decorative />
                  <div className="min-w-0 flex-1">
                    <h2 className="text-base font-medium text-text">{s.group.name}</h2>
                    <p className="text-xs text-muted">{s.items.length} accounts</p>
                  </div>
                  {s.group.favorite ? <StarFilledIcon size={16} className="text-accent" title="Favourite group" /> : null}
                </div>
              ) : null}
              <ul>
                {s.items.map((c) => {
                  const grouped = Boolean(s.group && s.items.length > 1);
                  const issues = issuesOf(c);
                  return (
                    <li key={c.id}>
                      <button
                        type="button"
                        onClick={() => open(c)}
                        aria-current={desktop && selectedId === c.id ? "true" : undefined}
                        className={cx(
                          "flex min-h-14 w-full items-center gap-3 px-1 py-2.5 text-left transition-colors duration-[var(--pv-dur-fast)] ease-pv hover:bg-sunken",
                          grouped && "pl-14",
                          desktop && selectedId === c.id && "bg-sunken",
                        )}
                      >
                        {grouped ? null : <Monogram name={s.group?.name ?? c.title} shape="square" decorative />}
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-1.5 truncate text-base text-text">
                            {grouped ? subtitle(c) : c.title}
                            {c.favorite ? <StarFilledIcon size={14} className="shrink-0 text-accent" title="Favourite" /> : null}
                          </span>
                          <span className="block truncate text-sm text-muted">
                            {grouped ? `${c.folder}${c.type !== "login" ? `, ${CREDENTIAL_TYPE_LABEL[c.type]}` : ""}` : subtitle(c)}
                          </span>
                        </span>
                        {issues.length > 0 && !archived ? (
                          <Badge tone={issues.includes("Weak") || issues.includes("Reused") ? "danger" : "warning"}>{issues[0]}</Badge>
                        ) : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ul>
      )}

    </div>
  );

  const filterSheet = (
    <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
      <Sheet.Content>
        <Sheet.Title>Filters</Sheet.Title>
        <div className="mt-5 flex flex-col gap-5">
          <div role="group" aria-label="Type" className="flex flex-wrap gap-2">
            {(["all", "favorites", "login", "pin", "wifi", "note", "api-key"] as const).map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={type === t}
                onClick={() => setType(t)}
                className={cx(
                  "min-h-touch rounded-pill border px-4 text-sm transition-colors duration-[var(--pv-dur-fast)] ease-pv",
                  type === t ? "border-accent bg-accent-soft text-accent" : "border-border text-muted hover:text-text",
                )}
              >
                {t === "all" ? "All" : t === "favorites" ? "Favourites" : CREDENTIAL_TYPE_LABEL[t]}
              </button>
            ))}
          </div>
          <Select aria-label="Folder" value={folder} onChange={(e) => setFolder(e.target.value)}>
            <option value="">All folders</option>
            {FOLDERS.map((f) => <option key={f}>{f}</option>)}
          </Select>
          <Select aria-label="Tag" value={tag} onChange={(e) => setTag(e.target.value)}>
            <option value="">All tags</option>
            {allTags.map((t) => <option key={t}>{t}</option>)}
          </Select>
          <Select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="name">Sort by name</option>
            <option value="recent">Recently used</option>
            <option value="changed">Last changed</option>
            <option value="strength">Weakest first</option>
          </Select>
          <Switch label="Show archived" checked={archived} onCheckedChange={setArchived} />
        </div>
        <Sheet.Footer>
          <Button
            variant="secondary"
            onClick={() => { setType("all"); setFolder(""); setTag(""); setSort("name"); setArchived(false); }}
          >
            Reset
          </Button>
          <Sheet.Close>Done</Sheet.Close>
        </Sheet.Footer>
      </Sheet.Content>
    </Sheet>
  );

  return (
    <Frame wide>
      {state === "offline" ? <OfflineBanner pending={2} className="mb-6" /> : null}
      {header}
      {view === "health" ? (
        <SecurityCheck weak={weak} reused={reused} old={old} total={active.length} onBack={() => setView("items")} onFix={(c) => edit(c)} />
      ) : (
        <div className="mt-8 lg:grid lg:grid-cols-[minmax(20rem,26rem)_1fr] lg:gap-10">
          {list}
          {desktop ? (
            <aside aria-label="Selected item" className="sticky top-24 hidden max-h-[calc(100dvh-8rem)] overflow-y-auto border-l border-border pl-10 lg:block">
              {selected ? (
                <CredentialDetail item={selected} onEdit={() => edit(selected)} />
              ) : (
                <p className="pt-16 text-center text-muted">Choose an item to see its details.</p>
              )}
            </aside>
          ) : null}
        </div>
      )}

      {!desktop ? (
        <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
          <Sheet.Content aria-label={selected?.title ?? "Item"}>
            <div className="flex justify-end"><Sheet.Close /></div>
            {selected ? <CredentialDetail item={selected} onEdit={() => edit(selected)} /> : null}
          </Sheet.Content>
        </Sheet>
      ) : null}
      <CredentialFormSheet open={formOpen} onOpenChange={setFormOpen} item={editing} />
      <GeneratorDialog open={genOpen} onOpenChange={setGenOpen} />
      {filterSheet}
    </Frame>
  );
}

function Frame({ children, wide }: { children: React.ReactNode; wide?: boolean }) {
  return <div className={cx("mx-auto w-full px-4 pt-8 pb-16 sm:px-6 md:pt-12", wide ? "max-w-6xl" : "max-w-3xl")}>{children}</div>;
}

function SecurityCheck({
  weak,
  reused,
  old,
  total,
  onBack,
  onFix,
}: {
  weak: Credential[];
  reused: Credential[];
  old: Credential[];
  total: number;
  onBack: () => void;
  onFix: (c: Credential) => void;
}) {
  const [tab, setTab] = useState<"weak" | "reused" | "old">("weak");
  const [breach, setBreach] = useState(false);
  const flagged = new Set([...weak, ...reused, ...old].map((c) => c.id)).size;
  const lists = { weak, reused, old };
  const labels = { weak: "Weak", reused: "Reused", old: "Older than a year" };

  return (
    <section aria-labelledby="health-title" className="mt-8 max-w-3xl">
      <Button variant="ghost" size="sm" onClick={onBack}>Back to all items</Button>
      <h2 id="health-title" className="mt-4 font-display text-2xl font-semibold text-text">Security check</h2>
      <p className="mt-1 text-base text-muted">
        {total - flagged} of {total} items look fine. Checked on this device; nothing is sent anywhere.
      </p>

      <div className="mt-6 flex h-2 overflow-hidden rounded-pill bg-border" aria-hidden="true">
        <span className="bg-success" style={{ width: `${((total - flagged) / total) * 100}%` }} />
        <span className="bg-warning" style={{ width: `${(flagged / total) * 100}%` }} />
      </div>

      <div role="tablist" aria-label="Issues" className="mt-6 grid grid-cols-3 border-y border-border">
        {(["weak", "reused", "old"] as const).map((k) => (
          <button
            key={k}
            role="tab"
            type="button"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={cx("flex min-h-16 flex-col items-start justify-center px-2 py-3 text-left", tab === k ? "border-b-2 border-accent" : "hover:bg-sunken")}
          >
            <span className="font-display text-2xl tabular text-text">{lists[k].length}</span>
            <span className="text-sm text-muted">{labels[k]}</span>
          </button>
        ))}
      </div>

      <div role="tabpanel" aria-label={labels[tab]}>
        {lists[tab].length === 0 ? (
          <p className="py-10 text-center text-muted">Nothing to fix here.</p>
        ) : (
          <ul className="divide-y divide-border">
            {lists[tab].map((c) => (
              <li key={c.id} className="flex min-h-16 items-center gap-3 py-3">
                <Monogram name={serviceGroups.find((g) => g.id === c.groupId)?.name ?? c.title} shape="square" decorative />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base text-text">{c.title} <span className="text-muted">{subtitle(c)}</span></p>
                  <p className="text-sm text-muted">
                    {tab === "weak" && c.strength ? `${STRENGTH_LABEL[c.strength]}: short or easy to guess` : null}
                    {tab === "reused" ? `Same password as ${c.reusedWith.map((id) => credentials.find((x) => x.id === id)?.title).join(", ")}` : null}
                    {tab === "old" && c.secretChangedAt ? `Last changed ${relativeAge(c.secretChangedAt)}` : null}
                  </p>
                </div>
                <Button size="sm" variant="secondary" onClick={() => onFix(c)}>Change</Button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-10 rounded-md border border-border p-4">
        <Switch
          label="Check for known breaches"
          description="Off by default. When on, only the first 5 characters of each password's hash are sent, so the service never learns your passwords."
          checked={breach}
          onCheckedChange={setBreach}
        />
        {breach ? <p className="mt-3 text-sm text-muted" aria-live="polite">Last checked: not yet. The check runs the next time you open this page online.</p> : null}
      </div>
    </section>
  );
}
