import Link from "next/link";
import { cx } from "@/design-system/utils/cx";

export interface D5BarItem {
  id: string;
  label: string;
  value: number;
  /** Optional secondary line, e.g. "4 holdings". */
  note?: string;
  href?: string;
}

/**
 * Part-to-whole as sorted horizontal bars in one hue: length carries magnitude, the label and
 * value are always printed as text, so identity never depends on colour and no legend is needed.
 */
export function D5BarList({
  items,
  format,
  label,
  hidden = false,
  className,
}: {
  items: D5BarItem[];
  format: (value: number) => string;
  /** Accessible name for the list. */
  label: string;
  /** Hide amounts (privacy); bars and percentages stay. */
  hidden?: boolean;
  className?: string;
}) {
  const sorted = [...items].sort((a, b) => b.value - a.value);
  const total = sorted.reduce((s, i) => s + i.value, 0);
  const max = sorted[0]?.value ?? 1;
  return (
    <ul aria-label={label} className={cx("flex flex-col gap-4", className)}>
      {sorted.map((item) => {
        const pct = total > 0 ? (item.value / total) * 100 : 0;
        const body = (
          <>
            <div className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 truncate text-sm text-text">
                {item.label}
                {item.note ? <span className="ml-2 text-muted">{item.note}</span> : null}
              </span>
              <span className="shrink-0 text-sm tabular text-text">
                {hidden ? "••••" : format(item.value)}
                <span className="ml-2 inline-block w-12 text-right text-muted">{pct.toFixed(1)}%</span>
              </span>
            </div>
            <div aria-hidden="true" className="mt-1.5 h-2 w-full rounded-pill bg-sunken">
              <div className="h-2 rounded-pill bg-accent" style={{ width: `${Math.max((item.value / max) * 100, 1)}%` }} />
            </div>
          </>
        );
        return (
          <li key={item.id}>
            {item.href ? (
              <Link href={item.href} className="block rounded-md py-1 hover:bg-sunken/60">
                {body}
              </Link>
            ) : (
              <div className="py-1">{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
