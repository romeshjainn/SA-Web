import { useId, type ComponentProps, type ReactNode } from "react";
import { cx } from "../utils/cx";

export interface CheckboxProps extends Omit<ComponentProps<"input">, "type" | "children"> {
  /** Visible label; the label and box share one ≥ 44px hit target. */
  label: ReactNode;
  /** Optional secondary line, linked via aria-describedby. */
  description?: ReactNode;
}

/** Native checkbox with its label as a single click/tap target. */
export function Checkbox({ label, description, className, disabled, id, ...rest }: CheckboxProps) {
  const auto = useId();
  const inputId = id ?? `${auto}-cb`;
  const labelId = `${auto}-label`;
  const descId = description ? `${auto}-desc` : undefined;
  return (
    <label
      htmlFor={inputId}
      className={cx(
        "flex min-h-touch cursor-pointer items-start gap-3 py-2.5 touch-manipulation",
        disabled && "cursor-not-allowed opacity-60",
        className,
      )}
    >
      <input
        id={inputId}
        type="checkbox"
        disabled={disabled}
        aria-labelledby={labelId}
        aria-describedby={descId}
        className="mt-0.5 size-5 shrink-0 cursor-[inherit] accent-accent"
        {...rest}
      />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span id={labelId} className="text-base text-text">
          {label}
        </span>
        {description ? (
          <span id={descId} className="text-sm text-muted">
            {description}
          </span>
        ) : null}
      </span>
    </label>
  );
}
