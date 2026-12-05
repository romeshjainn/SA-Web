import { useId, type ReactNode } from "react";
import { cx } from "../utils/cx";
import type { LinearScale } from "./chartScale";

export interface ChartPlotProps {
  title: string;
  description?: string;
  scale: LinearScale;
  formatTick: (value: number) => string;
  /** X-axis labels: each with a horizontal position in percent. */
  xLabels: { key: string; text: string; x: number }[];
  /** SVG marks drawn in a 100×100 viewBox (stretched to the plot box). */
  children: ReactNode;
  className?: string;
}

/**
 * Shared plot frame for the minimal charts. Marks live in a stretched 100×100 SVG
 * (non-scaling strokes) so they fill any width; text is HTML so it never distorts or shrinks.
 * Axis text is aria-hidden: the SVG's <title>/<desc> and ChartFrame's data table carry the data.
 */
export function ChartPlot({ title, description, scale, formatTick, xLabels, children, className }: ChartPlotProps) {
  const titleId = useId();
  const descId = useId();
  return (
    <div className={cx("grid grid-cols-[auto_minmax(0,1fr)] gap-x-2", className)}>
      <div aria-hidden="true" className="relative w-10 text-right text-xs text-muted tabular">
        {scale.ticks.map((t) => (
          <span key={t} className="absolute right-0 -translate-y-1/2 whitespace-nowrap" style={{ top: `${scale.toY(t)}%` }}>
            {formatTick(t)}
          </span>
        ))}
      </div>
      <svg
        role="img"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="block h-44 w-full overflow-visible sm:h-52"
      >
        <title id={titleId}>{title}</title>
        {description ? <desc id={descId}>{description}</desc> : null}
        <g className="stroke-border" strokeWidth={1}>
          {scale.ticks.map((t) => (
            <line
              key={t}
              x1={0}
              x2={100}
              y1={scale.toY(t)}
              y2={scale.toY(t)}
              vectorEffect="non-scaling-stroke"
              className={t === 0 ? "stroke-border-strong" : undefined}
            />
          ))}
        </g>
        {children}
      </svg>
      <div />
      <div aria-hidden="true" className="relative mt-1.5 h-5 text-xs text-muted">
        {xLabels.map((l) => (
          <span
            key={l.key}
            className="absolute top-0 max-w-[25%] -translate-x-1/2 truncate whitespace-nowrap"
            style={{ left: `${l.x}%` }}
          >
            {l.text}
          </span>
        ))}
      </div>
    </div>
  );
}
