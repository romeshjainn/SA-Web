"use client";

import { Check, Download, Eye, Pencil, Share2, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import type { VaultDocument } from "@/lib/types";
import { describeMissing, documentExpiryStatus, documentTags, documentTypeLabel, getDocumentType, missingParts } from "@/lib/document-types";
import { expiryToneClass, formatDate, plural } from "@/lib/format";
import { AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MaskedValue } from "@/components/common/masked-value";

type DocumentCardProps = {
  document: VaultDocument;
  liveShares: number;
  selection?: "selected" | "unselected";
  onSelect: () => void;
  onView: () => void;
  onDownload: () => void;
  onShare: () => void;
  onEdit: () => void;
};

const rowClass =
  "flex min-h-16 w-full items-center gap-3 rounded-none px-4 py-3 text-left outline-none transition-colors duration-150 hover:bg-muted/50 hover:no-underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset";

export function DocumentCard({ document, liveShares, selection, onSelect, onView, onDownload, onShare, onEdit }: DocumentCardProps) {
  const config = getDocumentType(document.type);
  const Icon = config.icon;
  const status = documentExpiryStatus(document);
  const selected = selection === "selected";
  const typeLabel = documentTypeLabel(document);
  const missing = describeMissing(missingParts(document));
  const tags = documentTags(document);

  const summary = (
    <>
      <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", config.accent)}>
        <Icon className="size-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="truncate text-sm font-medium text-foreground">{document.title}</span>
          {document.favorite && <Star className="size-3.5 shrink-0 fill-warning text-warning" role="img" aria-label="Favorite" />}
        </span>
        <span className="mt-0.5 block truncate text-xs font-normal text-muted-foreground">
          {typeLabel}
          {document.holder && ` · ${document.holder}`}
          {missing && !(status && status.tone !== "valid") && <span className="text-warning"> · {missing}</span>}
        </span>
      </span>
      {status && status.tone !== "valid" && <Badge className={cn("shrink-0", expiryToneClass[status.tone])}>{status.label}</Badge>}
    </>
  );

  const details = [
    { label: "Type", value: typeLabel },
    { label: "Issued by", value: document.issuer || "—" },
    { label: "Issued", value: formatDate(document.issuedOn), mono: true },
    { label: "Expires", value: document.expiresOn ? formatDate(document.expiresOn) : "No expiry", mono: Boolean(document.expiresOn) },
    { label: "Files", value: plural(document.files.length, "file") },
    { label: "Sharing", value: liveShares > 0 ? plural(liveShares, "active link") : "Not shared" },
  ];

  return (
    <AccordionItem value={document.id}>
      {selection ? (
        <button
          type="button"
          onClick={onSelect}
          aria-label={`Select ${document.title}`}
          aria-pressed={selected}
          className={cn(rowClass, selected && "bg-primary/5 hover:bg-primary/8")}
        >
          <span
            aria-hidden
            className={cn(
              "flex size-5 shrink-0 items-center justify-center rounded-md border transition-colors duration-150",
              selected ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card"
            )}
          >
            {selected && <Check className="size-3.5" />}
          </span>
          {summary}
        </button>
      ) : (
        <AccordionTrigger className={cn(rowClass, "border-0 focus-visible:border-0 focus-visible:ring-2 data-[state=open]:bg-muted/30")}>
          {summary}
        </AccordionTrigger>
      )}

      <AccordionContent className="space-y-4 px-4 pt-1 pb-4">
        {document.number && (
          <div className="rounded-lg bg-muted/50 py-1 pr-1 pl-3">
            <span className="block pt-1.5 text-xs text-muted-foreground">{config.numberLabel}</span>
            <MaskedValue value={document.number} label={config.numberLabel} className="-mt-1" />
          </div>
        )}

        {tags.length > 0 && (
          <ul className="flex flex-wrap gap-1.5" aria-label="Tags">
            {tags.map((tag) => (
              <li key={tag} className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                #{tag}
              </li>
            ))}
          </ul>
        )}

        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 md:grid-cols-3">
          {details.map((item) => (
            <div key={item.label} className="min-w-0">
              <dt className="text-xs text-muted-foreground">{item.label}</dt>
              <dd className={cn("truncate text-sm text-foreground", item.mono && "font-mono tabular-nums")}>{item.value}</dd>
            </div>
          ))}
        </dl>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:justify-end">
          <Button onClick={onView} className="h-11 md:h-9">
            <Eye aria-hidden />
            View
          </Button>
          <Button variant="outline" onClick={onDownload} disabled={document.files.length === 0} className="h-11 bg-card md:h-9">
            <Download aria-hidden />
            Download
          </Button>
          <Button variant="outline" onClick={onShare} className="h-11 bg-card md:h-9">
            <Share2 aria-hidden />
            Share
          </Button>
          <Button variant="outline" onClick={onEdit} className="h-11 bg-card md:h-9">
            <Pencil aria-hidden />
            Edit
          </Button>
        </div>
      </AccordionContent>
    </AccordionItem>
  );
}
