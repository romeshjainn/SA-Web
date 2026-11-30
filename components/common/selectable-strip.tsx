"use client";

import { useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

type SelectableStripProps<T> = {
  items: T[];
  selectedId: string;
  onSelect: (id: string) => void;
  getId: (item: T) => string;
  getLabel: (item: T) => string;
  renderItem: (item: T, selected: boolean) => React.ReactNode;
  renderCaption?: (item: T, selected: boolean) => React.ReactNode;
  label: string;
  noun: string;
  addLabel: string;
  onAdd: () => void;
  itemClassName: string;
  addClassName?: string;
};

export const stripTabId = (id: string) => `strip-tab-${id}`;
export const STRIP_PANEL_ID = "strip-panel";

export function SelectableStrip<T>({
  items,
  selectedId,
  onSelect,
  getId,
  getLabel,
  renderItem,
  renderCaption,
  label,
  noun,
  addLabel,
  onAdd,
  itemClassName,
  addClassName,
}: SelectableStripProps<T>) {
  const scroller = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const index = Math.max(0, items.findIndex((item) => getId(item) === selectedId));

  useEffect(() => {
    const container = scroller.current;
    const tab = document.getElementById(stripTabId(selectedId));
    if (!container || !tab) return;
    const inset = parseFloat(getComputedStyle(container).paddingLeft);
    const hiddenLeft = tab.offsetLeft - inset < container.scrollLeft;
    const hiddenRight = tab.offsetLeft + tab.offsetWidth > container.scrollLeft + container.clientWidth;
    if (hiddenLeft || hiddenRight) {
      container.scrollTo({ left: tab.offsetLeft - inset, behavior: reduceMotion ? "auto" : "smooth" });
    }
  }, [selectedId, reduceMotion]);

  function selectAt(next: number) {
    const item = items[Math.min(items.length - 1, Math.max(0, next))];
    if (!item) return;
    onSelect(getId(item));
    return getId(item);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const targets: Record<string, number> = {
      ArrowRight: index + 1,
      ArrowLeft: index - 1,
      Home: 0,
      End: items.length - 1,
    };
    if (!(event.key in targets)) return;
    event.preventDefault();
    const id = selectAt(targets[event.key]);
    if (id) document.getElementById(stripTabId(id))?.focus();
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground" aria-live="polite">
          {noun} <span className="font-mono tabular-nums">{index + 1}</span> of{" "}
          <span className="font-mono tabular-nums">{items.length}</span>
        </p>
        <div className="hidden gap-1 md:flex">
          <Button
            variant="outline"
            size="icon"
            className="size-8"
            aria-label={`Previous ${noun.toLowerCase()}`}
            disabled={index === 0}
            onClick={() => selectAt(index - 1)}
          >
            <ChevronLeft aria-hidden />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="size-8"
            aria-label={`Next ${noun.toLowerCase()}`}
            disabled={index === items.length - 1}
            onClick={() => selectAt(index + 1)}
          >
            <ChevronRight aria-hidden />
          </Button>
        </div>
      </div>

      <div
        ref={scroller}
        className="relative -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pt-1.5 pb-3 [scrollbar-width:none] md:mx-0 md:scroll-px-1 md:px-1"
      >
        <div role="tablist" aria-label={label} onKeyDown={handleKeyDown} className="flex gap-4">
          {items.map((item) => {
            const id = getId(item);
            const selected = id === selectedId;
            return (
              <button
                key={id}
                id={stripTabId(id)}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={STRIP_PANEL_ID}
                aria-label={getLabel(item)}
                tabIndex={selected ? 0 : -1}
                onClick={() => onSelect(id)}
                className={cn("group shrink-0 snap-start text-left outline-none", itemClassName)}
              >
                <span
                  className={cn(
                    "block rounded-[inherit] outline-offset-2 transition-[opacity,translate] duration-200 ease-out-quart group-focus-visible:ring-4 group-focus-visible:ring-ring/50",
                    selected
                      ? "outline-2 outline-primary"
                      : "opacity-90 group-hover:opacity-100 motion-safe:group-hover:-translate-y-0.5"
                  )}
                >
                  {renderItem(item, selected)}
                </span>
                {renderCaption?.(item, selected)}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onAdd}
          className={cn(
            "flex shrink-0 snap-start flex-col items-center justify-center gap-2 border border-dashed text-sm text-muted-foreground transition-colors duration-200 hover:border-foreground/20 hover:bg-card hover:text-foreground",
            itemClassName,
            addClassName
          )}
        >
          <span className="flex size-10 items-center justify-center rounded-lg bg-muted">
            <Plus className="size-5" aria-hidden />
          </span>
          {addLabel}
        </button>
      </div>
    </div>
  );
}
