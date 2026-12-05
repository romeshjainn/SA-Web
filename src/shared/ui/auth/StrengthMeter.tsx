import { scorePassword } from "@/design-data/auth";
import { cx } from "@/design-system/utils/cx";

const fills = ["", "bg-danger", "bg-warning", "bg-accent", "bg-success"] as const;

/** Four hairline segments plus a text label; colour is never the only signal. */
export function StrengthMeter({ value, id }: { value: string; id?: string }) {
  const level = scorePassword(value);
  return (
    <div id={id} className="mt-3">
      <div className="flex gap-1.5" aria-hidden="true">
        {[1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className={cx(
              "h-1 flex-1 rounded-pill transition-colors duration-200 motion-reduce:transition-none",
              i <= level.score ? fills[level.score] : "bg-border",
            )}
          />
        ))}
      </div>
      <p className="mt-2 flex justify-between gap-4 text-sm text-muted" aria-live="polite">
        <span>{level.hint}</span>
        {level.label ? <span className="shrink-0 font-medium text-text">{level.label}</span> : null}
      </p>
    </div>
  );
}
