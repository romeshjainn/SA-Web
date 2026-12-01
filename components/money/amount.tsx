import { cn } from "@/lib/utils";
import { MASKED_AMOUNT, formatInr } from "@/lib/format";

type AmountProps = { value: number | undefined; show: boolean; className?: string };

export function Amount({ value, show, className }: AmountProps) {
  if (value === undefined) return <span className={cn("text-muted-foreground", className)}>Not added</span>;
  return (
    <span
      key={String(show)}
      className={cn("font-mono tabular-nums motion-safe:animate-in motion-safe:fade-in motion-safe:duration-150", className)}
    >
      {show ? formatInr(value) : MASKED_AMOUNT}
    </span>
  );
}
