import { cn } from "@/lib/utils";

type ExpiryMeterProps = {
  fraction: number;
  urgent?: boolean;
} & React.ComponentProps<"div">;

const SEGMENTS = 10;

export function ExpiryMeter({ fraction, urgent, className, ...props }: ExpiryMeterProps) {
  const filled = Math.ceil(fraction * SEGMENTS);

  return (
    <div
      role="meter"
      aria-label="Time left on link"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(fraction * 100)}
      className={cn("flex gap-0.5", className)}
      {...props}
    >
      {Array.from({ length: SEGMENTS }, (_, index) => (
        <span
          key={index}
          className={cn(
            "h-1.5 flex-1 rounded-full",
            index < filled ? (urgent ? "bg-warning" : "bg-primary/70") : "bg-muted"
          )}
        />
      ))}
    </div>
  );
}
