import { ChartPlot } from "./ChartPlot";
import { axisFormatter, linearScale, type ChartDatum } from "./chartScale";

export interface BarChartProps {
  data: ChartDatum[];
  /** Becomes the SVG <title> (accessible name). */
  title: string;
  /** Becomes the SVG <desc>: summarise the takeaway, e.g. "Spending peaked in March". */
  description?: string;
  locale?: string;
  /** Axis number format, e.g. { style: "currency", currency: "INR" }. */
  format?: Intl.NumberFormatOptions;
  /** Index of a bar to emphasise in the accent colour; others are muted. Default: all accent. */
  highlightIndex?: number;
  className?: string;
}

/** Minimal pure-SVG bar chart (single series). Pair with ChartFrame for the data-table fallback. */
export function BarChart({ data, title, description, locale = "en-IN", format, highlightIndex, className }: BarChartProps) {
  const scale = linearScale(data.map((d) => d.value));
  const fmt = axisFormatter(locale, format);
  const slot = data.length > 0 ? 100 / data.length : 100;
  const barWidth = slot * 0.56;
  const zeroY = scale.toY(0);
  const labelEvery = Math.max(1, Math.ceil(data.length / 8));

  return (
    <ChartPlot
      title={title}
      description={description}
      scale={scale}
      formatTick={(v) => fmt.format(v)}
      className={className}
      xLabels={data
        .map((d, i) => ({ key: `${i}-${d.label}`, text: d.label, x: slot * i + slot / 2, i }))
        .filter((l) => l.i % labelEvery === 0)}
    >
      {data.map((d, i) => {
        const y = scale.toY(d.value);
        const muted = highlightIndex !== undefined && highlightIndex !== i;
        return (
          <rect
            key={`${i}-${d.label}`}
            x={slot * i + (slot - barWidth) / 2}
            y={Math.min(y, zeroY)}
            width={barWidth}
            height={Math.max(Math.abs(zeroY - y), 0.5)}
            className={muted ? "fill-border-strong" : d.value < 0 ? "fill-danger" : "fill-accent"}
          >
            <title>{`${d.label}: ${fmt.format(d.value)}`}</title>
          </rect>
        );
      })}
    </ChartPlot>
  );
}
