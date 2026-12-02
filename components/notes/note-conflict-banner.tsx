import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

type NoteConflictBannerProps = {
  id: string;
  kind: "conflict" | "deleted";
  onKeepMine: () => void;
  onUseTheirs: () => void;
  onSaveAsNew: () => void;
};

export function NoteConflictBanner({ id, kind, onKeepMine, onUseTheirs, onSaveAsNew }: NoteConflictBannerProps) {
  const deleted = kind === "deleted";
  return (
    <div id={id} tabIndex={-1} role="alert" className="space-y-3 rounded-lg border border-warning/30 bg-warning/10 p-3 outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <div className="flex gap-2.5">
        <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
        <div className="space-y-0.5">
          <p className="text-sm font-medium">{deleted ? "Deleted on another device" : "Changed on another device"}</p>
          <p className="text-xs text-muted-foreground">
            {deleted
              ? "Your draft is kept here but not saved. Save it as a new note to keep it."
              : "Your draft is kept here and autosave is paused. Choose which version to keep."}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 pl-6.5">
        {deleted ? (
          <Button type="button" size="sm" onClick={onSaveAsNew} className="h-11 md:h-8">
            Save as new note
          </Button>
        ) : (
          <>
            <Button type="button" size="sm" onClick={onKeepMine} className="h-11 md:h-8">
              Keep my version
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={onUseTheirs} className="h-11 bg-card md:h-8">
              Use other device&apos;s version
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
