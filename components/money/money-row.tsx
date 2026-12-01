import Link from "next/link";
import { ExternalLink, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import type { MoneyEntry } from "@/lib/money";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Amount } from "@/components/money/amount";

type MoneyRowProps = {
  entry: MoneyEntry;
  show: boolean;
  onEdit: () => void;
  onDelete: () => void;
};

const menuItemClass = "min-h-11 md:min-h-8";

export function MoneyRow({ entry, show, onEdit, onDelete }: MoneyRowProps) {
  const isBank = entry.source.type === "bank";

  return (
    <li className="flex items-center gap-1 pr-2">
      <button
        type="button"
        onClick={onEdit}
        className="flex min-h-14 min-w-0 flex-1 items-center gap-3 py-2.5 pl-4 text-left outline-none transition-colors duration-150 hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset md:pl-5"
      >
        <span className="sr-only">Edit</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{entry.title}</span>
          <span className="block truncate text-xs text-muted-foreground">{entry.subtitle}</span>
        </span>
        <Amount value={entry.amount} show={show} className="shrink-0 text-sm" />
      </button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="size-11 shrink-0 text-muted-foreground md:size-9" aria-label={`Actions for ${entry.title}`}>
            <MoreHorizontal aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem className={menuItemClass} onSelect={onEdit}>
            <Pencil aria-hidden />
            {isBank ? "Edit balance" : "Edit"}
          </DropdownMenuItem>
          {isBank ? (
            <DropdownMenuItem className={menuItemClass} asChild>
              <Link href={`/bank-accounts?id=${entry.id}`}>
                <ExternalLink aria-hidden />
                Open account
              </Link>
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem className={menuItemClass} variant="destructive" onSelect={onDelete}>
              <Trash2 aria-hidden />
              Delete
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}
