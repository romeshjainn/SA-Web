"use client";

import { useState, type ReactNode } from "react";
import { Badge, Button, IconButton, Input, Select, Skeleton } from "@/design-system/primitives";
import { ConfirmDialog, Dialog, DropdownMenu, useToast } from "@/design-system/overlays";
import { EmptyState, ErrorState, LockedState, OfflineBanner, SaveIndicator } from "@/design-system/states";
import {
  ArchiveIcon,
  ChevronLeftIcon,
  MoreHorizontalIcon,
  NoteIcon,
  PlusIcon,
  SearchIcon,
  StarFilledIcon,
  StarIcon,
  TrashIcon,
  XIcon,
} from "@/design-system/icons";
import { cx } from "@/design-system/utils/cx";
import {
  DESIGN_TODAY,
  IDEA_STATUSES,
  LINK_MODULE_LABEL,
  TRASH_RETENTION_DAYS,
  archivedItems,
  ideas as seedIdeas,
  notes as seedNotes,
  trashedItems,
  type Idea,
  type IdeaStatus,
  type LifecycleItem,
  type Note,
} from "@/design-data/notes";
import { LinkedItems } from "./LinkedItems";

export type NotesView = "notes" | "ideas" | "archive" | "trash";
export type NotesViewState = "ready" | "empty" | "loading" | "error" | "offline" | "locked";

const DAY = 86_400_000;
const fmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
const formatDate = (iso: string) => fmt.format(new Date(`${iso}T00:00:00Z`));
const daysSince = (iso: string) => Math.round((Date.parse(`${DESIGN_TODAY}T00:00:00Z`) - Date.parse(`${iso}T00:00:00Z`)) / DAY);

const VIEWS: { id: NotesView; label: string }[] = [
  { id: "notes", label: "Notes" },
  { id: "ideas", label: "Ideas" },
  { id: "archive", label: "Archive" },
  { id: "trash", label: "Trash" },
];

/** Card tints keyed by a note's first tag, so notes on one topic share a colour. */
const TAG_DOTS = ["bg-tint-1", "bg-tint-2", "bg-tint-3", "bg-tint-4", "bg-tint-5", "bg-tint-6"] as const;
function tagDot(tag: string, allTags: string[]) {
  const i = allTags.indexOf(tag);
  return TAG_DOTS[(i < 0 ? 0 : i) % TAG_DOTS.length];
}

export function NotesScreen({
  state = "ready",
  initialView = "notes",
  initialNoteId,
  startNew = false,
}: {
  state?: NotesViewState;
  initialView?: NotesView;
  initialNoteId?: string;
  startNew?: boolean;
}) {
  const [view, setView] = useState<NotesView>(initialView);
  const [newRequest, setNewRequest] = useState(startNew ? 1 : 0);
  const ready = state === "ready" || state === "offline";

  let body: ReactNode;
  if (state === "locked") body = <LockedState className="mt-12" />;
  else if (state === "loading")
    body = (
      <div aria-busy="true" aria-label="Loading notes" className="mt-6 flex flex-col gap-4">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="flex flex-col gap-2 border-b border-border pb-4">
            <Skeleton shape="line" className="w-1/3" />
            <Skeleton shape="line" className="w-5/6" />
          </div>
        ))}
      </div>
    );
  else if (state === "error")
    body = <ErrorState className="mt-12" title="Couldn't open your notes" message="Your notes are safe. Try again in a moment." onRetry={() => undefined} />;
  else if (view === "notes")
    body = <NotesWorkspace empty={state === "empty"} initialNoteId={initialNoteId} newRequest={newRequest} onNew={() => setNewRequest((n) => n + 1)} />;
  else if (view === "ideas") body = <IdeasWorkspace empty={state === "empty"} />;
  else body = <LifecycleList kind={view} empty={state === "empty"} />;

  const title = VIEWS.find((v) => v.id === view)?.label ?? "Notes";

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-8 pb-28 sm:px-6 md:pt-12">
      {state === "offline" ? <OfflineBanner pending={1} className="mb-6" /> : null}
      <header className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-1">
          {view !== "notes" ? (
            <IconButton label="Back to notes" icon={<ChevronLeftIcon size={20} />} onClick={() => setView("notes")} className="-ml-3" />
          ) : null}
          <h1 className="truncate font-display text-3xl font-semibold tracking-tight text-text">{title}</h1>
        </div>
        <div className="flex items-center gap-1">
          {view === "notes" && ready ? (
            <Button leadingIcon={<PlusIcon size={18} />} onClick={() => setNewRequest((n) => n + 1)}>New</Button>
          ) : null}
          <DropdownMenu>
            <DropdownMenu.Trigger aria-label="More note views" tone="ghost" className="size-touch px-0">
              <MoreHorizontalIcon size={20} />
            </DropdownMenu.Trigger>
            <DropdownMenu.Content side="bottom" align="end">
              {VIEWS.filter((v) => v.id !== view).map((v) => (
                <DropdownMenu.Item key={v.id} onSelect={() => setView(v.id)}>{v.label}</DropdownMenu.Item>
              ))}
            </DropdownMenu.Content>
          </DropdownMenu>
        </div>
      </header>
      {body}
    </div>
  );
}

