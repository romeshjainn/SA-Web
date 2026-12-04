"use client";

import { Check, Copy, Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCopy } from "@/lib/use-copy";
import { Button } from "@/components/ui/button";

type SecretFieldProps = {
  label: string;
  value: string;
  display: string;
  masked: string;
  revealed: boolean;
  onRevealedChange: (revealed: boolean) => void;
  badge?: React.ReactNode;
};

export function SecretField({ label, value, display, masked, revealed, onRevealedChange, badge }: SecretFieldProps) {
  const { copied, copy } = useCopy();
  const name = label.toLowerCase();

  return (
    <div className="flex min-h-12 items-center gap-1 py-2">
      <div className="min-w-0 flex-1">
        <dt className="flex items-center gap-2 text-xs text-muted-foreground">
          {label}
          {badge}
        </dt>
        <dd
          key={String(revealed)}
          className={cn(
            "mt-0.5 truncate font-mono text-sm font-medium tabular-nums motion-safe:animate-in motion-safe:fade-in motion-safe:duration-150",
            !value && "text-muted-foreground"
          )}
        >
          {value ? (revealed ? display : masked) : "—"}
        </dd>
      </div>
      {value && (
        <>
          <Button
            variant="ghost"
            size="icon"
            aria-pressed={revealed}
            aria-label={revealed ? `Hide ${name}` : `Reveal ${name}`}
            onClick={() => onRevealedChange(!revealed)}
            className="size-10 shrink-0 text-muted-foreground hover:text-foreground md:size-8"
          >
            {revealed ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Copy ${name}`}
            onClick={() => copy(value, label)}
            className={cn("size-10 shrink-0 text-muted-foreground hover:text-foreground md:size-8", copied && "text-success hover:text-success")}
          >
            {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
          </Button>
        </>
      )}
    </div>
  );
}
