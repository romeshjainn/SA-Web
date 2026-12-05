"use client";

import { useId, useState, type KeyboardEvent, type PointerEvent } from "react";
import { cx } from "@/design-system/utils/cx";

export interface D5TrendPoint {
  label: string;
  value: number;
}

function niceTicks(lo: number, hi: number, count = 4): number[] {
  if (lo === hi) hi = lo + 1;
  const raw = (hi - lo) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const n = raw / mag;
  const step = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * mag;
  const ticks: number[] = [];
  for (let t = Math.floor(lo / step) * step; t <= Math.ceil(hi / step) * step + step / 2; t += step) ticks.push(t);
  return ticks;
}

/**
 * Single-series line with a crosshair + tooltip on hover, and arrow-key stepping when focused
 * (the current point is announced politely). Pair with ChartFrame for the data-table fallback.
 */
export function D5TrendChart({
  data,
  title,
  format,
  axisFormat,
  className,
}: {
  data: D5TrendPoint[];
  title: string;
  format: (v: number) => string;
  axisFormat: (v: number) => string;
  className?: string;
}) {
  const [active, setActive] = useState<number | null>(null);
  const liveId = useId();
  const values = data.map((d) => d.value);
  const ticks = niceTicks(Math.min(...values), Math.max(...values));
  const lo = ticks[0] ?? 0;
  const hi = ticks[ticks.length - 1] ?? 1;
  const toY = (v: number) => ((hi - v) / (hi - lo || 1)) * 100;
  const last = data.length - 1;
  const toX = (i: number) => (last <= 0 ? 50 : (i / last) * 100);
  const points = data.map((d, i) => `${toX(i).toFixed(2)},${toY(d.value).toFixed(2)}`).join(" ");
  const point = active !== null ? data[active] : undefined;
  const labelEvery = Math.max(1, Math.ceil(data.length / 6));

  function onMove(e: PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1);
    setActive(Math.round(ratio * last));
  }
  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const dir = e.key === "ArrowRight" ? 1 : -1;
      setActive((a) => Math.min(Math.max((a ?? last) + dir, 0), last));
    } else if (e.key === "Home") setActive(0);
    else if (e.key === "End") setActive(last);
  }

  return (
    <div className={cx("grid grid-cols-[auto_minmax(0,1fr)] gap-x-2", className)}>
      <div aria-hidden="true" className="relative w-12 text-right text-xs text-muted tabular">
        {ticks.map((t) => (
          <span key={t} className="absolute right-0 -translate-y-1/2 whitespace-nowrap" style={{ top: `${toY(t)}%` }}>
            {axisFormat(t)}
          </span>
        ))}
      </div>
      <div
        tabIndex={0}
        role="group"
        aria-label={`${title}. Use the left and right arrow keys to step through points.`}
        aria-describedby={liveId}
        onPointerMove={onMove}
        onPointerLeave={() => setActive(null)}
        onKeyDown={onKey}
        onBlur={() => setActive(null)}
        className="relative h-48 touch-pan-y rounded-sm sm:h-56"
      >
        <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="block size-full overflow-visible">
          {ticks.map((t) => (
            <line key={t} x1={0} x2={100} y1={toY(t)} y2={toY(t)} className="stroke-border" strokeWidth={1} vectorEffect="non-scaling-stroke" />
          ))}
          <polyline
            points={points}
            fill="none"
            className="stroke-accent"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {point && active !== null ? (
          <>
            <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 w-px bg-border-strong" style={{ left: `${toX(active)}%` }} />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent ring-2 ring-raised"
              style={{ left: `${toX(active)}%`, top: `${toY(point.value)}%` }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 z-10 rounded-md border border-border bg-raised px-2.5 py-1.5 text-xs shadow-1"
              style={{
                left: `${toX(active)}%`,
                transform: `translateX(${toX(active) > 70 ? "calc(-100% - 8px)" : "8px"})`,
              }}
            >
              <span className="block text-muted">{point.label}</span>
              <span className="block font-medium tabular text-text">{format(point.value)}</span>
            </div>
          </>
        ) : null}
      </div>
      <p id={liveId} aria-live="polite" className="sr-only">
        {point ? `${point.label}: ${format(point.value)}` : ""}
      </p>
      <div />
      <div aria-hidden="true" className="relative col-start-2 mt-1.5 h-5 text-xs text-muted">
        {data.map((d, i) =>
          i % labelEvery === 0 || i === last ? (
            <span
              key={`${i}-${d.label}`}
              className={cx("absolute top-0 whitespace-nowrap", i === last ? "-translate-x-full" : i === 0 ? "" : "-translate-x-1/2")}
              style={{ left: `${toX(i)}%` }}
            >
              {d.label}
            </span>
          ) : null,
        )}
      </div>
    </div>
  );
}
