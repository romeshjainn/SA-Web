import { describe, expect, it } from "vitest";
import type { NoteItem } from "@/lib/types";
import {
  applyDraft,
  categoriesByUse,
  draftFromNote,
  editorSync,
  fallbackTitle,
  filterNotes,
  firstError,
  linkify,
  looksLikeUrl,
  matchesQuery,
  normalizeUrl,
  sameDraft,
  sortNotes,
  toggleChecklistItem,
  validateDraft,
  viewCounts,
} from "@/lib/notes";

const note = (id: string, extra: Partial<NoteItem> = {}): NoteItem => ({
  id,
  type: "note",
  title: `Note ${id}`,
  tags: [],
  pinned: false,
  createdAt: "2026-11-01T10:00:00.000Z",
  updatedAt: "2026-11-01T10:00:00.000Z",
  ...extra,
});

describe("urls", () => {
  it("accepts bare domains and rejects unsafe schemes", () => {
    expect(looksLikeUrl("example.com/path")).toBe(true);
    expect(normalizeUrl("example.com")).toBe("https://example.com");
    expect(looksLikeUrl("javascript:alert(1)")).toBe(false);
    expect(normalizeUrl("javascript:alert(1)")).toBeUndefined();
    expect(looksLikeUrl("buy milk tomorrow")).toBe(false);
    expect(looksLikeUrl("e.g")).toBe(false);
  });
});

describe("search and filters", () => {
  const notes = [
    note("a", { title: "Passport renewal", content: "Book appointment", tags: ["travel"], pinned: true }),
    note("b", { type: "link", title: "Tax portal", url: "https://incometax.gov.in", siteName: "Income Tax", category: "Finance" }),
    note("c", { title: "Groceries", checklist: [{ id: "k1", text: "Basmati rice", done: false }], favorite: true }),
    note("d", { title: "Old lease", archived: true, pinned: true, favorite: true }),
  ];

  it("searches title, content, tags, url, site name, category and checklist text with AND semantics", () => {
    expect(matchesQuery(notes[0], "appointment")).toBe(true);
    expect(matchesQuery(notes[0], "#travel")).toBe(true);
    expect(matchesQuery(notes[1], "incometax")).toBe(true);
    expect(matchesQuery(notes[1], "income tax")).toBe(true);
    expect(matchesQuery(notes[1], "finance")).toBe(true);
    expect(matchesQuery(notes[2], "basmati")).toBe(true);
    expect(matchesQuery(notes[2], "basmati wheat")).toBe(false);
    expect(matchesQuery(notes[2], "   ")).toBe(true);
  });

  it("keeps archived notes out of every view except Archived", () => {
    expect(filterNotes(notes, { view: "all" }).map((n) => n.id)).toEqual(["a", "b", "c"]);
    expect(filterNotes(notes, { view: "pinned" }).map((n) => n.id)).toEqual(["a"]);
    expect(filterNotes(notes, { view: "favorites" }).map((n) => n.id)).toEqual(["c"]);
    expect(filterNotes(notes, { view: "archived" }).map((n) => n.id)).toEqual(["d"]);
    expect(filterNotes(notes, { view: "archived", query: "lease" }).map((n) => n.id)).toEqual(["d"]);
    expect(viewCounts(notes)).toEqual({ all: 3, pinned: 1, favorites: 1, archived: 1 });
  });

  it("filters by type, tag and case-insensitive category", () => {
    expect(filterNotes(notes, { type: "link" }).map((n) => n.id)).toEqual(["b"]);
    expect(filterNotes(notes, { tag: "travel" }).map((n) => n.id)).toEqual(["a"]);
    expect(filterNotes(notes, { category: "finance" }).map((n) => n.id)).toEqual(["b"]);
  });

  it("dedupes categories by case and orders by use", () => {
    expect(categoriesByUse([note("1", { category: "Home" }), note("2", { category: "home " }), note("3", { category: "Travel" })])).toEqual(["Home", "Travel"]);
  });

  it("sorts with pinned first unless asked not to", () => {
    const list = [
      note("x", { title: "beta", updatedAt: "2026-11-03T00:00:00.000Z", createdAt: "2026-10-01T00:00:00.000Z" }),
      note("y", { title: "Alpha", updatedAt: "2026-11-02T00:00:00.000Z", createdAt: "2026-11-05T00:00:00.000Z" }),
      note("z", { title: "gamma", pinned: true, updatedAt: "2026-11-01T00:00:00.000Z" }),
    ];
    expect(sortNotes(list).map((n) => n.id)).toEqual(["z", "x", "y"]);
    expect(sortNotes(list, "title").map((n) => n.id)).toEqual(["z", "y", "x"]);
    expect(sortNotes(list, "created", { pinnedFirst: false }).map((n) => n.id)).toEqual(["y", "z", "x"]);
  });
});

describe("linkify", () => {
  it("detects http and www links, trims trailing punctuation and keeps balanced parentheses", () => {
    expect(linkify("See https://example.com/a, then www.test.org.")).toEqual([
      { kind: "text", value: "See " },
      { kind: "link", value: "https://example.com/a", href: "https://example.com/a" },
      { kind: "text", value: ", then " },
      { kind: "link", value: "www.test.org", href: "https://www.test.org" },
      { kind: "text", value: "." },
    ]);
    const wiki = linkify("(https://en.wikipedia.org/wiki/Foo_(bar))");
    expect(wiki[1]).toEqual({ kind: "link", value: "https://en.wikipedia.org/wiki/Foo_(bar)", href: "https://en.wikipedia.org/wiki/Foo_(bar)" });
  });

  it("never turns unsafe or plain text into links", () => {
    expect(linkify("javascript:alert(1) and data:text/html,x")).toEqual([{ kind: "text", value: "javascript:alert(1) and data:text/html,x" }]);
    expect(linkify("")).toEqual([]);
  });
});

