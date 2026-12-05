"use client";

import { useId, useState, type ComponentProps, type MouseEvent, type ReactNode } from "react";
import { cx } from "../utils/cx";

export interface SwitchProps extends Omit<ComponentProps<"button">, "children" | "onChange" | "value"> {
  /** Visible label (the whole row is the hit target). */
  label: ReactNode;
  description?: ReactNode;
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
}

/**
 * On/off setting that applies immediately. `<button role="switch" aria-checked>` inside a <label>,
 * so clicking the text toggles it; Space/Enter toggle natively. Controlled or uncontrolled.
 */
export function Switch({
  label,
  description,
  checked,
  defaultChecked = false,
  onCheckedChange,
  disabled,
  className,
  onClick,
  id,
  ...rest
}: SwitchProps) {
  const auto = useId();
  const buttonId = id ?? `${auto}-switch`;
  const labelId = `${auto}-label`;
  const descId = description ? `${auto}-desc` : undefined;
  const [inner, setInner] = useState(defaultChecked);
  const isOn = checked ?? inner;

  function toggle(event: MouseEvent<HTMLButtonElement>) {
    onClick?.(event);
    if (event.defaultPrevented) return;
    const next = !isOn;
    if (checked === undefined) setInner(next);
    onCheckedChange?.(next);
  }

  return (
    <label
      htmlFor={buttonId}
      className={cx(
        "flex min-h-touch cursor-pointer items-center justify-between gap-4 py-2 touch-manipulation",
        disabled && "cursor-not-allowed opacity-60",
        className,
      )}
    >
      <span className="flex min-w-0 flex-col gap-0.5">
        <span id={labelId} className="text-base text-text">{label}</span>
        {description ? (
          <span id={descId} className="text-sm text-muted">
            {description}
          </span>
        ) : null}
      </span>
      <button
        id={buttonId}
        type="button"
        role="switch"
        aria-checked={isOn}
        aria-labelledby={labelId}
        aria-describedby={descId}
        disabled={disabled}
        onClick={toggle}
        className={cx(
          "relative inline-flex h-7 w-12 shrink-0 items-center rounded-pill border transition-[background-color,border-color]",
          "duration-[var(--pv-dur-base)] ease-pv disabled:cursor-not-allowed",
          isOn ? "border-accent bg-accent" : "border-border-strong bg-sunken",
        )}
        {...rest}
      >
        <span
          aria-hidden="true"
          className={cx(
            "inline-block size-5 rounded-pill shadow-1 transition-transform duration-[var(--pv-dur-base)] ease-pv",
            isOn ? "translate-x-6 bg-accent-contrast" : "translate-x-1 bg-raised",
          )}
        />
      </button>
    </label>
  );
}
