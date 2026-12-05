import type { ComponentProps } from "react";
import { cx } from "../utils/cx";

export interface SecretTextProps extends Omit<ComponentProps<"span">, "children"> {
  /** The secret. Only rendered into the DOM when `revealed` is true (or its last N chars). */
  value: string;
  /** Controlled by the parent (reveal/auto-hide policy lives with the owner of the secret). */
  revealed: boolean;
  /** When masked, show the last N characters (e.g. 4 for card numbers). Default 0. */
  visibleTail?: number;
  /** Spoken description of the masked state, e.g. "Card number". */
  label?: string;
}

const MASK = "••••";

/**
 * Secret value in the mono face. Masked by default with a fixed-length mask (never leaks length);
 * optional last-N tail. The parent controls `revealed`.
 */
export function SecretText({ value, revealed, visibleTail = 0, label = "Secret", className, ...rest }: SecretTextProps) {
  const tail = visibleTail > 0 ? value.slice(-visibleTail) : "";
  return (
    <span className={cx("font-mono tracking-wide break-all text-text", className)} data-revealed={revealed} {...rest}>
      {revealed ? (
        value
      ) : (
        <>
          <span aria-hidden="true">
            {visibleTail > 0 ? MASK : `${MASK}${MASK}`}
            {tail ? ` ${tail}` : null}
          </span>
          <span className="sr-only">{tail ? `${label} hidden, ending in ${tail.split("").join(" ")}` : `${label} hidden`}</span>
        </>
      )}
    </span>
  );
}
