import { cn } from "@/lib/utils";
import { getStrength, strengthLabels } from "@/lib/password-health";

const SEGMENTS = strengthLabels.length;
const toneClass = ["bg-destructive", "bg-destructive", "bg-warning", "bg-success", "bg-success"];
const textClass = ["text-destructive", "text-destructive", "text-warning", "text-success", "text-success"];

type StrengthMeterProps = { password: string; showFeedback?: boolean; className?: string };

export function StrengthMeter({ password, showFeedback = false, className }: StrengthMeterProps) {
  const { score, label, feedback } = getStrength(password);
  const filled = password ? score + 1 : 0;

  const meter = (
    <div className={cn("flex items-center gap-3", !showFeedback && className)}>
      <div
        role="meter"
        aria-label="Password strength"
        aria-valuemin={0}
        aria-valuemax={SEGMENTS}
        aria-valuenow={filled}
        aria-valuetext={password ? label : "No password"}
        className="flex flex-1 gap-1"
      >
        {Array.from({ length: SEGMENTS }, (_, index) => (
          <span
            key={index}
            className={cn("h-1 flex-1 rounded-full bg-muted transition-colors duration-200", index < filled && toneClass[score])}
          />
        ))}
      </div>
      <p className={cn("w-20 text-right text-xs font-medium", password ? textClass[score] : "text-muted-foreground")} aria-hidden>
        {password ? label : ""}
      </p>
    </div>
  );

  if (!showFeedback) return meter;
  return (
    <div className={cn("space-y-1", className)}>
      {meter}
      {password && feedback && <p className="text-xs text-muted-foreground">{feedback}</p>}
    </div>
  );
}
