/** One point of a single-series chart. */
export interface ChartDatum {
  label: string;
  value: number;
}

export interface LinearScale {
  min: number;
  max: number;
  ticks: number[];
  /** Maps a value to 0..100 (percent from the top of the plot). */
  toY: (value: number) => number;
}

function niceStep(range: number, count: number): number {
  const raw = range / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  const nice = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10;
  return nice * mag;
}

/** A "nice" linear scale that always includes zero, with ~4 gridline intervals. */
export function linearScale(values: number[], tickCount = 4): LinearScale {
  const finite = values.filter(Number.isFinite);
  let lo = Math.min(0, ...finite);
  let hi = Math.max(0, ...finite);
  if (lo === hi) hi = lo + 1;
  const step = niceStep(hi - lo, tickCount);
  lo = Math.floor(lo / step) * step;
  hi = Math.ceil(hi / step) * step;
  const ticks: number[] = [];
  for (let t = lo; t <= hi + step / 2; t += step) ticks.push(Number(t.toPrecision(12)));
  const span = hi - lo;
  return { min: lo, max: hi, ticks, toY: (v) => ((hi - v) / span) * 100 };
}

/** Compact axis label formatter (e.g. ₹1.2L / 12K) honouring the caller's options. */
export function axisFormatter(locale: string, format?: Intl.NumberFormatOptions) {
  return new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1, ...format });
}
