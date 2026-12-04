"use client";

import { useState } from "react";
import { ChevronRight, ChevronUp, Layers, Plus } from "lucide-react";
import type { VaultDocument } from "@/lib/types";
import { groupDocumentSets } from "@/lib/document-types";
import { plural } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { DocumentCard } from "@/components/documents/document-card";
import { DocumentFace } from "@/components/documents/document-face";
import { DocumentThumb } from "@/components/documents/document-thumb";

type DocumentListProps = {
  documents: VaultDocument[];
  stacked: boolean;
  wide?: boolean;
  selectedIds?: string[];
  onOpen: (id: string) => void;
  onAddToSet: (set: string) => void;
};

const gridClass = "grid grid-cols-1 max-md:divide-y md:grid-cols-3 md:gap-x-4 md:gap-y-4";
const wideGridClass = "lg:grid-cols-3 xl:grid-cols-4";
const halfGridClass = "lg:grid-cols-2";

export function DocumentList({ documents, stacked, wide, selectedIds, onOpen, onAddToSet }: DocumentListProps) {
  const listClass = cn(gridClass, wide ? wideGridClass : halfGridClass);
  const [openSets, setOpenSets] = useState<string[]>([]);

  const card = (doc: VaultDocument) => (
    <DocumentCard
      key={doc.id}
      document={doc}
      selection={selectedIds && (selectedIds.includes(doc.id) ? "selected" : "unselected")}
      onOpen={() => onOpen(doc.id)}
    />
  );

  if (!stacked) return <ul className={listClass}>{documents.map(card)}</ul>;

  const toggle = (set: string) => setOpenSets((sets) => (sets.includes(set) ? sets.filter((item) => item !== set) : [...sets, set]));

  return (
    <ul className={listClass}>
      {groupDocumentSets(documents).map(({ set, docs }) => {
        if (!set) return card(docs[0]);
        const open = openSets.includes(set);

        if (!open)
          return (
            <li key={`set:${set}`} className="relative flex min-w-0 items-center gap-3 py-2.5 md:block md:py-0 md:card-scroll">
              <button
                type="button"
                aria-expanded={false}
                aria-label={`Open set ${set}, ${plural(docs.length, "document")}`}
                onClick={() => toggle(set)}
                className="block shrink-0 rounded-lg transition-opacity duration-150 active:opacity-70 md:press md:active:opacity-100 pt-1.5 outline-none after:absolute after:inset-0 focus-visible:ring-4 focus-visible:ring-ring/50 md:w-full md:rounded-xl md:pt-2.5 md:after:hidden"
              >
                <span className="relative block">
                  <span aria-hidden className="absolute inset-x-2 -top-1.5 h-6 rounded-lg border bg-card md:hidden" />
                  <span aria-hidden className="absolute inset-x-4 -top-2.5 h-10 rounded-xl border bg-muted max-md:hidden" />
                  <span aria-hidden className="absolute inset-x-2 -top-1.5 h-10 rounded-xl border bg-card max-md:hidden" />
                  <DocumentThumb document={docs[0]} className="md:hidden" />
                  <span className="block max-md:hidden">
                    <DocumentFace document={docs[0]} revealed={false} compact />
                  </span>
                </span>
              </button>
              <div className="min-w-0 flex-1 md:px-0.5 md:pt-2">
                <p className="truncate text-sm font-medium">{set}</p>
                <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                  <Layers className="size-3 shrink-0" aria-hidden />
                  {plural(docs.length, "document")}
                </p>
              </div>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground md:hidden" aria-hidden />
            </li>
          );

        return (
          <li key={`set:${set}`} className="col-span-full rounded-xl max-md:my-2 border bg-subtle p-3 max-md:pb-1">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <h4 className="min-w-0 flex-1 truncate text-sm font-semibold">
                {set} <span className="font-normal text-muted-foreground tabular-nums">{docs.length}</span>
              </h4>
              <Button variant="outline" className="h-11 bg-card md:h-9" onClick={() => onAddToSet(set)}>
                <Plus aria-hidden />
                Add to set
              </Button>
              <Button variant="ghost" size="icon" className="size-11 md:size-9" aria-label={`Close set ${set}`} aria-expanded onClick={() => toggle(set)}>
                <ChevronUp aria-hidden />
              </Button>
            </div>
            <ul className={listClass}>{docs.map(card)}</ul>
          </li>
        );
      })}
    </ul>
  );
}
