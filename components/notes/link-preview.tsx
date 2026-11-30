import { cn } from "@/lib/utils";
import type { NoteItem } from "@/lib/types";
import { domainOf, pathOf } from "@/lib/notes";

type LinkPreviewProps = { note: Pick<NoteItem, "url" | "siteName">; size?: "default" | "lg"; className?: string };

export function LinkPreview({ note, size = "default", className }: LinkPreviewProps) {
  const domain = domainOf(note.url);
  const path = pathOf(note.url);
  const primary = note.siteName ?? domain;
  const secondary = note.siteName ? `${domain}${path}` : path;

  return (
    <div className={cn("flex items-center gap-3 rounded-lg border bg-subtle", size === "lg" ? "p-3" : "p-2.5", className)}>
      <span
        className={cn(
          "flex shrink-0 items-center justify-center rounded-md border bg-card font-mono font-semibold text-muted-foreground uppercase",
          size === "lg" ? "size-10 text-sm" : "size-8 text-xs"
        )}
        aria-hidden
      >
        {domain.charAt(0)}
      </span>
      <div className="min-w-0 flex-1">
        <p className={cn("truncate font-medium", size === "lg" ? "text-sm" : "text-xs")}>{primary}</p>
        {secondary && <p className="truncate font-mono text-xs text-muted-foreground">{secondary}</p>}
      </div>
    </div>
  );
}
