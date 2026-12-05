"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Badge, Button, Input, Select, Skeleton } from "@/design-system/primitives";
import { ConfirmDialog, DropdownMenu, Sheet, useToast } from "@/design-system/overlays";
import { EmptyState, ErrorState, LockedState, OfflineBanner } from "@/design-system/states";
import { ArchiveIcon, FileIcon, MoreHorizontalIcon, PlusIcon, SearchIcon, StarFilledIcon } from "@/design-system/icons";
import { cx } from "@/design-system/utils/cx";
import { DOCUMENT_CATEGORIES, documents, type DocumentCategory, type VaultDocument } from "@/design-data/documents";
import { DocumentPage } from "./DocumentPage";
import { DocumentDetail } from "./DocumentDetail";
import { UploadFlow } from "./UploadFlow";
import { daysUntil, expiryStatus } from "./dates";

export type DocumentsViewState = "ready" | "empty" | "loading" | "error" | "offline" | "locked";

type Filter = DocumentCategory | "all" | "favorites" | "archived";

/** Category tints follow the fixed category order, so a category always keeps its colour. */
const CATEGORY_TINTS = [
  "bg-tint-1-soft text-tint-1-ink",
  "bg-tint-2-soft text-tint-2-ink",
  "bg-tint-3-soft text-tint-3-ink",
  "bg-tint-4-soft text-tint-4-ink",
  "bg-tint-5-soft text-tint-5-ink",
  "bg-tint-6-soft text-tint-6-ink",
] as const;

function tintFor(category: DocumentCategory): string {
  const i = Math.max(0, DOCUMENT_CATEGORIES.findIndex((c) => c.id === category));
  return CATEGORY_TINTS[i % CATEGORY_TINTS.length] ?? CATEGORY_TINTS[0];
}

const dayMonth = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });

/** Short expiry chip text: "Expired", "12 days", "3 Feb". */
function shortExpiry(iso: string): string {
  const d = daysUntil(iso);
  if (d < 0) return "Expired";
  if (d === 0) return "Today";
  if (d <= 30) return `${d} ${d === 1 ? "day" : "days"}`;
  return dayMonth.format(new Date(`${iso}T00:00:00Z`));
}

