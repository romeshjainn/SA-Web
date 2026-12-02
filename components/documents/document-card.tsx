"use client";

import { Check, ChevronRight, CircleDashed, Clock, Star, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import type { VaultDocument } from "@/lib/types";
import { describeMissing, documentExpiryStatus, documentTypeLabel, getDocumentType, missingParts } from "@/lib/document-types";
import { expiryToneClass } from "@/lib/format";
import { Badge } from "@/components/ui/badge";

type DocumentCardProps = {
  document: VaultDocument;
  selection?: "selected" | "unselected";
  onOpen: () => void;
};

export function DocumentCard({ document, selection, onOpen }: DocumentCardProps) {
  const config = getDocumentType(document.type);
  const Icon = config.icon;
  const status = documentExpiryStatus(document);
  const selected = selection === "selected";
  const typeLabel = documentTypeLabel(document);
  const missing = describeMissing(missingParts(document));
  const flagged = status && status.tone !== "valid" ? status : null;
  const StatusIcon = flagged?.tone === "expired" ? TriangleAlert : Clock;

  return (
    <li>
      <button
        type="button"
        data-slot="document-row"
        onClick={onOpen}
        aria-label={selection ? `Select ${document.title}` : undefined}
        aria-pressed={selection ? selected : undefined}
        className={cn(
          "press flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
          selected && "bg-primary/5 hover:bg-primary/8"
        )}
      >
        {selection && (
          <span
            aria-hidden
            className={cn(
              "flex size-5 shrink-0 items-center justify-center rounded-md border transition-colors duration-150",
              selected ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card"
            )}
          >
            {selected && <Check className="size-3.5" />}
          </span>
        )}
        <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", config.accent)}>
          <Icon className="size-5" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex min-w-0 items-center gap-1.5">
            <span data-slot="document-title" className="truncate text-sm font-medium text-foreground">
              {document.title}
            </span>
            {document.favorite && <Star className="size-3.5 shrink-0 fill-primary text-primary" role="img" aria-label="Favorite" />}
          </span>
          <span className="mt-0.5 block truncate text-xs text-muted-foreground">
            {typeLabel}
            {document.holder && ` · ${document.holder}`}
          </span>
          {flagged ? (
            <Badge className={cn("mt-1.5 max-w-full", expiryToneClass[flagged.tone])}>
              <StatusIcon aria-hidden />
              {flagged.label}
            </Badge>
          ) : (
            missing && (
              <span className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                <CircleDashed className="size-3.5 shrink-0" aria-hidden />
                {missing}
              </span>
            )
          )}
        </span>
        {!selection && <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />}
      </button>
    </li>
  );
}
