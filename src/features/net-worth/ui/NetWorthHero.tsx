"use client";

import { useId, useState } from "react";
import { AllocationBar, IconButton } from "@/design-system/primitives";
import { ArrowUpRightIcon, ChevronDownIcon, EyeIcon, EyeOffIcon } from "@/design-system/icons";
import { cx } from "@/design-system/utils/cx";
import { NW_CATEGORIES, NW_ITEMS, NW_TREND, netWorthSummary, netWorthTotals } from "@/design-data/net-worth";
import { formatPercent, inr } from "@/shared/ui/patterns/d5-format";
import { Amount } from "@/features/money/ui/parts";

/** Single-series trend: no axes, one image with a plain summary. */
function Sparkline({ values, label }: { values: number[]; label: string }) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const last = values.length - 1;
  const pts = values.map((v, i) => `${((i / last) * 100).toFixed(2)},${(30 - ((v - min) / span) * 26).toFixed(2)}`);
  const end = pts[last]?.split(",") ?? ["100", "4"];
  return (
    <svg viewBox="-2 0 104 34" preserveAspectRatio="none" role="img" aria-label={label} className="h-16 w-full overflow-visible">
      <polygon points={`0,34 ${pts.join(" ")} 100,34`} className="fill-accent-soft" />
      <polyline
        points={pts.join(" ")}
        fill="none"
        className="stroke-accent"
        strokeWidth={2}
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      <circle cx={end[0]} cy={end[1]} r={3} className="fill-accent stroke-surface" strokeWidth={2} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Net worth at the top of Money: the figure, a year's trend, what you own and one line for what you owe. */
export function NetWorthHero({ hidden, onToggleHidden }: { hidden: boolean; onToggleHidden: () => void }) {
  const [owedOpen, setOwedOpen] = useState(false);
  const owedId = useId();
  const { owned, owed, net } = netWorthSummary();
  const totals = netWorthTotals();
  const first = NW_TREND[0]?.value ?? net;
  const change = net - first;
  const assets = NW_CATEGORIES.filter((c) => c.side === "asset").map((c) => ({ id: c.id, label: c.label, value: totals[c.id] }));
  const debts = NW_ITEMS.filter((i) => i.included && NW_CATEGORIES.find((c) => c.id === i.category)?.side === "liability");

  return (
    <section aria-labelledby="money-net" className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_16rem] lg:items-end">
      <div>
        <div className="flex items-center gap-1">
          <h2 id="money-net" className="text-sm text-muted">
            Net worth
          </h2>
          <IconButton
            label={hidden ? "Show amounts" : "Hide amounts"}
            aria-pressed={hidden}
            icon={hidden ? <EyeIcon size={16} /> : <EyeOffIcon size={16} />}
            onClick={onToggleHidden}
            className="text-subtle"
          />
        </div>
        <p className="font-display text-display font-semibold text-text">
          <Amount value={net} hidden={hidden} />
        </p>
        <p className={cx("mt-3 flex items-center gap-1.5 text-sm tabular", change >= 0 ? "text-success" : "text-danger")}>
          {change >= 0 ? <ArrowUpRightIcon size={16} /> : null}
          {hidden ? "••••" : `${change >= 0 ? "+" : "−"}${inr(Math.abs(change))}`}
          <span className="text-muted">({formatPercent((change / first) * 100)}) over a year</span>
        </p>
      </div>

      <div>
        <Sparkline
          values={NW_TREND.map((t) => t.value)}
          label={`Net worth over the last 12 months, from ${NW_TREND[0]?.label} to ${NW_TREND.at(-1)?.label}, ${change >= 0 ? "up" : "down"} ${formatPercent((change / first) * 100)}.`}
        />
        <p className="mt-1 flex justify-between text-xs text-subtle">
          <span>{NW_TREND[0]?.label}</span>
          <span>{NW_TREND.at(-1)?.label}</span>
        </p>
      </div>

      <div className="lg:col-span-2">
        <AllocationBar items={assets} format={inr} label="What you own" hideValues={hidden} />
        <div className="mt-2 border-t border-border pt-1">
          <button
            type="button"
            aria-expanded={owedOpen}
            aria-controls={owedId}
            onClick={() => setOwedOpen((o) => !o)}
            className="flex min-h-touch w-full items-center justify-between gap-4 text-left text-sm text-muted hover:text-text"
          >
            <span>
              <Amount value={owned} hidden={hidden} className="text-text" /> owned, <Amount value={owed} hidden={hidden} className="text-text" /> owed
            </span>
            <ChevronDownIcon size={18} className={cx("shrink-0 transition-transform duration-[var(--pv-dur-fast)]", owedOpen && "rotate-180")} />
          </button>
          <ul id={owedId} hidden={!owedOpen} className="divide-y divide-border border-t border-border text-sm">
            {debts.map((d) => (
              <li key={d.id} className="flex items-baseline justify-between gap-4 py-2.5">
                <span className="min-w-0 text-muted">{d.name}</span>
                <Amount value={d.amount} hidden={hidden} className="text-text" />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
