import type { ComponentProps } from "react";
import { cx } from "../utils/cx";

/** Content for assistive technology only (screen-reader text). */
export function VisuallyHidden({ className, ...rest }: ComponentProps<"span">) {
  return <span className={cx("sr-only", className)} {...rest} />;
}
