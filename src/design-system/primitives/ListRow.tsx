import Link from "next/link";
import type { MouseEventHandler, ReactNode } from "react";
import { cx } from "../utils/cx";

interface ListRowBase {
  /** Leading visual (icon, Monogram, card thumbnail). Decorative. */
  leading?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  /** Short secondary text on the right (date, amount). */
  meta?: ReactNode;
  /** Trailing visual (chevron, badge). Must not be interactive inside link/button rows. */
  trailing?: ReactNode;
  className?: string;
}

export type ListRowProps =
  | (ListRowBase & { href: string; onClick?: undefined })
  | (ListRowBase & { href?: undefined; onClick: MouseEventHandler<HTMLButtonElement> })
  | (ListRowBase & { href?: undefined; onClick?: undefined });

const ROW =
  "group flex w-full min-h-14 items-center gap-3 px-4 py-2.5 text-left touch-manipulation " +
  "[-webkit-tap-highlight-color:transparent]";
const INTERACTIVE = "transition-colors duration-[var(--pv-dur-fast)] ease-pv hover:bg-sunken active:bg-sunken";

/**
 * One row in a list: leading slot, title + subtitle (truncate), meta and trailing slot.
 * Renders a link (`href`), a button (`onClick`) or a static row. ≥ 56px tall.
 */
export function ListRow({ leading, title, subtitle, meta, trailing, className, href, onClick }: ListRowProps) {
  const content = (
    <>
      {leading ? <span className="flex shrink-0 items-center text-muted">{leading}</span> : null}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-base text-text">{title}</span>
        {subtitle ? <span className="truncate text-sm text-muted">{subtitle}</span> : null}
      </span>
      {meta ? <span className="shrink-0 text-sm text-muted tabular">{meta}</span> : null}
      {trailing ? <span className="flex shrink-0 items-center text-subtle">{trailing}</span> : null}
    </>
  );
  if (href !== undefined) {
    return (
      <Link href={href} className={cx(ROW, INTERACTIVE, className)}>
        {content}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={cx(ROW, INTERACTIVE, className)}>
        {content}
      </button>
    );
  }
  return <div className={cx(ROW, className)}>{content}</div>;
}
