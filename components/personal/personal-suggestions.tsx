"use client";

import { UserRoundCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { factPreview, type PersonalFact } from "@/lib/personal/details";

type PersonalSuggestionsProps = {
  facts: PersonalFact[];
  value: string;
  onPick: (fact: PersonalFact) => void;
};

export function PersonalSuggestions({ facts, value, onPick }: PersonalSuggestionsProps) {
  if (value.trim() || facts.length === 0) return null;

  return (
    <div role="group" aria-label="Suggested from your vault" className="mt-1.5 flex flex-wrap gap-1.5">
      {facts.map((fact) => {
        const preview = factPreview(fact);
        return (
          <button
            key={`${fact.key}-${fact.value}`}
            type="button"
            onClick={() => onPick(fact)}
            className="inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-lg border border-dashed px-3 py-1 text-left text-xs text-muted-foreground outline-none transition-colors duration-150 hover:border-solid hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring md:min-h-8 md:px-2.5"
          >
            <UserRoundCheck className="size-4 shrink-0 text-primary" aria-hidden />
            <span className="min-w-0 wrap-anywhere">
              <span className="font-medium text-foreground">Use {fact.label}</span>
              {preview && <span className={cn(preview !== fact.value && "font-mono tabular-nums")}> {preview}</span>}
              <span> · {fact.source}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
