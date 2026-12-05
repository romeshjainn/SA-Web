import Link from "next/link";
import type { ComponentProps, MouseEvent, ReactNode } from "react";
import { cx } from "../utils/cx";
import { SpinnerGlyph } from "./Spinner";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const BASE =
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-md font-medium whitespace-nowrap select-none " +
  "touch-manipulation [-webkit-tap-highlight-color:transparent] " +
  "transition-[background-color,border-color,color,opacity] duration-[var(--pv-dur-fast)] ease-pv " +
  "disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-60";

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-accent text-accent-contrast hover:bg-accent-hover",
  secondary: "border border-border-strong bg-raised text-text hover:bg-sunken",
  ghost: "bg-transparent text-text hover:bg-sunken",
  danger: "bg-danger text-accent-contrast hover:opacity-90",
};

/** md and lg are ≥ 44px; sm is 36px on fine pointers and grows to 44px on touch. */
const SIZES: Record<ButtonSize, string> = {
  sm: "h-9 pointer-coarse:h-touch px-3 text-sm",
  md: "h-touch px-4 text-sm",
  lg: "h-12 px-5 text-base",
};

export function buttonClasses(variant: ButtonVariant = "primary", size: ButtonSize = "md", className?: string) {
  return cx(BASE, VARIANTS[variant], SIZES[size], className);
}

interface CommonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Icon rendered before the label (decorative). */
  leadingIcon?: ReactNode;
  /** Icon rendered after the label (decorative). */
  trailingIcon?: ReactNode;
}

export type ButtonAsButtonProps = CommonProps &
  ComponentProps<"button"> & {
    href?: undefined;
    /** Shows a spinner, sets aria-busy and ignores clicks while keeping focus on the button. */
    loading?: boolean;
  };

export type ButtonAsLinkProps = CommonProps &
  Omit<ComponentProps<typeof Link>, "href"> & {
    /** Renders a Next.js <Link> styled as a button (navigation, not an action). */
    href: string;
  };

export type ButtonProps = ButtonAsButtonProps | ButtonAsLinkProps;

/**
 * Button — one primary action per view. States: default, hover, focus-visible (global ring),
 * active, disabled, loading. Pass `href` for navigation (renders a link).
 */
export function Button(props: ButtonProps) {
  if (props.href !== undefined) {
    const { variant, size, leadingIcon, trailingIcon, className, children, href, ...rest } = props;
    return (
      <Link href={href} className={buttonClasses(variant, size, className)} {...rest}>
        {leadingIcon}
        {children}
        {trailingIcon}
      </Link>
    );
  }
  const {
    variant,
    size,
    leadingIcon,
    trailingIcon,
    className,
    children,
    loading = false,
    type = "button",
    onClick,
    ...rest
  } = props;

  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    if (loading) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  }

  return (
    <button
      type={type}
      className={buttonClasses(variant, size, className)}
      aria-busy={loading || undefined}
      aria-disabled={loading || undefined}
      onClick={handleClick}
      {...rest}
    >
      {loading ? <SpinnerGlyph size="sm" /> : leadingIcon}
      {children}
      {loading ? null : trailingIcon}
    </button>
  );
}
