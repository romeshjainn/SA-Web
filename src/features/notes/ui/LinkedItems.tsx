"use client";

import { useMemo, useState } from "react";
import { Badge, Button, Checkbox, IconButton, Input } from "@/design-system/primitives";
import { Dialog } from "@/design-system/overlays";
import { LinkIcon, PlusIcon, SearchIcon, XIcon } from "@/design-system/icons";
import { LINK_MODULE_LABEL, linkableRecords, type LinkModule, type LinkedRecord } from "@/design-data/notes";

export interface LinkedItemsProps {
  initial: LinkedRecord[];
  /** Records that must not be offered (usually the record itself). */
  excludeId?: string;
  /**
   * "dialog" opens the picker in a dialog. "inline" expands it in place, for use inside a sheet
   * (no modal-on-modal).
   */
  picker?: "dialog" | "inline";
  headingLevel?: "h2" | "h3";
}

/** "Related" panel: linked records across modules, with unlink and a "Link to…" picker. */
export function LinkedItems({ initial, excludeId, picker = "dialog", headingLevel = "h3" }: LinkedItemsProps) {
  const [items, setItems] = useState(initial);
  const [open, setOpen] = useState(false);
  const Heading = headingLevel;
  const linkedIds = new Set(items.map((i) => i.id));

  const add = (picked: LinkedRecord[]) => {
    setItems((cur) => [...cur, ...picked.filter((p) => !cur.some((c) => c.id === p.id))]);
    setOpen(false);
  };

  return (
    <section aria-label="Related">
      <div className="flex items-center justify-between gap-3">
        <Heading className="text-sm font-medium text-muted">Related</Heading>
        <Button variant="ghost" size="sm" leadingIcon={<LinkIcon size={16} />} onClick={() => setOpen((o) => !o)} aria-expanded={picker === "inline" ? open : undefined}>
          Link to…
        </Button>
      </div>
      {items.length === 0 ? (
        <p className="mt-2 text-sm text-subtle">Nothing linked yet. Link a document, account or note to find it from here.</p>
      ) : (
        <ul className="mt-2 divide-y divide-border border-y border-border">
          {items.map((item) => (
            <li key={item.id} className="flex min-h-14 items-center gap-3 py-2">
              <Badge tone="neutral" className="shrink-0">{LINK_MODULE_LABEL[item.module]}</Badge>
              <a href={item.href} className="min-w-0 flex-1 rounded-sm">
                <span className="block truncate text-sm text-text">{item.title}</span>
                <span className="block truncate text-xs text-muted">{item.subtitle}</span>
              </a>
              <IconButton label={`Unlink ${item.title}`} icon={<XIcon size={16} />} onClick={() => setItems((cur) => cur.filter((c) => c.id !== item.id))} />
            </li>
          ))}
        </ul>
      )}

      {picker === "inline" ? (
        open ? (
          <div className="mt-3 rounded-md border border-border bg-sunken p-3">
            <LinkPickerBody exclude={new Set([...linkedIds, excludeId ?? ""])} onCancel={() => setOpen(false)} onLink={add} />
          </div>
        ) : null
      ) : (
        <Dialog open={open} onOpenChange={setOpen}>
          <Dialog.Content size="md">
            <Dialog.Close />
            <Dialog.Title>Link to…</Dialog.Title>
            <Dialog.Description>Search any record in your vault. Links work both ways.</Dialog.Description>
            <div className="mt-4">
              <LinkPickerBody exclude={new Set([...linkedIds, excludeId ?? ""])} onCancel={() => setOpen(false)} onLink={add} />
            </div>
          </Dialog.Content>
        </Dialog>
      )}
    </section>
  );
}

const FILTERS: (LinkModule | "all")[] = ["all", "documents", "vehicles", "banking", "cards", "notes", "investments"];

function LinkPickerBody({
  exclude,
  onCancel,
  onLink,
}: {
  exclude: Set<string>;
  onCancel: () => void;
  onLink: (picked: LinkedRecord[]) => void;
}) {
  const [q, setQ] = useState("");
  const [mod, setMod] = useState<LinkModule | "all">("all");
  const [picked, setPicked] = useState<string[]>([]);
  const results = useMemo(
    () =>
      linkableRecords.filter(
        (r) =>
          !exclude.has(r.id) &&
          (mod === "all" || r.module === mod) &&
          (q.trim() === "" || `${r.title} ${r.subtitle}`.toLowerCase().includes(q.trim().toLowerCase())),
      ),
    [q, mod, exclude],
  );

  return (
    <div>
      <div className="relative">
        <SearchIcon size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle" />
        <Input aria-label="Search records to link" placeholder="Search documents, accounts, notes…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-10" />
      </div>
      <div className="-mx-1 mt-3 flex gap-1.5 overflow-x-auto px-1 pb-1" role="group" aria-label="Filter by type">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={mod === f}
            onClick={() => setMod(f)}
            className="h-9 shrink-0 rounded-pill border border-border px-3 text-sm text-muted aria-pressed:border-text aria-pressed:bg-text aria-pressed:text-surface pointer-coarse:h-touch"
          >
            {f === "all" ? "All" : LINK_MODULE_LABEL[f]}
          </button>
        ))}
      </div>
      <div className="mt-2 max-h-72 overflow-y-auto">
        {results.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted">No matches. Try fewer letters or another type.</p>
        ) : (
          <ul>
            {results.map((r) => (
              <li key={r.id}>
                <Checkbox
                  label={r.title}
                  description={`${LINK_MODULE_LABEL[r.module]} · ${r.subtitle}`}
                  checked={picked.includes(r.id)}
                  onChange={(e) => setPicked((p) => (e.target.checked ? [...p, r.id] : p.filter((x) => x !== r.id)))}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>Cancel</Button>
        <Button
          leadingIcon={<PlusIcon size={16} />}
          disabled={picked.length === 0}
          onClick={() => onLink(linkableRecords.filter((r) => picked.includes(r.id)))}
        >
          {picked.length > 1 ? `Link ${picked.length} items` : "Link item"}
        </Button>
      </div>
    </div>
  );
}
