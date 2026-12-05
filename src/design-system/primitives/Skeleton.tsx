import type { ComponentProps } from "react";
import { cx } from "../utils/cx";

export interface SkeletonProps extends ComponentProps<"div"> {
  /** Shape preset; size it with width/height classes. */
  shape?: "line" | "block" | "circle";
}

const SHAPES = { line: "h-4 rounded-sm", block: "rounded-md", circle: "rounded-pill" } as const;

/**
 * Placeholder while content loads. Decorative (aria-hidden): announce loading once with a
 * Spinner or `aria-busy` on the region instead. Pulse stops under prefers-reduced-motion.
 */
export function Skeleton({ shape = "line", className, ...rest }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cx("animate-pulse bg-sunken motion-reduce:animate-none", SHAPES[shape], className)}
      {...rest}
    />
  );
}
