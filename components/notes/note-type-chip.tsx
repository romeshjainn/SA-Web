import { cn } from "@/lib/utils";
import type { NoteType } from "@/lib/types";
import { noteTypes } from "@/lib/notes";

type NoteTypeChipProps = { type: NoteType; size?: "default" | "lg"; className?: string };

export function NoteTypeChip({ type, size = "default", className }: NoteTypeChipProps) {
  const Icon = noteTypes[type].icon;
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-lg bg-cat-note/10 text-cat-note",
        size === "lg" ? "size-10" : "size-8",
        className
      )}
      aria-hidden
    >
      <Icon className={size === "lg" ? "size-5" : "size-4"} />
    </span>
  );
}
