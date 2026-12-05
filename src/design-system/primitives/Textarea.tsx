"use client";

import type { ComponentProps } from "react";
import { cx } from "../utils/cx";
import { controlClasses, useFieldControl } from "./Field";

export type TextareaProps = ComponentProps<"textarea">;

/** Multi-line text control; vertical resize only. */
export function Textarea({ className, rows = 4, ...props }: TextareaProps) {
  const merged = useFieldControl(props);
  return <textarea rows={rows} className={cx(controlClasses, "resize-y py-2.5 leading-relaxed", className)} {...merged} />;
}
