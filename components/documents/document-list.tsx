"use client";

import { useState } from "react";
import { ChevronUp, Layers, Plus } from "lucide-react";
import type { VaultDocument } from "@/lib/types";
import { groupDocumentSets } from "@/lib/document-types";
import { plural } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { DocumentCard } from "@/components/documents/document-card";
import { DocumentFace } from "@/components/documents/document-face";

type DocumentListProps = {
  documents: VaultDocument[];
  stacked: boolean;
  selectedIds?: string[];
  onOpen: (id: string) => void;
  onAddToSet: (set: string) => void;
};

const gridClass = "grid grid-cols-[repeat(auto-fill,minmax(min(100%,18rem),1fr))] gap-x-4 gap-y-6";

export function DocumentList({ documents, stacked, selectedIds, onOpen, onAddToSet }: DocumentListProps) {
  const [openSets, setOpenSets] = useState<string[]>([]);

  const card = (doc: VaultDocument) => (
    <DocumentCard
      key={doc.id}
      document={doc}
      selection={selectedIds && (selectedIds.includes(doc.id) ? "selected" : "unselected")}
      onOpen={() => onOpen(doc.id)}
    />
  );

  if (!stacked) return <ul className={gridClass}>{documents.map(card)}</ul>;

  const toggle = (set: string) => setOpenSets((sets) => (sets.includes(set) ? sets.filter((item) => item !== set) : [...sets, set]));

  return (
    <ul className={gridClass}>
      {groupDocumentSets(documents).map(({ set, docs }) => {
        if (!set) return card(docs[0]);
        const open = openSets.includes(set);

        if (!open)
          return (
            <li key={`set:${set}`} className="card-scroll min-w-0">
              <button
                type="button"
                aria-expanded={false}
                aria-label={`Open set ${set}, ${plural(docs.length, "document")}`}
                onClick={() => toggle(set)}
                className="press block w-full rounded-2xl pt-4 outline-none focus-visible:ring-4 focus-visible:ring-ring/50"
              >
                <span className="relative block">
                  <span aria-hidden className="absolute inset-x-6 -top-4 h-12 rounded-2xl border bg-muted" />
                  <span aria-hidden className="absolute inset-x-3 -top-2 h-12 rounded-2xl border bg-card" />
                  <DocumentFace document={docs[0]} revealed={false} />
                </span>
              </button>
              <div className="flex min-w-0 items-center justify-between gap-3 px-1 pt-2">
                <p className="truncate text-sm font-medium">{set}</p>
                <p className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
                  <Layers className="size-3.5" aria-hidden />
                  {plural(docs.length, "document")}
                </p>
              </div>
            </li>
          );

        return (
          <li key={`set:${set}`} className="col-span-full rounded-2xl border bg-subtle p-3 md:p-4">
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
            <ul className={gridClass}>{docs.map(card)}</ul>
          </li>
        );
      })}
    </ul>
  );
}
