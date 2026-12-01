import type { MoneyEntry } from "@/lib/money";
import { Amount } from "@/components/money/amount";

type EntryMetaProps = { entry: MoneyEntry; show: boolean };

export function EntryMeta({ entry, show }: EntryMetaProps) {
  return (
    <span className="block truncate text-xs text-muted-foreground">
      {entry.note ? (
        <>
          <Amount value={entry.note.amount} show={show} /> {entry.note.label}
        </>
      ) : (
        entry.subtitle
      )}
    </span>
  );
}
