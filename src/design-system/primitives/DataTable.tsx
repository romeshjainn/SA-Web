import { useId, type ReactNode } from "react";
import { cx } from "../utils/cx";

export interface DataTableColumn<T> {
  id: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  /** "end" for numbers/money (right-aligned, tabular). */
  align?: "start" | "end";
  /** Marks this column's cells as row headers (<th scope="row">) and the stacked card title. */
  isRowHeader?: boolean;
}

export interface DataTableProps<T> {
  /** Required: names the table for assistive technology. */
  caption: ReactNode;
  /** Visually hide the caption when a visible heading already names the table. */
  hideCaption?: boolean;
  columns: DataTableColumn<T>[];
  rows: T[];
  getRowKey: (row: T, index: number) => string;
  /**
   * Below 768px: "stack" renders the same data as labelled cards; "scroll" keeps the table and
   * scrolls horizontally inside its own focusable region. Never causes page-level overflow.
   */
  layout?: "stack" | "scroll";
  /** Shown when `rows` is empty. */
  emptyMessage?: ReactNode;
  className?: string;
}

function alignClass(align: "start" | "end" | undefined) {
  return align === "end" ? "text-right tabular" : "text-left";
}

/** Responsive data table: a real <table> at ≥ 768px, stacked cards or contained scroll below. */
export function DataTable<T>({
  caption,
  hideCaption = false,
  columns,
  rows,
  getRowKey,
  layout = "stack",
  emptyMessage = "Nothing here yet.",
  className,
}: DataTableProps<T>) {
  const captionId = useId();
  const stacked = layout === "stack";

  const table = (
    <table
      className={cx(
        "w-full border-collapse text-sm",
        stacked ? "hidden md:table" : "min-w-[36rem] md:min-w-0",
      )}
    >
      <caption id={captionId} className={cx("pb-2 text-left text-sm font-medium text-muted", hideCaption && "sr-only")}>
        {caption}
      </caption>
      <thead>
        <tr className="border-b border-border-strong">
          {columns.map((col) => (
            <th key={col.id} scope="col" className={cx("px-3 py-2.5 font-medium text-muted", alignClass(col.align))}>
              {col.header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 ? (
          <tr>
            <td colSpan={columns.length} className="px-3 py-6 text-center text-muted">
              {emptyMessage}
            </td>
          </tr>
        ) : (
          rows.map((row, i) => (
            <tr key={getRowKey(row, i)} className="border-b border-border last:border-b-0">
              {columns.map((col) =>
                col.isRowHeader ? (
                  <th key={col.id} scope="row" className={cx("px-3 py-3 font-medium text-text", alignClass(col.align))}>
                    {col.cell(row)}
                  </th>
                ) : (
                  <td key={col.id} className={cx("px-3 py-3 text-text", alignClass(col.align))}>
                    {col.cell(row)}
                  </td>
                ),
              )}
            </tr>
          ))
        )}
      </tbody>
    </table>
  );

  if (!stacked) {
    return (
      <div
        role="region"
        aria-labelledby={captionId}
        tabIndex={0}
        className={cx("max-w-full overflow-x-auto overscroll-x-contain", className)}
      >
        {table}
      </div>
    );
  }

  const titleCol = columns.find((c) => c.isRowHeader);
  return (
    <div className={cx("max-w-full", className)}>
      {table}
      <div className="md:hidden">
        <p id={`${captionId}-stack`} className={cx("pb-2 text-sm font-medium text-muted", hideCaption && "sr-only")}>
          {caption}
        </p>
        {rows.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted">{emptyMessage}</p>
        ) : (
          <ul aria-labelledby={`${captionId}-stack`} className="flex flex-col gap-2">
            {rows.map((row, i) => (
              <li key={getRowKey(row, i)} className="rounded-md border border-border bg-raised px-4 py-3">
                {titleCol ? <p className="mb-2 font-medium break-words text-text">{titleCol.cell(row)}</p> : null}
                <dl className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-x-3 gap-y-1.5 text-sm">
                  {columns
                    .filter((c) => c !== titleCol)
                    .map((col) => (
                      <div key={col.id} className="contents">
                        <dt className="text-muted">{col.header}</dt>
                        <dd className={cx("m-0 min-w-0 break-words text-text", col.align === "end" && "text-right tabular")}>
                          {col.cell(row)}
                        </dd>
                      </div>
                    ))}
                </dl>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
