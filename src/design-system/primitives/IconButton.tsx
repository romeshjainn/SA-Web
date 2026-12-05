import type { ComponentProps, ReactNode } from "react";
import { cx } from "../utils/cx";
import type { ButtonVariant } from "./Button";

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-accent text-accent-contrast hover:bg-accent-hover",
  secondary: "border border-border-strong bg-raised text-text hover:bg-sunken",
  ghost: "bg-transparent text-muted hover:bg-sunken hover:text-text",
  danger: "bg-transparent text-danger hover:bg-danger-soft",
};

export interface IconButtonProps extends Omit<ComponentProps<"button">, "aria-label" | "children"> {
  /** Required accessible name (icon-only control). */
  label: string;
  /** The icon (decorative; the label names the button). */
  icon: ReactNode;
  variant?: ButtonVariant;
}

/** Icon-only button with a 44×44 hit area and a required accessible label. */
export function IconButton({ label, icon, variant = "ghost", className, type = "button", ...rest }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      className={cx(
        "inline-flex size-touch shrink-0 items-center justify-center rounded-md touch-manipulation",
        "[-webkit-tap-highlight-color:transparent] transition-[background-color,color,opacity]",
        "duration-[var(--pv-dur-fast)] ease-pv disabled:cursor-not-allowed disabled:opacity-50",
        VARIANTS[variant],
        className,
      )}
      {...rest}
    >
      {icon}
    </button>
  );
}
