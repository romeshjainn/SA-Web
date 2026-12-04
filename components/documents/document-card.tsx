"use client";

import { useState } from "react";
import { Check, CircleDashed, Clock, Eye, EyeOff, Paperclip, Star, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import type { VaultDocument } from "@/lib/types";
import { describeMissing, documentExpiryStatus, getDocumentType, missingParts } from "@/lib/document-types";
import { expiryToneClass, plural } from "@/lib/format";
import { useVault } from "@/lib/vault-store";
import { DocumentFace } from "@/components/documents/document-face";
import { DocumentThumb } from "@/components/documents/document-thumb";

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
  const missing = describeMissing(missingParts(document));
  const flagged = status && status.tone !== "valid" ? status : null;
  const StatusIcon = flagged?.tone === "expired" ? TriangleAlert : Clock;
  const numberLabel = getDocumentType(document.type).numberLabel;
  const revealed = shown || !preferences.maskByDefault;
  const maskable = Boolean(document.number) && preferences.maskByDefault;
  const mobileNumber = document.number
    ? revealed
      ? document.number
      : `•••• ${document.number.replace(/[^a-z0-9]/gi, "").slice(-4)}`
    : "";

  return (
    <li
      className={cn(
        "relative flex min-w-0 items-center gap-3 py-2.5 transition-colors duration-150 md:block md:py-0 md:card-scroll",
        selection && "pr-12 md:pr-0",
        !selection && maskable && "pr-11 md:pr-0"
      )}
    >
      <div className="shrink-0 md:relative">
        <button
          type="button"
          data-slot="document-row"
          onClick={onOpen}
          aria-label={selection ? `Select ${document.title}` : `Open ${document.title}`}
          aria-pressed={selection ? selected : undefined}
          className={cn(
            "block rounded-lg transition-opacity duration-150 active:opacity-70 md:press md:active:opacity-100 outline-none after:absolute after:inset-0 focus-visible:ring-4 focus-visible:ring-ring/50 md:w-full md:rounded-xl md:after:hidden",
            selected && "ring-2 ring-primary ring-offset-2 ring-offset-background"
          )}
        >
          <DocumentThumb document={document} className="md:hidden" />
          <span className="block max-md:hidden">
            <DocumentFace document={document} revealed={revealed} compact />
          </span>
        </button>
        {selection ? (
          <span
            aria-hidden
            className={cn(
              "pointer-events-none absolute top-1/2 right-2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full border shadow-card transition-colors duration-150 md:top-2 md:translate-y-0",
              selected ? "border-primary bg-primary text-primary-foreground" : "bg-card"
            )}
          >
            {selected && <Check className="size-3.5" />}
          </span>
        ) : (
          maskable && (
            <button
              type="button"
              aria-pressed={shown}
              aria-label={`${shown ? "Hide" : "Show"} ${numberLabel} of ${document.title}`}
              onClick={() => setShown((value) => !value)}
              className={cn(
                "absolute top-1/2 right-0 z-10 flex size-11 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring md:top-auto md:bottom-0 md:translate-y-0",
                document.type === "passport" ? "md:text-id-gold" : "md:text-id-ink"
              )}
            >
              {shown ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
            </button>
          )
        )}
      </div>

      <div className="min-w-0 flex-1 md:px-0.5 md:pt-2">
        <p className="flex min-w-0 items-center gap-1.5">
          <span data-slot="document-title" className="truncate text-sm font-medium">
            {document.title}
          </span>
          {document.favorite && <Star className="size-3.5 shrink-0 fill-primary text-primary" role="img" aria-label="Favorite" />}
        </p>
        {mobileNumber && (
          <p className="truncate font-mono text-xs text-muted-foreground tabular-nums md:hidden">
            {mobileNumber}
          </p>
        )}
        {flagged ? (
          <p className={cn("mt-1 inline-flex max-w-full items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium", expiryToneClass[flagged.tone])}>
            <StatusIcon className="size-3 shrink-0" aria-hidden />
            <span className="truncate">{flagged.label}</span>
          </p>
        ) : missing ? (
          <p className="mt-0.5 flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
            <CircleDashed className="size-3 shrink-0" aria-hidden />
            <span className="truncate">{missing}</span>
          </p>
        ) : (
          <p className="mt-0.5 flex min-w-0 items-center gap-1 text-xs text-muted-foreground tabular-nums">
            <Paperclip className="size-3 shrink-0" aria-hidden />
            {plural(document.files.length, "file")}
          </p>
        )}
      </div>
    </li>
  );
}
