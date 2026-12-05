"use client";

import { useEffect, useId, useState, type ComponentProps } from "react";
import { cx } from "../utils/cx";
import { EyeIcon, EyeOffIcon } from "../icons";
import { controlClasses, useFieldControl } from "./Field";

/** A revealed password re-masks itself after this long. */
export const PASSWORD_AUTO_HIDE_MS = 30_000;

export interface PasswordInputProps extends Omit<ComponentProps<"input">, "type"> {
  /** Defaults to "current-password"; pass "new-password" on sign-up/change forms. */
  autoComplete?: string;
}

/**
 * Masked-by-default secret input in the mono face (clear 0/O, 1/l/I). A toggle button
 with a stable "Show password" label and aria-pressed state
 * (WAI-ARIA toggle-button pattern) reveals it; it auto-hides after 30 s. The value is never logged or persisted.
 */
export function PasswordInput({ className, autoComplete = "current-password", ...props }: PasswordInputProps) {
  const merged = useFieldControl(props);
  const autoId = useId();
  const inputId = merged.id ?? autoId;
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    if (!revealed) return;
    const timer = setTimeout(() => setRevealed(false), PASSWORD_AUTO_HIDE_MS);
    return () => clearTimeout(timer);
  }, [revealed]);

  return (
    <div className={cx("relative", className)}>
      <input
        {...merged}
        id={inputId}
        type={revealed ? "text" : "password"}
        autoComplete={autoComplete}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        className={cx(controlClasses, "py-2 pr-12 font-mono tracking-wide")}
      />
      <button
        type="button"
        aria-label="Show password"
        aria-pressed={revealed}
        aria-controls={inputId}
        disabled={merged.disabled}
        onClick={() => setRevealed((r) => !r)}
        className={cx(
          "absolute top-0 right-0 inline-flex size-touch items-center justify-center rounded-md text-muted",
          "transition-colors duration-[var(--pv-dur-fast)] ease-pv hover:text-text disabled:opacity-50",
        )}
      >
        {revealed ? <EyeOffIcon size={20} /> : <EyeIcon size={20} />}
      </button>
    </div>
  );
}