/* ───────────────────────── Notes: list + editor ───────────────────────── */

function NotesWorkspace({
  empty,
  initialNoteId,
  newRequest,
  onNew,
}: {
  empty: boolean;
  initialNoteId?: string;
  /** Bumped by the page's "New" button; each bump opens a blank note. */
  newRequest: number;
  onNew: () => void;
}) {
  const { toast } = useToast();
  const [list, setList] = useState<Note[]>(empty ? [] : seedNotes);
  const blank: Note = { id: "new", title: "", blocks: [{ kind: "p", text: "" }], tags: [], pinned: false, updated: DESIGN_TODAY, linked: [] };
  const [activeId, setActiveId] = useState<string | null>(newRequest > 0 ? "new" : (initialNoteId ?? null));
  const [seenRequest, setSeenRequest] = useState(newRequest);
  if (newRequest !== seenRequest) {
    setSeenRequest(newRequest);
    setActiveId("new");
  }
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState<string>("");
  const [confirmTrash, setConfirmTrash] = useState(false);

  const active = activeId === "new" ? blank : list.find((n) => n.id === activeId);
  const allTags = [...new Set(list.flatMap((n) => n.tags))].sort();
  const q = query.trim().toLowerCase();
  const shown = list.filter(
    (n) =>
      (tag === "" || n.tags.includes(tag)) &&
      (q === "" || `${n.title} ${n.blocks.map((b) => b.text).join(" ")}`.toLowerCase().includes(q)),
  );
  const pinned = shown.filter((n) => n.pinned);
  const others = shown.filter((n) => !n.pinned);

  if (list.length === 0 && !active)
    return (
      <EmptyState
        className="mt-12"
        icon={<NoteIcon size={28} />}
        title="No notes yet"
        description="Lists, plans, things to remember."
        action={<Button leadingIcon={<PlusIcon size={18} />} onClick={onNew}>Write a note</Button>}
      />
    );

  const togglePin = (id: string) => setList((l) => l.map((n) => (n.id === id ? { ...n, pinned: !n.pinned } : n)));

  const card = (n: Note) => {
    const excerpt = n.blocks.map((b) => b.text).join("\n");
    const firstTag = n.tags[0];
    return (
      <li key={n.id}>
        <button
          type="button"
          onClick={() => setActiveId(n.id)}
          className="flex h-full min-h-32 w-full flex-col gap-2 rounded-lg border border-border bg-raised p-4 text-left transition-colors duration-[var(--pv-dur-fast)] ease-pv hover:border-border-strong"
        >
          <span className="flex items-start justify-between gap-3">
            <span className="line-clamp-1 text-base font-medium text-text">{n.title || "Untitled"}</span>
            {n.pinned ? <StarFilledIcon size={14} className="mt-1 shrink-0 text-accent" title="Pinned" /> : null}
          </span>
          <span className="line-clamp-2 text-sm whitespace-pre-line text-muted">{excerpt}</span>
          <span className="mt-auto flex items-center gap-2 pt-1 text-xs text-subtle">
            {firstTag ? (
              <>
                <span aria-hidden="true" className={cx("size-2 rounded-pill", tagDot(firstTag, allTags))} />
                <span>#{firstTag}</span>
                <span aria-hidden="true">·</span>
              </>
            ) : null}
            <span className="tabular">{formatDate(n.updated)}</span>
          </span>
        </button>
      </li>
    );
  };

  if (active)
    return (
      <section aria-label="Editor" className="mt-6">
        <NoteEditor
          key={active.id}
          note={active}
          onBack={() => setActiveId(null)}
          onPin={() => togglePin(active.id)}
          onArchive={() => {
            setList((l) => l.filter((n) => n.id !== active.id));
            setActiveId(null);
            toast({ title: "Archived", description: active.title, tone: "neutral", action: { label: "Undo", run: () => setList(seedNotes) } });
          }}
          onTrash={() => setConfirmTrash(true)}
        />
        <ConfirmDialog
          open={confirmTrash}
          onOpenChange={setConfirmTrash}
          tone="danger"
          title="Move this note to trash?"
          body={`You can restore it from Trash for ${TRASH_RETENTION_DAYS} days.`}
          confirmLabel="Move to trash"
          onConfirm={() => {
            setList((l) => l.filter((n) => n.id !== activeId));
            setActiveId(null);
            toast({ title: "Moved to trash", tone: "neutral" });
          }}
        />
      </section>
    );

  return (
    <div className="mt-6">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <SearchIcon size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle" />
          <Input type="search" aria-label="Search notes" placeholder="Search" value={query} onChange={(e) => setQuery(e.target.value)} className="pl-10" />
        </div>
        {allTags.length ? (
          <div className="w-36 shrink-0 sm:w-44">
            <Select aria-label="Filter by tag" value={tag} onChange={(e) => setTag(e.target.value)}>
              <option value="">All tags</option>
              {allTags.map((t) => (
                <option key={t} value={t}>#{t}</option>
              ))}
            </Select>
          </div>
        ) : null}
      </div>
      <p className="sr-only" aria-live="polite">{`${shown.length} notes`}</p>
      {shown.length ? (
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-label="Notes">
          {[...pinned, ...others].map(card)}
        </ul>
      ) : (
        <p className="py-12 text-center text-sm text-muted">No notes match.</p>
      )}
    </div>
  );
}

