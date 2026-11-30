import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type StatTileProps = {
  label: string;
  value: number;
  meta: string;
  icon: LucideIcon;
  metaTone?: "default" | "warning" | "destructive";
};

const metaToneClass = {
  default: "text-muted-foreground",
  warning: "text-warning",
  destructive: "text-destructive",
};

export function StatTile({ label, value, meta, icon: Icon, metaTone = "default" }: StatTileProps) {
  return (
    <div className="flex h-full flex-col rounded-xl border bg-card p-2.5 shadow-card md:p-3">
      <div className="flex items-center gap-1.5">
        <span className="flex size-5 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
          <Icon className="size-3" aria-hidden />
        </span>
        <p className="truncate text-xs font-medium text-muted-foreground">{label}</p>
      </div>
      <p className="mt-1.5 text-xl font-semibold tracking-tight tabular-nums">{value}</p>
      <p className={cn("mt-0.5 truncate text-xs", metaToneClass[metaTone])}>{meta}</p>
    </div>
  );
}
