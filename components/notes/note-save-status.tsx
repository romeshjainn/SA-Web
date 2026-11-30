import { CircleAlert, CircleCheck, Cloud, LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export type SaveState = "idle" | "saving" | "saved" | "invalid";

const states: Record<SaveState, { label: string; icon: typeof Cloud; className: string }> = {
  idle: { label: "Changes save automatically", icon: Cloud, className: "text-muted-foreground" },
  saving: { label: "Saving…", icon: LoaderCircle, className: "text-muted-foreground" },
  saved: { label: "Saved", icon: CircleCheck, className: "text-muted-foreground" },
  invalid: { label: "Not saved — fix the highlighted field", icon: CircleAlert, className: "text-destructive" },
};

export function NoteSaveStatus({ state }: { state: SaveState }) {
  const { label, icon: Icon, className } = states[state];
  return (
    <p role="status" aria-live="polite" className={cn("-mt-1 flex min-h-5 items-center gap-1.5 text-xs", className)}>
      <Icon className={cn("size-3.5 shrink-0", state === "saving" && "motion-safe:animate-spin")} aria-hidden />
      {label}
    </p>
  );
}
