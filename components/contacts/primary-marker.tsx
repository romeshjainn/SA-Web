import { cn } from "@/lib/utils";

export function PrimaryMarker({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex h-5 shrink-0 items-center rounded-md bg-primary/10 px-1.5 text-xs font-medium text-primary", className)}>
      Primary
    </span>
  );
}
