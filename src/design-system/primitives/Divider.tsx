import { cx } from "../utils/cx";

export interface DividerProps {
  orientation?: "horizontal" | "vertical";
  /** Purely visual divider hidden from assistive technology. */
  decorative?: boolean;
  className?: string;
}

/** Hairline rule (a signature of the Quiet Ledger direction). */
export function Divider({ orientation = "horizontal", decorative = false, className }: DividerProps) {
  if (orientation === "vertical") {
    return (
      <div
        role={decorative ? "none" : "separator"}
        aria-orientation={decorative ? undefined : "vertical"}
        className={cx("w-px self-stretch bg-border", className)}
      />
    );
  }
  return (
    <hr
      aria-hidden={decorative || undefined}
      className={cx("m-0 h-px w-full border-0 bg-border", className)}
    />
  );
}
