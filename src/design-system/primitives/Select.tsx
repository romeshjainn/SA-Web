"use client";

import type { ComponentProps } from "react";
import { cx } from "../utils/cx";
import { ChevronDownIcon } from "../icons";
import { controlClasses, useFieldControl } from "./Field";

export type SelectProps = ComponentProps<"select">;

/** Native <select> (best mobile UX, fully accessible) with a token-styled shell. */
export function Select({ className, children, ...props }: SelectProps) {
  const merged = useFieldControl(props);
  return (
    <div className={cx("relative", className)}>
      <select className={cx(controlClasses, "appearance-none py-2 pr-10")} {...merged}>
        {children}
      </select>
      <ChevronDownIcon size={18} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted" />
    </div>
  );
}
