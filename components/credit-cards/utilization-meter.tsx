import { cn } from "@/lib/utils";
import { utilizationTone } from "@/lib/credit-cards";

type UtilizationMeterProps = { value: number; label: string } & React.ComponentProps<"div">;

const SEGMENTS = 20;

export function UtilizationMeter({ value, label, className, ...props }: UtilizationMeterProps) {
  const percent = Math.min(100, Math.max(0, value));
  const filled = Math.ceil((percent / 100) * SEGMENTS);
  const tone = utilizationTone(percent);

  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(percent)}
      aria-valuetext={`${Math.round(percent)}% used`}
      className={cn("flex gap-0.5", className)}
      {...props}
    >
      {Array.from({ length: SEGMENTS }, (_, index) => (
        <span
          key={index}
          className={cn(
            "h-1.5 flex-1 rounded-full transition-colors duration-200",
            index >= filled && "bg-muted",
            index < filled && tone === "low" && "bg-primary/70",
            index < filled && tone === "medium" && "bg-warning",
            index < filled && tone === "high" && "bg-destructive"
          )}
        />
      ))}
    </div>
  );
}
