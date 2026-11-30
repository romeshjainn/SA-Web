import type { NoteItem } from "@/lib/types";
import { NoteCard } from "@/components/notes/note-card";

type NotesListProps = {
  notes: NoteItem[];
  grouped: boolean;
  title: string;
  meta: string;
  activeTag: string | null;
  onOpen: (id: string) => void;
  onTogglePin: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onToggleChecklist: (id: string, itemId: string) => void;
  onRestore: (id: string) => void;
  onTagClick: (tag: string) => void;
};

type Section = { title: string; meta: string; notes: NoteItem[] };

export function NotesList({
  notes,
  grouped,
  title,
  meta,
  activeTag,
  onOpen,
  onTogglePin,
  onToggleFavorite,
  onToggleChecklist,
  onRestore,
  onTagClick,
}: NotesListProps) {
  const pinned = grouped ? notes.filter((note) => note.pinned) : [];

  const sections: Section[] =
    grouped && pinned.length > 0
      ? [
          { title: "Pinned", meta: "Always on top", notes: pinned },
          { title: "Everything else", meta, notes: notes.filter((note) => !note.pinned) },
        ]
      : [{ title, meta, notes }];

  return (
    <div className="space-y-6 md:space-y-8">
      {sections
        .filter((section) => section.notes.length > 0)
        .map((section) => (
          <section key={section.title} className="space-y-2.5" aria-label={section.title}>
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="text-sm font-semibold tracking-tight">
                {section.title}
                <span className="ml-1.5 font-normal text-muted-foreground tabular-nums">{section.notes.length}</span>
              </h3>
              <p className="text-xs text-muted-foreground">{section.meta}</p>
            </div>
            <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
              {section.notes.map((note) => (
                <NoteCard
                  key={note.id}
                  note={note}
                  activeTag={activeTag}
                  onOpen={() => onOpen(note.id)}
                  onTogglePin={() => onTogglePin(note.id)}
                  onToggleFavorite={() => onToggleFavorite(note.id)}
                  onToggleChecklist={(itemId) => onToggleChecklist(note.id, itemId)}
                  onRestore={() => onRestore(note.id)}
                  onTagClick={onTagClick}
                />
              ))}
            </div>
          </section>
        ))}
    </div>
  );
}