describe("draft validation", () => {
  it("requires a link for bookmarks and something to save for notes", () => {
    expect(validateDraft(draftFromNote({ type: "link" })).url).toBe("Enter a link");
    expect(validateDraft(draftFromNote({ type: "link", url: "javascript:alert(1)" })).url).toMatch(/http/);
    expect(validateDraft(draftFromNote({ type: "note" })).title).toBeTruthy();
    expect(validateDraft(draftFromNote({ type: "note", checklist: [{ id: "1", text: "Milk", done: false }] }))).toEqual({});
  });

  it("enforces limits and orders errors by field position", () => {
    const errors = validateDraft({
      ...draftFromNote(),
      title: "x".repeat(121),
      category: "c".repeat(41),
      tags: Array.from({ length: 21 }, (_, i) => `t${i}`),
      checklist: [{ id: "1", text: "y".repeat(301), done: false }],
    });
    expect(Object.keys(errors).sort()).toEqual(["category", "checklist", "tags", "title"]);
    expect(firstError(errors)).toBe("title");
  });

  it("falls back to the first line, a checklist item or the site name for the title", () => {
    expect(fallbackTitle({ ...draftFromNote(), content: "First line\nsecond" })).toBe("First line");
    expect(fallbackTitle({ ...draftFromNote(), checklist: [{ id: "1", text: " Milk ", done: false }] })).toBe("Milk");
    expect(fallbackTitle(draftFromNote({ type: "link", url: "www.github.com/x" }))).toBe("github.com");
    expect(fallbackTitle(draftFromNote({ type: "link", url: "github.com", siteName: "GitHub" }))).toBe("GitHub");
  });
});

describe("applyDraft", () => {
  const now = "2026-11-29T09:00:00.000Z";

  it("keeps fields the editor does not own and drops blank optional fields", () => {
    const base = note("n1", { links: [{ collection: "documents", id: "d1" }], archived: true, favorite: true, content: "old" });
    const result = applyDraft(base, { ...draftFromNote(base), content: "  ", favorite: false, checklist: [{ id: "c", text: "  ", done: false }] }, { id: "n1", now });
    expect(result.links).toEqual([{ collection: "documents", id: "d1" }]);
    expect(result.archived).toBe(true);
    expect(result.updatedAt).toBe(now);
    expect(result.createdAt).toBe(base.createdAt);
    expect("content" in result).toBe(false);
    expect("favorite" in result).toBe(false);
    expect("checklist" in result).toBe(false);
  });

  it("normalises urls, tags and categories and drops link fields from notes", () => {
    const link = applyDraft(undefined, { ...draftFromNote({ type: "link" }), url: "example.com", tags: ["#Read Later", "read-later"], category: "  Home   loan " }, { id: "l1", now });
    expect(link).toMatchObject({ url: "https://example.com", title: "example.com", tags: ["read-later"], category: "Home loan", createdAt: now });
    const switched = applyDraft(link, { ...draftFromNote(link), type: "note", title: "Plain" }, { id: "l1", now });
    expect("url" in switched).toBe(false);
    expect("siteName" in switched).toBe(false);
  });
});

describe("editorSync", () => {
  const base = note("n1", { title: "Base" });

  it("is in sync when the stored note has not changed in an editable field", () => {
    expect(editorSync(base, { ...base, links: [{ collection: "notes", id: "n2" }] }, { ...draftFromNote(base), title: "Mine" })).toBe("in-sync");
  });

  it("adopts remote changes when the user has no local edits, and flags a conflict when they do", () => {
    const remote = { ...base, title: "Theirs", updatedAt: "2026-11-02T00:00:00.000Z" };
    expect(editorSync(base, remote, draftFromNote(base))).toBe("adopt");
    expect(editorSync(base, remote, { ...draftFromNote(base), title: "Theirs" })).toBe("adopt");
    expect(editorSync(base, remote, { ...draftFromNote(base), title: "Mine" })).toBe("conflict");
    expect(editorSync(base, undefined, draftFromNote(base))).toBe("deleted");
  });

  it("ignores whitespace and blank checklist rows when comparing drafts", () => {
    expect(sameDraft(draftFromNote(base), { ...draftFromNote(base), title: " Base ", checklist: [{ id: "x", text: "", done: false }] })).toBe(true);
  });
});

describe("toggleChecklistItem", () => {
  it("flips one item and bumps updatedAt", () => {
    const item = note("n", { checklist: [{ id: "a", text: "A", done: false }, { id: "b", text: "B", done: true }] });
    const next = toggleChecklistItem(item, "a", "2026-11-29T00:00:00.000Z");
    expect(next.checklist).toEqual([{ id: "a", text: "A", done: true }, { id: "b", text: "B", done: true }]);
    expect(next.updatedAt).toBe("2026-11-29T00:00:00.000Z");
    expect(item.checklist?.[0].done).toBe(false);
  });
});
