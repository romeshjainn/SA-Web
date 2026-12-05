"use client";

import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { cx } from "../utils/cx";

export interface RadioOption {
  value: string;
  label: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
}

export interface RadioGroupProps extends Omit<ComponentProps<"fieldset">, "onChange" | "defaultValue"> {
  /** Visible group label (rendered as <legend>). */
  legend: ReactNode;
  name: string;
  options: RadioOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Error message for the group, linked to the fieldset via aria-describedby. */
  error?: ReactNode;
}

/**
 * Native radio group in a <fieldset>/<legend>. Arrow keys move selection natively;
 * each option's label and dot share one ≥ 44px target.
 */
export function RadioGroup({
  legend,
  name,
  options,
  value,
  defaultValue,
  onValueChange,
  error,
  disabled,
  className,
  ...rest
}: RadioGroupProps) {
  const auto = useId();
  const [inner, setInner] = useState(defaultValue);
  const current = value ?? inner;
  const errorId = error ? `${auto}-error` : undefined;

  return (
    <fieldset
      disabled={disabled}
      aria-describedby={errorId}
      className={cx("m-0 min-w-0 border-0 p-0", className)}
      {...rest}
    >
      <legend className="mb-1 text-sm font-medium text-text">{legend}</legend>
      <div className="flex flex-col">
        {options.map((opt) => {
          const optId = `${auto}-${opt.value}`;
          const descId = opt.description ? `${optId}-desc` : undefined;
          const labelId = `${optId}-label`;
          return (
            <label
              key={opt.value}
              htmlFor={optId}
              className={cx(
                "flex min-h-touch cursor-pointer items-start gap-3 py-2.5 touch-manipulation",
                (disabled || opt.disabled) && "cursor-not-allowed opacity-60",
              )}
            >
              <input
                id={optId}
                type="radio"
                name={name}
                value={opt.value}
                checked={current === opt.value}
                disabled={opt.disabled}
                aria-labelledby={labelId}
                aria-describedby={descId}
                onChange={() => {
                  if (value === undefined) setInner(opt.value);
                  onValueChange?.(opt.value);
                }}
                className="mt-0.5 size-5 shrink-0 cursor-[inherit] accent-accent"
              />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span id={labelId} className="text-base text-text">
                  {opt.label}
                </span>
                {opt.description ? (
                  <span id={descId} className="text-sm text-muted">
                    {opt.description}
                  </span>
                ) : null}
              </span>
            </label>
          );
        })}
      </div>
      {error ? (
        <p id={errorId} aria-live="polite" className="mt-1 text-sm text-danger">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
