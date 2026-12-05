import { ChartPlot } from "./ChartPlot";
import { axisFormatter, linearScale, type ChartDatum } from "./chartScale";

export interface LineChartProps {
  data: ChartDatum[];
  /** Becomes the SVG <title> (accessible name). */
  title: string;
  /** Becomes the SVG <desc>: summarise the trend in words. */
  description?: string;
  locale?: string;
  format?: Intl.NumberFormatOptions;
  className?: string;
}

/** Minimal pure-SVG line chart (single series, no fill, no gradient). Pair with ChartFrame. */
export function LineChart({ data, title, description, locale = "en-IN", format, className }: LineChartProps) {
  const scale = linearScale(data.map((d) => d.value));
  const fmt = axisFormatter(locale, format);
  const last = data.length - 1;
  const xAt = (i: number) => (last <= 0 ? 50 : (i / last) * 100);
  const points = data.map((d, i) => `${xAt(i).toFixed(2)},${scale.toY(d.value).toFixed(2)}`).join(" ");
  const labelEvery = Math.max(1, Math.ceil(data.length / 6));

  return (
    <ChartPlot
      title={title}
      description={description}
      scale={scale}
      formatTick={(v) => fmt.format(v)}
      className={className}
      xLabels={data
        .map((d, i) => ({ key: `${i}-${d.label}`, text: d.label, x: xAt(i), i }))
        .filter((l) => l.i % labelEvery === 0 || l.i === last)}
    >
      {data.length > 1 ? (
        <polyline
          points={points}
          fill="none"
          className="stroke-accent"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      ) : null}
      {data.length === 1 ? (
        <line
          x1={0}
          x2={100}
          y1={scale.toY(data[0]?.value ?? 0)}
          y2={scale.toY(data[0]?.value ?? 0)}
          className="stroke-accent"
          strokeWidth={2}
          vectorEffect="non-scaling-stroke"
        />
      ) : null}
    </ChartPlot>
  );
}
