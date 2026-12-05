"use client";

import type { ComponentProps } from "react";
import { cx } from "../utils/cx";
import { controlClasses, useFieldControl } from "./Field";

export type InputProps = ComponentProps<"input">;

/** Text input. Inside a Field it receives id, aria-describedby and aria-invalid automatically. */
export function Input({ className, type = "text", ...props }: InputProps) {
  const merged = useFieldControl(props);
  return <input type={type} className={cx(controlClasses, "py-2", className)} {...merged} />;
}
