import type { ModuleDefinition } from "@/core/module-registry";
import type { SearchProvider } from "@/core/search/types";
import { ideas, notes } from "@/design-data/notes";

const searchProvider: SearchProvider = {
  moduleId: "notes",
  search(query) {
    const text = query.text.trim().toLowerCase();
    if (text === "") return [];
    const noteHits = notes
      .filter((n) => `${n.title} ${n.tags.join(" ")}`.toLowerCase().includes(text))
      .map((n) => ({ id: `notes.${n.id}`, moduleId: "notes", recordType: "notes.note", title: n.title, subtitle: "Note", href: `/notes?note=${n.id}`, score: n.title.toLowerCase().startsWith(text) ? 1 : 0.5 }));
    const ideaHits = ideas
      .filter((i) => i.text.toLowerCase().includes(text))
      .map((i) => ({ id: `notes.${i.id}`, moduleId: "notes", recordType: "notes.idea", title: i.text, subtitle: "Idea", href: "/notes?view=ideas", score: 0.4 }));
    return [...noteHits, ...ideaHits];
  },
};

/** Notes and Ideas (Phase 16). Design-first: search runs over synthetic design data (ADR-0006). */
export const notesModule: ModuleDefinition = {
  id: "notes",
  name: "Notes",
  recordTypes: ["notes.note", "notes.idea"],
  routes: [{ path: "/notes", label: "Notes", icon: "note" }],
  quickActions: [
    { id: "notes.new", label: "New note", icon: "note", href: "/notes?new=1", keywords: ["write", "note"] },
    { id: "notes.idea", label: "Capture idea", icon: "star", href: "/notes?view=ideas", keywords: ["idea", "capture"] },
  ],
  searchProvider,
};
