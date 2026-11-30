"use client";

import { Share2, X } from "lucide-react";
import { Button } from "@/components/ui/button";

type SelectionBarProps = {
  count: number;
  total: number;
  onSelectAll: () => void;
  onClear: () => void;
  onShare: () => void;
  onCancel: () => void;
};

export function SelectionBar({ count, total, onSelectAll, onClear, onShare, onCancel }: SelectionBarProps) {
  const allSelected = count === total && total > 0;

  return (
    <div
      role="toolbar"
      aria-label="Selected documents"
      className="sticky bottom-24 z-30 mx-auto flex w-full max-w-md items-center gap-1 rounded-xl border bg-popover py-1.5 pr-1.5 pl-1 text-popover-foreground shadow-popover motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 motion-safe:duration-200 md:bottom-6"
    >
      <Button variant="ghost" size="icon" className="size-10 shrink-0 md:size-8" onClick={onCancel} aria-label="Exit selection">
        <X aria-hidden />
      </Button>
      <p className="min-w-0 flex-1 truncate text-sm font-medium tabular-nums" aria-live="polite">
        {count} selected
      </p>
      <Button
        variant="ghost"
        className="h-10 shrink-0 px-2.5 text-muted-foreground md:h-8"
        onClick={allSelected ? onClear : onSelectAll}
      >
        {allSelected ? "Clear" : "Select all"}
      </Button>
      <Button className="h-10 shrink-0 md:h-8" disabled={count === 0} onClick={onShare}>
        <Share2 aria-hidden />
        Share
      </Button>
    </div>
  );
}
