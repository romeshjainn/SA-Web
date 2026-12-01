import { Check, Circle, LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export type CardScanStepState = "waiting" | "active" | "done";

type CardScanStepProps = { label: string; value?: string; state: CardScanStepState };

const ICONS = { waiting: Circle, active: LoaderCircle, done: Check };

const ICON_CLASS: Record<CardScanStepState, string> = {
  waiting: "text-muted-foreground/50",
  active: "text-muted-foreground motion-safe:animate-spin",
  done: "text-success",
};

export function CardScanStep({ label, value, state }: CardScanStepProps) {
  const Icon = ICONS[state];
  return (
    <li className="flex min-h-9 items-center gap-2 text-sm">
      <Icon className={cn("size-4 shrink-0", ICON_CLASS[state])} aria-hidden />
      <span className={cn(state === "waiting" && "text-muted-foreground")}>{label}</span>
      <span className="ml-auto font-mono text-xs text-muted-foreground tabular-nums">{value}</span>
    </li>
  );
}