function ToolIcon({ d }: { d: string }) {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

const TOOLS = [
  { id: "bold", label: "Bold", d: "M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z" },
  { id: "italic", label: "Italic", d: "M14 5h-4M14 19h-4M14 5l-4 14" },
  { id: "heading", label: "Heading", d: "M6 5v14M18 5v14M6 12h12" },
  { id: "list", label: "Bulleted list", d: "M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" },
  { id: "check", label: "Checklist", d: "M4 6l1.5 1.5L8 5M11 6h9M4 12l1.5 1.5L8 11M11 12h9M11 18h9M4.5 18h.01" },
  { id: "quote", label: "Quote", d: "M6 7h4v4H6zM6 11c0 3-1 5-2 6M14 7h4v4h-4zM14 11c0 3-1 5-2 6" },
  { id: "link", label: "Link", d: "M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1" },
] as const;

function NoteEditor({
  note,
  onBack,
  onPin,
  onArchive,
  onTrash,
}: {
  note: Note;
  onBack: () => void;
  onPin: () => void;
  onArchive: () => void;
  onTrash: () => void;
}) {
  const [title, setTitle] = useState(note.title);
  const [pressed, setPressed] = useState<string[]>([]);
  const [tags, setTags] = useState(note.tags);
  const [tagDraft, setTagDraft] = useState("");
  const [checks, setChecks] = useState(note.blocks.map((b) => (b.kind === "check" ? b.done : false)));

  return (
    <div className="flex flex-col">
      <div className="flex items-center gap-2 border-b border-border py-2">
        <Button variant="ghost" size="sm" leadingIcon={<ChevronLeftIcon size={18} />} onClick={onBack}>
          All notes
        </Button>
        <SaveIndicator status="saved" className="ml-auto" />
        <IconButton label={note.pinned ? "Unpin note" : "Pin note"} aria-pressed={note.pinned} icon={note.pinned ? <StarFilledIcon size={18} /> : <StarIcon size={18} />} onClick={onPin} />
        <DropdownMenu>
          <DropdownMenu.Trigger aria-label="Note actions" tone="ghost" className="size-touch">
            <MoreHorizontalIcon size={18} />
          </DropdownMenu.Trigger>
          <DropdownMenu.Content align="end">
            <DropdownMenu.Item onSelect={onPin}>{note.pinned ? "Unpin" : "Pin to top"}</DropdownMenu.Item>
            <DropdownMenu.Item onSelect={onArchive}>Archive</DropdownMenu.Item>
            <DropdownMenu.Separator />
            <DropdownMenu.Item tone="danger" onSelect={onTrash}>Move to trash</DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu>
      </div>

      <div role="toolbar" aria-label="Formatting" className="scrollbar-none flex gap-0.5 overflow-x-auto border-b border-border py-1">
        {TOOLS.map((t) => (
          <IconButton
            key={t.id}
            label={t.label}
            aria-pressed={pressed.includes(t.id)}
            icon={<ToolIcon d={t.d} />}
            onClick={() => setPressed((p) => (p.includes(t.id) ? p.filter((x) => x !== t.id) : [...p, t.id]))}
            className="shrink-0 aria-pressed:bg-sunken aria-pressed:text-text"
          />
        ))}
      </div>

      <div className="xl:grid xl:grid-cols-[1fr_18rem]">
        <article className="min-w-0 py-6 xl:pr-8">
          <label className="sr-only" htmlFor="note-title">Title</label>
          <input
            id="note-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title"
            className="w-full bg-transparent font-display text-2xl font-semibold tracking-tight text-text placeholder:text-subtle focus-visible:outline-none"
          />
          <div
            role="textbox"
            aria-multiline="true"
            aria-label="Note"
            contentEditable
            suppressContentEditableWarning
            className="mt-4 flex min-h-64 max-w-[68ch] flex-col gap-3 text-base leading-relaxed text-text focus-visible:outline-none"
          >
            {note.blocks.map((b, i) => {
              if (b.kind === "h") return <h3 key={i} className="mt-2 font-display text-lg font-semibold">{b.text}</h3>;
              if (b.kind === "li") return <p key={i} className="pl-5 before:-ml-4 before:mr-2.5 before:text-subtle before:content-['–']">{b.text}</p>;
              if (b.kind === "quote") return <blockquote key={i} className="border-l-2 border-accent pl-4 text-muted">{b.text}</blockquote>;
              if (b.kind === "check")
                return (
                  <p key={i} className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      contentEditable={false}
                      aria-label={b.text}
                      checked={checks[i] ?? false}
                      onChange={() => setChecks((c) => c.map((v, j) => (j === i ? !v : v)))}
                      className="mt-1 size-4 accent-[var(--pv-accent)]"
                    />
                    <span className={checks[i] ? "text-subtle line-through" : undefined}>{b.text}</span>
                  </p>
                );
              return <p key={i}>{b.text || <span className="text-subtle">Start writing…</span>}</p>;
            })}
          </div>
        </article>

        <aside aria-label="Note details" className="flex flex-col gap-6 border-t border-border py-6 xl:border-l xl:border-t-0 xl:px-5">
          <p className="text-xs text-subtle">Edited {formatDate(note.updated)}</p>
          <section aria-labelledby="note-tags">
            <h3 id="note-tags" className="text-sm font-medium text-muted">Tags</h3>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {tags.map((t) => (
                <li key={t}>
                  <span className="inline-flex h-8 items-center gap-1 rounded-pill bg-sunken pl-3 text-sm text-text">
                    #{t}
                    <button type="button" aria-label={`Remove tag ${t}`} onClick={() => setTags((c) => c.filter((x) => x !== t))} className="flex size-8 items-center justify-center rounded-pill text-subtle hover:text-text">
                      <XIcon size={14} />
                    </button>
                  </span>
                </li>
              ))}
            </ul>
            <form
              className="mt-2"
              onSubmit={(e) => {
                e.preventDefault();
                const t = tagDraft.trim().replace(/^#/, "");
                if (t && !tags.includes(t)) setTags((c) => [...c, t]);
                setTagDraft("");
              }}
            >
              <Input aria-label="Add a tag" placeholder="Add a tag" value={tagDraft} onChange={(e) => setTagDraft(e.target.value)} />
            </form>
          </section>
          <LinkedItems initial={note.linked} excludeId={note.id} picker="dialog" />
        </aside>
      </div>
    </div>
  );
}

/* ───────────────────────── Ideas ───────────────────────── */

const STATUS_TONE: Record<IdeaStatus, "neutral" | "accent" | "success" | "warning"> = {
  spark: "accent",
  exploring: "neutral",
  "in-progress": "warning",
  parked: "neutral",
  done: "success",
};

function IdeasWorkspace({ empty }: { empty: boolean }) {
  const { toast } = useToast();
  const [items, setItems] = useState<Idea[]>(empty ? [] : seedIdeas);
  const [draft, setDraft] = useState("");
  const [layout, setLayout] = useState<"list" | "board">("list");
  const [status, setStatus] = useState<IdeaStatus | "all">("all");

  const capture = () => {
    const text = draft.trim();
    if (!text) return;
    setItems((c) => [{ id: `new-${c.length}`, text, status: "spark", collection: "Inbox", tags: [], starred: false, created: DESIGN_TODAY }, ...c]);
    setDraft("");
    toast({ title: "Idea captured", tone: "success" });
  };
  const setIdea = (id: string, patch: Partial<Idea>) => setItems((c) => c.map((i) => (i.id === id ? { ...i, ...patch } : i)));

  const card = (i: Idea) => (
    <li key={i.id} className="flex items-start gap-2 border-b border-border py-3">
      <IconButton
        label={i.starred ? "Unstar idea" : "Star idea"}
        aria-pressed={i.starred}
        icon={i.starred ? <StarFilledIcon size={18} className="text-accent" /> : <StarIcon size={18} />}
        onClick={() => setIdea(i.id, { starred: !i.starred })}
      />
      <div className="min-w-0 flex-1 pt-2.5">
        <p className="text-base text-text">{i.text}</p>
        <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
          {layout === "list" ? <Badge tone={STATUS_TONE[i.status]}>{IDEA_STATUSES.find((s) => s.id === i.status)?.label}</Badge> : null}
          <span>{i.collection}</span>
          <span className="tabular text-subtle">{formatDate(i.created)}</span>
        </p>
      </div>
      <DropdownMenu>
        <DropdownMenu.Trigger aria-label={`Actions for idea: ${i.text}`} tone="ghost" className="size-touch">
          <MoreHorizontalIcon size={18} />
        </DropdownMenu.Trigger>
        <DropdownMenu.Content align="end">
          {IDEA_STATUSES.filter((s) => s.id !== i.status).map((s) => (
            <DropdownMenu.Item key={s.id} onSelect={() => setIdea(i.id, { status: s.id })}>Move to {s.label}</DropdownMenu.Item>
          ))}
          <DropdownMenu.Separator />
          <DropdownMenu.Item onSelect={() => toast({ title: "Converted to note", description: i.text, tone: "success" })}>Convert to note</DropdownMenu.Item>
          <DropdownMenu.Item onSelect={() => toast({ title: "Reminder created", description: "Design preview only.", tone: "success" })}>Turn into reminder</DropdownMenu.Item>
          <DropdownMenu.Item onSelect={() => setItems((c) => c.filter((x) => x.id !== i.id))}>Archive</DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu>
    </li>
  );

  const filtered = items.filter((i) => status === "all" || i.status === status);

  return (
    <div className="mt-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          capture();
        }}
        className="flex gap-2"
      >
        <label htmlFor="idea-capture" className="sr-only">New idea</label>
        <Input id="idea-capture" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="What's the idea?" className="h-12 font-display text-lg" />
        <IconButton type="submit" variant="primary" label="Capture idea" icon={<PlusIcon size={20} />} disabled={draft.trim() === ""} className="size-12" />
      </form>

      {items.length === 0 ? (
        <EmptyState className="mt-12" title="No ideas yet" description="Type one line above. Sort it out later." />
      ) : (
        <>
          <div className="mt-6 flex items-center justify-between gap-3">
            <div className="w-44">
              <Select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value as IdeaStatus | "all")}>
                <option value="all">All ideas</option>
                {IDEA_STATUSES.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </Select>
            </div>
            <DropdownMenu>
              <DropdownMenu.Trigger aria-label="Idea layout" tone="ghost" className="size-touch px-0">
                <MoreHorizontalIcon size={20} />
              </DropdownMenu.Trigger>
              <DropdownMenu.Content side="bottom" align="end">
                <DropdownMenu.Item onSelect={() => setLayout(layout === "list" ? "board" : "list")}>
                  {layout === "list" ? "Show as board" : "Show as list"}
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu>
          </div>

          {layout === "list" ? (
            <ul className="mt-4 border-t border-border">{filtered.map(card)}</ul>
          ) : (
            <div className="scrollbar-none -mx-4 mt-4 flex snap-x gap-4 overflow-x-auto px-4 pb-4 sm:mx-0 sm:px-0">
              {IDEA_STATUSES.filter((s) => status === "all" || s.id === status).map((s) => {
                const col = items.filter((i) => i.status === s.id);
                return (
                  <section key={s.id} aria-labelledby={`col-${s.id}`} className="w-72 shrink-0 snap-start rounded-lg bg-sunken p-3">
                    <h2 id={`col-${s.id}`} className="flex items-center justify-between px-1 text-sm font-medium text-text">
                      {s.label}
                      <span className="tabular text-xs text-subtle">{col.length}</span>
                    </h2>
                    <ul className="mt-2 rounded-md bg-raised px-2">{col.length ? col.map(card) : <li className="py-4 text-center text-xs text-subtle">Nothing here</li>}</ul>
                  </section>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}

/* ───────────────────────── Archive and Trash ───────────────────────── */

function LifecycleList({ kind, empty }: { kind: "archive" | "trash"; empty: boolean }) {
  const { toast } = useToast();
  const [items, setItems] = useState<LifecycleItem[]>(empty ? [] : kind === "trash" ? trashedItems : archivedItems);
  const [forever, setForever] = useState<LifecycleItem | null>(null);
  const [emptyOpen, setEmptyOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const remove = (id: string) => setItems((c) => c.filter((i) => i.id !== id));

  if (items.length === 0)
    return (
      <EmptyState
        className="mt-12"
        icon={kind === "trash" ? <TrashIcon size={28} /> : <ArchiveIcon size={28} />}
        title={kind === "trash" ? "Trash is empty" : "Nothing archived"}
        description={kind === "trash" ? `Deleted items wait here for ${TRASH_RETENTION_DAYS} days.` : "Things you're done with rest here."}
      />
    );

  return (
    <div className="mt-6">
      {kind === "trash" ? (
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-muted">Erased for good after {TRASH_RETENTION_DAYS} days.</p>
          <Button variant="ghost" size="sm" className="text-danger" onClick={() => setEmptyOpen(true)}>Empty trash</Button>
        </div>
      ) : null}

      <ul className="mt-4 divide-y divide-border border-y border-border">
        {items.map((i) => {
          const left = TRASH_RETENTION_DAYS - daysSince(i.on);
          return (
            <li key={i.id} className="flex items-center gap-3 py-2">
              <div className="min-w-0 flex-1">
                <p className="truncate text-base text-text">{i.title}</p>
                <p className="truncate text-sm text-muted">
                  {LINK_MODULE_LABEL[i.module]},{" "}
                  {kind === "trash" ? (
                    <span className={cx("tabular", left <= 7 ? "text-danger" : undefined)}>erased in {left} days</span>
                  ) : (
                    <span className="tabular">archived {formatDate(i.on)}</span>
                  )}
                </p>
              </div>
              <Button variant="secondary" size="sm" onClick={() => { remove(i.id); toast({ title: "Restored", description: i.title, tone: "success" }); }}>
                Restore
              </Button>
              <DropdownMenu>
                <DropdownMenu.Trigger aria-label={`More actions for ${i.title}`} tone="ghost" className="size-touch px-0">
                  <MoreHorizontalIcon size={18} />
                </DropdownMenu.Trigger>
                <DropdownMenu.Content side="bottom" align="end">
                  {kind === "trash" ? (
                    <DropdownMenu.Item tone="danger" onSelect={() => setForever(i)}>Delete forever</DropdownMenu.Item>
                  ) : (
                    <DropdownMenu.Item onSelect={() => { remove(i.id); toast({ title: "Moved to trash", tone: "neutral" }); }}>Move to trash</DropdownMenu.Item>
                  )}
                </DropdownMenu.Content>
              </DropdownMenu>
            </li>
          );
        })}
      </ul>

      <ConfirmDialog
        open={forever !== null}
        onOpenChange={(o) => !o && setForever(null)}
        tone="danger"
        title={`Delete “${forever?.title ?? ""}” forever?`}
        body="It and any attached files are erased from this device and from backup. This can't be undone."
        confirmLabel="Delete forever"
        onConfirm={() => {
          if (forever) remove(forever.id);
          toast({ title: "Deleted forever", tone: "neutral" });
        }}
      />

      <Dialog open={emptyOpen} onOpenChange={(o) => { setEmptyOpen(o); if (!o) setTyped(""); }}>
        <Dialog.Content size="sm" role="alertdialog">
          <Dialog.Title>Empty trash?</Dialog.Title>
          <Dialog.Description>
            {items.length} items and their files will be erased for good. Type <span className="font-mono text-text">DELETE</span> to confirm.
          </Dialog.Description>
          <Input aria-label="Type DELETE to confirm" value={typed} onChange={(e) => setTyped(e.target.value)} className="mt-4 font-mono" autoComplete="off" />
          <Dialog.Footer>
            <Dialog.Close>Cancel</Dialog.Close>
            <Button
              variant="danger"
              disabled={typed !== "DELETE"}
              onClick={() => {
                setItems([]);
                setEmptyOpen(false);
                setTyped("");
                toast({ title: "Trash emptied", tone: "neutral" });
              }}
            >
              Erase {items.length} items
            </Button>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog>
    </div>
  );
}
