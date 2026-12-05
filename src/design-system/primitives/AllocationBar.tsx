"use client";

import { useId, useState } from "react";
import { cx } from "../utils/cx";

export interface AllocationItem {
  id: string;
  label: string;
  value: number;
}

export interface AllocationBarProps {
  /** Parts in their canonical order; colour follows this order, never the rank. */
  items: AllocationItem[];
  /** Formats a value for the legend and the full list. */
  format: (value: number) => string;
  /** Accessible name for the whole bar, e.g. "Allocation by asset type". */
  label: string;
  /** Largest parts that get their own colour; the rest fold into "Other". */
  maxParts?: number;
  /** Replace values with dots (privacy). */
  hideValues?: boolean;
  className?: string;
}

const FILLS = ["bg-tint-1", "bg-tint-2", "bg-tint-3", "bg-tint-4", "bg-tint-5", "bg-tint-6"] as const;
const OTHER_FILL = "bg-border-strong";

function pct(value: number, total: number) {
  return total > 0 ? (value / total) * 100 : 0;
}

/**
 * One stacked bar of a whole, with a short legend. Parts beyond `maxParts` fold into "Other";
 * the full list (a plain table) opens below so nothing is colour-only.
 */
export function AllocationBar({ items, format, label, maxParts = 4, hideValues = false, className }: AllocationBarProps) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const parts = items.filter((i) => i.value > 0);
  const total = parts.reduce((s, i) => s + i.value, 0);
  const top = [...parts].sort((a, b) => b.value - a.value).slice(0, Math.min(maxParts, FILLS.length));
  const topIds = new Set(top.map((t) => t.id));
  const shown = parts.filter((p) => topIds.has(p.id));
  // Colour slots go to the shown parts in canonical order, so no two parts share a hue.
  const fillOf = new Map(shown.map((p, i) => [p.id, FILLS[i]]));
  const otherValue = parts.filter((p) => !topIds.has(p.id)).reduce((s, p) => s + p.value, 0);
  const segments = [
    ...shown.map((p) => ({ id: p.id, label: p.label, value: p.value, fill: fillOf.get(p.id) ?? OTHER_FILL })),
    ...(otherValue > 0 ? [{ id: "__other", label: "Other", value: otherValue, fill: OTHER_FILL }] : []),
  ];
  const money = (v: number) => (hideValues ? "••••" : format(v));

  return (
    <div className={className}>
      <div role="img" aria-label={`${label}: ${segments.map((s) => `${s.label} ${Math.round(pct(s.value, total))}%`).join(", ")}`} className="flex h-3 w-full gap-0.5">
        {segments.map((s) => (
          <span
            key={s.id}
            title={`${s.label}: ${Math.round(pct(s.value, total))}%`}
            className={cx("h-full min-w-1 first:rounded-l-pill last:rounded-r-pill", s.fill)}
            style={{ width: `${pct(s.value, total)}%` }}
          />
        ))}
      </div>

      <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-[repeat(auto-fill,minmax(9rem,1fr))]">
        {segments.map((s) => (
          <li key={s.id} className="flex min-w-0 items-start gap-2">
            <span aria-hidden="true" className={cx("mt-1.5 size-2 shrink-0 rounded-pill", s.fill)} />
            <span className="min-w-0">
              <span className="block truncate text-sm text-muted">{s.label}</span>
              <span className="block text-base text-text tabular">{Math.round(pct(s.value, total))}%</span>
            </span>
          </li>
        ))}
      </ul>

      {parts.length > 0 ? (
        <>
          <button
            type="button"
            aria-expanded={open}
            aria-controls={listId}
            onClick={() => setOpen((o) => !o)}
            className="mt-2 flex min-h-touch items-center text-sm text-muted hover:text-text"
          >
            {open ? "Hide details" : "Show details"}
          </button>
          <table id={listId} hidden={!open} className="w-full text-sm">
            <caption className="sr-only">{label}</caption>
            <tbody className="divide-y divide-border border-y border-border">
              {parts.map((p) => (
                <tr key={p.id}>
                  <th scope="row" className="py-2 text-left font-normal text-muted">
                    <span className="flex items-center gap-2">
                      <span aria-hidden="true" className={cx("size-2 rounded-pill", topIds.has(p.id) ? fillOf.get(p.id) : OTHER_FILL)} />
                      {p.label}
                    </span>
                  </th>
                  <td className="py-2 text-right text-text tabular">{money(p.value)}</td>
                  <td className="w-14 py-2 text-right text-muted tabular">{Math.round(pct(p.value, total))}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      ) : null}
    </div>
  );
}
