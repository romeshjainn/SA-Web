"use client";

import { useId, useState, type ReactNode } from "react";
import { cx } from "../utils/cx";
import type { ChartDatum } from "./chartScale";

export interface ChartFrameProps {
  title: string;
  /** One-line takeaway shown under the title. */
  description?: string;
  /** The same data the chart draws; rendered as a real table on demand. */
  data: ChartDatum[];
  labelHeader?: string;
  valueHeader?: string;
  locale?: string;
  /** Full-precision value format for the table, e.g. { style: "currency", currency: "INR" }. */
  format?: Intl.NumberFormatOptions;
  headingLevel?: "h2" | "h3" | "h4";
  /** The SVG chart (BarChart, LineChart). */
  children: ReactNode;
  className?: string;
}

/**
 * Chart wrapper: title, description, the chart, and an always-available accessible data table
 * behind a "Show data table" toggle (aria-expanded/aria-controls).
 */
export function ChartFrame({
  title,
  description,
  data,
  labelHeader = "Label",
  valueHeader = "Value",
  locale = "en-IN",
  format,
  headingLevel: Heading = "h3",
  children,
  className,
}: ChartFrameProps) {
  const [showTable, setShowTable] = useState(false);
  const tableId = useId();
  const fmt = new Intl.NumberFormat(locale, format);

  return (
    <figure className={cx("m-0 flex min-w-0 flex-col gap-3", className)}>
      <figcaption className="flex flex-col gap-0.5">
        <Heading className="text-base font-semibold text-text text-balance">{title}</Heading>
        {description ? <p className="text-sm text-muted text-pretty">{description}</p> : null}
      </figcaption>
      {children}
      <div>
        <button
          type="button"
          aria-expanded={showTable}
          aria-controls={tableId}
          onClick={() => setShowTable((s) => !s)}
          className="inline-flex min-h-touch items-center rounded-md px-1 text-sm font-medium text-accent underline-offset-4 hover:underline"
        >
          {showTable ? "Hide data table" : "Show data table"}
        </button>
        <div id={tableId} hidden={!showTable} className="max-w-full overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <caption className="sr-only">{title}</caption>
            <thead>
              <tr className="border-b border-border-strong">
                <th scope="col" className="px-2 py-2 text-left font-medium text-muted">
                  {labelHeader}
                </th>
                <th scope="col" className="px-2 py-2 text-right font-medium text-muted">
                  {valueHeader}
                </th>
              </tr>
            </thead>
            <tbody>
              {data.map((d, i) => (
                <tr key={`${i}-${d.label}`} className="border-b border-border last:border-b-0">
                  <th scope="row" className="px-2 py-2 text-left font-normal text-text">
                    {d.label}
                  </th>
                  <td className="px-2 py-2 text-right text-text tabular">{fmt.format(d.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </figure>
  );
}
