"use client";

import { useState } from "react";
import { Check, CircleDashed, Clock, Eye, EyeOff, Paperclip, Star, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import type { VaultDocument } from "@/lib/types";
import { describeMissing, documentExpiryStatus, documentTypeLabel, getDocumentType, missingParts } from "@/lib/document-types";
import { expiryToneClass } from "@/lib/format";
import { useVault } from "@/lib/vault-store";
import { Badge } from "@/components/ui/badge";
import { DocumentFace } from "@/components/documents/document-face";

type DocumentCardProps = {
  document: VaultDocument;
  selection?: "selected" | "unselected";
  onOpen: () => void;
};

export function DocumentCard({ document, selection, onOpen }: DocumentCardProps) {
  const { preferences } = useVault();
  const [shown, setShown] = useState(false);
  const status = documentExpiryStatus(document);
  const selected = selection === "selected";
  const typeLabel = documentTypeLabel(document);
  const missing = describeMissing(missingParts(document));
  const flagged = status && status.tone !== "valid" ? status : null;
  const StatusIcon = flagged?.tone === "expired" ? TriangleAlert : Clock;
  const numberLabel = getDocumentType(document.type).numberLabel;

  return (
    <li className="card-scroll min-w-0">
      <div className="relative">
        <button
          type="button"
          data-slot="document-row"
          onClick={onOpen}
          aria-label={selection ? `Select ${document.title}` : `Open ${document.title}`}
          aria-pressed={selection ? selected : undefined}
          className={cn(
            "press block w-full rounded-2xl outline-none focus-visible:ring-4 focus-visible:ring-ring/50",
            selected && "ring-2 ring-primary ring-offset-2 ring-offset-background"
          )}
        >
          <DocumentFace document={document} revealed={shown || !preferences.maskByDefault} />
        </button>
        {selection ? (
          <span
            aria-hidden
            className={cn(
              "pointer-events-none absolute top-3 right-3 flex size-7 items-center justify-center rounded-full border shadow-card transition-colors duration-150",
              selected ? "border-primary bg-primary text-primary-foreground" : "bg-card"
            )}
          >
            {selected && <Check className="size-4" />}
          </span>
        ) : (
          document.number &&
          preferences.maskByDefault && (
            <button
              type="button"
              aria-pressed={shown}
              aria-label={`${shown ? "Hide" : "Show"} ${numberLabel} of ${document.title}`}
              onClick={() => setShown((value) => !value)}
              className={cn(
                "absolute right-1.5 bottom-1.5 flex size-11 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring",
                document.type === "passport" ? "text-id-gold" : "text-id-ink"
              )}
            >
              {shown ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
            </button>
          )
        )}
      </div>

      <div className="flex min-w-0 items-start justify-between gap-3 px-1 pt-2">
        <div className="min-w-0">
          <p className="flex min-w-0 items-center gap-1.5">
            <span data-slot="document-title" className="truncate text-sm font-medium">
              {document.title}
            </span>
            {document.favorite && <Star className="size-3.5 shrink-0 fill-primary text-primary" role="img" aria-label="Favorite" />}
          </p>
          {document.title !== typeLabel && <p className="truncate text-xs text-muted-foreground">{typeLabel}</p>}
        </div>
        {flagged ? (
          <Badge className={cn("shrink-0", expiryToneClass[flagged.tone])}>
            <StatusIcon aria-hidden />
            {flagged.label}
          </Badge>
        ) : missing ? (
          <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
            <CircleDashed className="size-3.5" aria-hidden />
            {missing}
          </span>
        ) : (
          <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
            <Paperclip className="size-3.5" aria-hidden />
            {document.files.length}
            <span className="sr-only">{document.files.length === 1 ? "file" : "files"}</span>
          </span>
        )}
      </div>
    </li>
  );
}
