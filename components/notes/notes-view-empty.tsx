import { Archive, Pin, Plus, Star, StickyNote } from "lucide-react";
import type { NoteView } from "@/lib/notes";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/common/empty-state";

type NotesViewEmptyProps = {
  view: NoteView;
  archivedCount: number;
  onShowAll: () => void;
  onShowArchived: () => void;
  onNew: () => void;
};

export function NotesViewEmpty({ view, archivedCount, onShowAll, onShowArchived, onNew }: NotesViewEmptyProps) {
  if (view === "pinned")
    return (
      <EmptyState icon={Pin} title="Nothing pinned yet" description="Pin the notes you reach for often. They stay at the top of All.">
        <Button variant="outline" className="h-11 px-4 md:h-9" onClick={onShowAll}>
          Show all notes
        </Button>
      </EmptyState>
    );
  if (view === "favorites")
    return (
      <EmptyState icon={Star} title="No favorites yet" description="Star a note or link to collect your keepers here.">
        <Button variant="outline" className="h-11 px-4 md:h-9" onClick={onShowAll}>
          Show all notes
        </Button>
      </EmptyState>
    );
  if (view === "archived")
    return (
      <EmptyState
        icon={Archive}
        title="The archive is empty"
        description="Archive notes you're done with to keep your list tidy. They stay searchable here and can be restored any time."
      >
        <Button variant="outline" className="h-11 px-4 md:h-9" onClick={onShowAll}>
          Show all notes
        </Button>
      </EmptyState>
    );
  return (
    <EmptyState icon={StickyNote} title="Everything is archived" description="Your active list is clear. Start something new or look back in the archive.">
      <Button className="h-11 px-4 md:h-9" onClick={onNew}>
        <Plus aria-hidden />
        New note
      </Button>
      {archivedCount > 0 && (
        <Button variant="outline" className="h-11 px-4 md:h-9" onClick={onShowArchived}>
          View archive
        </Button>
      )}
    </EmptyState>
  );
}
