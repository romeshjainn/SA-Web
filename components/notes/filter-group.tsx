import { cn } from "@/lib/utils";

type FilterGroupProps = {
  label: string;
  items: string[];
  active: string | null;
  onChange: (value: string | null) => void;
  render: (value: string) => string;
};

export function FilterGroup({ label, items, active, onChange, render }: FilterGroupProps) {
  return (
    <div role="group" aria-label={`Filter by ${label.toLowerCase()}`} className="space-y-1">
      <p className="px-1 text-xs font-medium text-muted-foreground">{label}</p>
      <div className="flex flex-wrap gap-1">
        {items.map((item) => {
          const selected = active === item;
          return (
            <button
              key={item}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(selected ? null : item)}
              className={cn(
                "inline-flex h-11 items-center rounded-md px-2.5 text-xs whitespace-nowrap outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring md:h-7 md:px-2",
                selected ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              {render(item)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
