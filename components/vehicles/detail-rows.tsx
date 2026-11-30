import { cn } from "@/lib/utils";
import { MaskedValue } from "@/components/common/masked-value";

export type DetailRow = {
  label: string;
  value?: string;
  mono?: boolean;
  copy?: boolean;
  sensitive?: boolean;
};

type DetailRowsProps = { rows: DetailRow[] } & React.ComponentProps<"dl">;

export function DetailRows({ rows, className, ...props }: DetailRowsProps) {
  return (
    <dl className={cn("grid sm:grid-cols-2 sm:gap-x-6", className)} {...props}>
      {rows.map((row, index) => (
        <div key={`${row.label}-${index}`} className="min-w-0 border-b py-2.5 last:border-b-0 sm:border-b-0">
          <dt className="text-xs text-muted-foreground">{row.label}</dt>
          <dd className="mt-0.5 flex min-h-5 items-center">
            {!row.value ? (
              <span className="text-sm text-muted-foreground">Not added</span>
            ) : row.copy || row.sensitive ? (
              <MaskedValue label={row.label} value={row.value} sensitive={Boolean(row.sensitive)} className="-my-2" />
            ) : (
              <span className={cn("block truncate text-sm font-medium", row.mono && "font-mono tabular-nums")}>{row.value}</span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
