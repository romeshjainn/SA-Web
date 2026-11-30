"use client";

import { useState } from "react";
import { Check, Copy, Eye, EyeOff } from "lucide-react";
import { useCopy } from "@/lib/use-copy";
import { Button } from "@/components/ui/button";

type CvvValueProps = { value: string };

export function CvvValue({ value }: CvvValueProps) {
  const [revealed, setRevealed] = useState(false);
  const { copied, copy } = useCopy();

  if (!value) return <span className="text-sm text-muted-foreground">Not saved</span>;

  return (
    <div className="flex min-w-0 items-center gap-1">
      <span
        key={String(revealed)}
        className="min-w-0 flex-1 font-mono text-sm tracking-wide tabular-nums motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-200"
      >
        {revealed ? value : "•".repeat(value.length)}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-10 shrink-0 text-muted-foreground md:size-8"
        aria-label={revealed ? "Hide CVV" : "Show CVV"}
        aria-pressed={revealed}
        onClick={() => setRevealed((current) => !current)}
      >
        {revealed ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-10 shrink-0 text-muted-foreground md:size-8"
        aria-label="Copy CVV"
        onClick={() => copy(value, "CVV")}
      >
        {copied ? <Check className="text-success" aria-hidden /> : <Copy aria-hidden />}
      </Button>
    </div>
  );
}
