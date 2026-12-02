"use client";

import { Check, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { haptic } from "@/lib/haptics";
import { useCopy } from "@/lib/use-copy";
import { Button } from "@/components/ui/button";

type QuickCopyButtonProps = {
  label: string;
  itemName?: string;
  value: string;
  icon: LucideIcon;
  onCopied?: () => void;
  className?: string;
};

export function QuickCopyButton({ label, itemName, value, icon: Icon, onCopied, className }: QuickCopyButtonProps) {
  const { copied, copy } = useCopy();
  const name = itemName ? `Copy ${itemName} ${label}` : `Copy ${label}`;

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={name}
      title={name}
      onClick={async () => {
        if (!(await copy(value, label))) return;
        haptic("success");
        onCopied?.();
      }}
      className={cn(
        "size-11 text-muted-foreground hover:text-foreground md:size-8",
        copied && "text-success hover:text-success",
        className
      )}
    >
      {copied ? <Check aria-hidden /> : <Icon aria-hidden />}
    </Button>
  );
}
