import { ArrowRight } from "lucide-react";
import { formatDateTime } from "@/lib/format";
import type { BalanceChange } from "@/lib/types";
import { Amount } from "@/components/money/amount";

type BalanceHistoryProps = { history: BalanceChange[]; show: boolean };

export function BalanceHistory({ history, show }: BalanceHistoryProps) {
  return (
    <ul className="divide-y">
      {history.map((change, index) => (
        <li key={`${change.at}-${index}`} className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-0.5 py-2">
          <span className="flex min-w-0 flex-wrap items-center gap-x-1.5 text-sm">
            <Amount value={change.from} show={show} className="text-muted-foreground" />
            <ArrowRight className="size-3.5 shrink-0 text-muted-foreground" aria-label="to" />
            <Amount value={change.to} show={show} className="font-medium" />
          </span>
          <span className="text-xs text-muted-foreground">{formatDateTime(change.at)}</span>
        </li>
      ))}
    </ul>
  );
}