export function DocumentsScreen({ state = "ready", startUpload = false }: { state?: DocumentsViewState; startUpload?: boolean }) {
  const { toast } = useToast();
  const [filter, setFilter] = useState<Filter>("all");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<VaultDocument | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(startUpload);
  const [confirm, setConfirm] = useState<null | { kind: "export" | "trash"; doc: VaultDocument }>(null);

  const all = state === "empty" ? [] : documents;
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const d of all) m.set(d.category, (m.get(d.category) ?? 0) + 1);
    return m;
  }, [all]);

  const visible = all.filter((d) => {
    if (filter === "archived") return false;
    if (filter === "favorites" && !d.favorite) return false;
    if (filter !== "all" && filter !== "favorites" && d.category !== filter) return false;
    const q = query.trim().toLowerCase();
    return q === "" || `${d.title} ${d.type} ${d.issuer ?? ""} ${d.tags.join(" ")}`.toLowerCase().includes(q);
  });

  const expiring = all
    .filter((d) => d.expires && daysUntil(d.expires) <= 90)
    .sort((a, b) => daysUntil(a.expires ?? "") - daysUntil(b.expires ?? ""));

  const open = (d: VaultDocument) => {
    setSelected(d);
    setDetailOpen(true);
  };
  /** Detail actions close the sheet first, so a confirmation never stacks on top of it. */
  const ask = (kind: "export" | "trash", doc: VaultDocument) => {
    setDetailOpen(false);
    setConfirm({ kind, doc });
  };

  const header = (
    <header className="flex items-center justify-between gap-4">
      <h1 className="font-display text-3xl font-semibold tracking-tight text-text">Documents</h1>
      <div className="flex items-center gap-1">
        <Button leadingIcon={<PlusIcon size={18} />} onClick={() => setUploadOpen(true)} disabled={state === "locked"}>
          Add
        </Button>
        {all.length > 0 && state !== "locked" ? (
          <DropdownMenu>
            <DropdownMenu.Trigger aria-label="More document options" tone="ghost" className="size-touch px-0">
              <MoreHorizontalIcon size={20} />
            </DropdownMenu.Trigger>
            <DropdownMenu.Content side="bottom" align="end">
              <DropdownMenu.Item onSelect={() => setView(view === "grid" ? "list" : "grid")}>
                {view === "grid" ? "Show as list" : "Show as tiles"}
              </DropdownMenu.Item>
              <DropdownMenu.Item onSelect={() => setFilter(filter === "archived" ? "all" : "archived")}>
                {filter === "archived" ? "Hide archived" : "Show archived"}
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu>
        ) : null}
      </div>
    </header>
  );

  let body: ReactNode;
  if (state === "locked") {
    body = <LockedState className="mt-12" onUnlock={() => toast({ title: "Unlock", description: "Design preview only.", tone: "neutral" })} />;
  } else if (state === "loading") {
    body = (
      <div aria-busy="true" aria-label="Loading documents" className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {Array.from({ length: 10 }, (_, i) => (
          <div key={i} className="flex flex-col gap-2">
            <Skeleton shape="block" className="aspect-[1/1.414] h-auto w-full" />
            <Skeleton shape="line" className="w-3/4" />
            <Skeleton shape="line" className="w-1/2" />
          </div>
        ))}
      </div>
    );
  } else if (state === "error") {
    body = (
      <ErrorState
        className="mt-12"
        title="Couldn't open your documents"
        message="The encrypted index didn't load. Your files are safe; try again."
        onRetry={() => toast({ title: "Trying again", tone: "neutral" })}
      />
    );
  } else if (all.length === 0) {
    body = (
      <EmptyState
        className="mt-12"
        icon={<FileIcon size={28} />}
        title="No documents yet"
        description="Start with your passport, PAN or an insurance policy."
        action={<Button leadingIcon={<PlusIcon size={18} />} onClick={() => setUploadOpen(true)}>Add your first document</Button>}
      />
    );
  } else {
    body = (
      <>
        {expiring.length > 0 ? (
          <section aria-labelledby="renew-soon" className="mt-8">
            <h2 id="renew-soon" className="text-sm text-muted">
              Renew soon
            </h2>
            <ol className="scrollbar-none -mx-4 mt-3 flex gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
              {expiring.slice(0, 4).map((d) => {
                const days = daysUntil(d.expires ?? "");
                const urgent = days <= 30;
                return (
                  <li key={d.id} className="shrink-0">
                    <button
                      type="button"
                      onClick={() => open(d)}
                      className={cx(
                        "flex min-h-16 w-60 items-center gap-3 rounded-md px-3 py-2 text-left transition-colors duration-[var(--pv-dur-fast)] ease-pv",
                        urgent ? "bg-warning-soft hover:bg-sunken" : "bg-sunken hover:bg-raised",
                      )}
                    >
                      <span className={cx("flex size-10 shrink-0 items-center justify-center rounded-md", tintFor(d.category))}>
                        <FileIcon size={18} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm text-text">{d.title}</span>
                        <span className={cx("block text-sm tabular", days < 0 ? "text-danger" : urgent ? "text-warning" : "text-muted")}>
                          {days < 0 ? "Expired" : `In ${days} ${days === 1 ? "day" : "days"}`}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>
        ) : null}

        <div className="mt-10 flex gap-2">
          <div className="relative min-w-0 flex-1">
            <SearchIcon size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle" />
            <Input aria-label="Search documents" placeholder="Search" value={query} onChange={(e) => setQuery(e.target.value)} className="pl-10" />
          </div>
          <div className="w-36 shrink-0 sm:w-48">
            <Select aria-label="Category" value={filter} onChange={(e) => setFilter(e.target.value as Filter)}>
              <option value="all">All ({all.length})</option>
              <option value="favorites">Favourites</option>
              {DOCUMENT_CATEGORIES.filter((c) => (counts.get(c.id) ?? 0) > 0).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label} ({counts.get(c.id)})
                </option>
              ))}
              <option value="archived">Archived</option>
            </Select>
          </div>
        </div>

        <p className="sr-only" aria-live="polite">{`${visible.length} documents shown`}</p>

        {visible.length === 0 ? (
          <EmptyState
            className="mt-10"
            icon={filter === "archived" ? <ArchiveIcon size={28} /> : <SearchIcon size={28} />}
            title={filter === "archived" ? "Nothing archived" : "No documents match"}
            description={filter === "archived" ? "Archived documents stay here until you restore them." : "Try another word or category."}
          />
        ) : view === "grid" ? (
          <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {visible.map((d) => {
              const s = expiryStatus(d.expires);
              return (
                <li key={d.id}>
                  <button type="button" onClick={() => open(d)} className="group w-full rounded-lg text-left">
                    <span
                      className={cx(
                        "relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg transition-[translate] duration-[var(--pv-dur-fast)] ease-pv group-hover:-translate-y-0.5",
                        tintFor(d.category),
                      )}
                    >
                      <DocumentPage layout={d.layout} className="w-[42%] translate-y-3 shadow-1" />
                      {d.favorite ? <StarFilledIcon size={16} className="absolute left-2.5 top-2.5" /> : null}
                      {s && d.expires ? (
                        <span
                          className={cx(
                            "absolute right-2 top-2 rounded-pill px-2 py-0.5 text-xs font-medium tabular",
                            s.tone === "danger" ? "bg-danger-soft text-danger" : s.tone === "warning" ? "bg-warning-soft text-warning" : "bg-raised text-muted",
                          )}
                        >
                          {shortExpiry(d.expires)}
                        </span>
                      ) : null}
                    </span>
                    <span className="mt-2 block truncate text-sm font-medium text-text">{d.title}</span>
                    {s ? <span className="sr-only">{s.label}</span> : null}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <ul className="mt-6 divide-y divide-border border-y border-border">
            {visible.map((d) => {
              const s = expiryStatus(d.expires);
              return (
                <li key={d.id} className="flex items-center">
                  <button type="button" onClick={() => open(d)} className="flex min-h-16 min-w-0 flex-1 items-center gap-4 py-2 pr-2 text-left hover:bg-sunken">
                    <span className={cx("flex size-10 shrink-0 items-center justify-center rounded-md", tintFor(d.category))}>
                      <FileIcon size={18} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-base text-text">{d.title}</span>
                      <span className="block truncate text-sm text-muted">{d.type}</span>
                    </span>
                    {s ? <Badge tone={s.tone}>{s.label}</Badge> : null}
                  </button>
                  <DropdownMenu>
                    <DropdownMenu.Trigger aria-label={`Actions for ${d.title}`} tone="ghost" className="size-touch">
                      <MoreHorizontalIcon size={18} />
                    </DropdownMenu.Trigger>
                    <DropdownMenu.Content align="end">
                      <DropdownMenu.Item onSelect={() => open(d)}>Open</DropdownMenu.Item>
                      <DropdownMenu.Item onSelect={() => ask("export", d)}>Export…</DropdownMenu.Item>
                      <DropdownMenu.Item onSelect={() => toast({ title: "Archived", description: d.title, tone: "neutral", action: { label: "Undo", run: () => undefined } })}>Archive</DropdownMenu.Item>
                      <DropdownMenu.Separator />
                      <DropdownMenu.Item tone="danger" onSelect={() => ask("trash", d)}>Move to trash</DropdownMenu.Item>
                    </DropdownMenu.Content>
                  </DropdownMenu>
                </li>
              );
            })}
          </ul>
        )}
      </>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-8 sm:px-6 md:pt-12">
      {state === "offline" ? <OfflineBanner pending={2} className="mb-6" /> : null}
      {header}
      {body}

      <Sheet open={detailOpen} onOpenChange={setDetailOpen}>
        <Sheet.Content className={cx("md:w-[min(34rem,100vw)]")}>
          {selected ? <DocumentDetail doc={selected} onExport={() => ask("export", selected)} onTrash={() => ask("trash", selected)} /> : null}
        </Sheet.Content>
      </Sheet>

      <Sheet open={uploadOpen} onOpenChange={setUploadOpen}>
        <Sheet.Content className="md:w-[min(34rem,100vw)]">
          <UploadFlow onDone={() => setUploadOpen(false)} />
        </Sheet.Content>
      </Sheet>

      <ConfirmDialog
        open={confirm?.kind === "export"}
        onOpenChange={(o) => !o && setConfirm(null)}
        title={`Export ${confirm?.doc.title ?? "document"}?`}
        body="The exported file is not encrypted. Anyone with access to your downloads folder can open it. You'll be asked to confirm it's you first."
        confirmLabel="Export unencrypted copy"
        onConfirm={() => { toast({ title: "Exported", description: "Saved to your downloads as an unencrypted file.", tone: "neutral" }); }}
      />
      <ConfirmDialog
        open={confirm?.kind === "trash"}
        onOpenChange={(o) => !o && setConfirm(null)}
        tone="danger"
        title={`Move ${confirm?.doc.title ?? "document"} to trash?`}
        body="It stays in trash for 30 days, then it and its files are deleted for good. Links to it are kept until then."
        confirmLabel="Move to trash"
        onConfirm={() => { toast({ title: "Moved to trash", tone: "neutral", action: { label: "Undo", run: () => undefined } }); }}
      />
    </div>
  );
}
