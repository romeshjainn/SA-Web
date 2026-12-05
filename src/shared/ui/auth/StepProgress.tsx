import { cx } from "@/design-system/utils/cx";

/** Segmented progress with a quiet "Step 2 of 5" label. */
export function StepProgress({ step, total }: { step: number; total: number }) {
  return (
    <div className="mb-10">
      <div className="flex gap-1.5" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={cx(
              "h-1 flex-1 rounded-pill transition-colors duration-[var(--pv-dur-base)] ease-pv",
              i < step ? "bg-accent" : "bg-border",
            )}
          />
        ))}
      </div>
      <p className="mt-2 text-center text-xs text-subtle tabular">
        Step {step} of {total}
      </p>
    </div>
  );
}
