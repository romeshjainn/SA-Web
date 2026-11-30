import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ChecklistItem } from "@/lib/types";

type ChecklistViewProps = {
  items: ChecklistItem[];
  onToggle: (id: string) => void;
  limit?: number;
  label: string;
  className?: string;
};

export function ChecklistView({ items, onToggle, limit, label, className }: ChecklistViewProps) {
  const shown = limit ? items.slice(0, limit) : items;
  const hidden = items.length - shown.length;

  return (
    <div className={cn("space-y-0.5", className)}>
      <ul aria-label={label} className="space-y-0.5">
        {shown.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              role="checkbox"
              aria-checked={item.done}
              onClick={() => onToggle(item.id)}
              className="group/check flex min-h-11 w-full items-start gap-2.5 rounded-md px-1 py-2.5 text-left text-sm outline-none transition-colors duration-150 hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring md:min-h-8 md:py-1.5"
            >
              <span
                aria-hidden
                className={cn(
                  "mt-px flex size-4.5 shrink-0 items-center justify-center rounded-sm border transition-colors duration-150 motion-reduce:transition-none",
                  item.done ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card group-hover/check:border-foreground/30"
                )}
              >
                {item.done && <Check className="size-3" strokeWidth={3} />}
              </span>
              <span className={cn("min-w-0 flex-1 break-words", item.done && "text-muted-foreground line-through")}>{item.text}</span>
            </button>
          </li>
        ))}
      </ul>
      {hidden > 0 && <p className="px-1 text-xs text-muted-foreground">+{hidden} more</p>}
    </div>
  );
}
