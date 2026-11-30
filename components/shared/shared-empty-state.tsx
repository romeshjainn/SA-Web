import Link from "next/link";
import { History, Link2Off, SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/common/empty-state";

type SharedEmptyStateProps =
  | { variant: "active" }
  | { variant: "history" }
  | { variant: "no-results"; query: string; onClear: () => void };

export function SharedEmptyState(props: SharedEmptyStateProps) {
  if (props.variant === "no-results") {
    return (
      <EmptyState icon={SearchX} title={`No links match “${props.query}”`} description="Try a document name, a recipient or part of the link.">
        <Button variant="outline" onClick={props.onClear} className="h-11 md:h-9">
          Clear search
        </Button>
      </EmptyState>
    );
  }

  if (props.variant === "history") {
    return <EmptyState icon={History} title="No past links" description="Expired and revoked links are kept here for your records." />;
  }

  return (
    <EmptyState
      icon={Link2Off}
      title="Nothing shared right now"
      description="Share a document from your vault and the link shows up here until it expires."
    >
      <Button asChild className="h-11 md:h-9">
        <Link href="/documents">Go to documents</Link>
      </Button>
    </EmptyState>
  );
}
