import type { ComponentProps } from "react";
import { cx } from "../utils/cx";

/** Keyboard key hint, e.g. <Kbd>Ctrl</Kbd>&nbsp;<Kbd>K</Kbd>. */
export function Kbd({ className, ...rest }: ComponentProps<"kbd">) {
  return (
    <kbd
      className={cx(
        "inline-flex h-6 min-w-6 items-center justify-center rounded-sm border border-border bg-sunken px-1.5",
        "font-mono text-xs text-muted",
        className,
      )}
      {...rest}
    />
  );
}
