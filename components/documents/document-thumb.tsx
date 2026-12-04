import { cn } from "@/lib/utils";
import type { VaultDocument } from "@/lib/types";
import { getDocumentType } from "@/lib/document-types";
import { faceStyles, Signature } from "@/components/documents/document-face";

type DocumentThumbProps = { document: VaultDocument; className?: string };

export function DocumentThumb({ document, className }: DocumentThumbProps) {
  const style = faceStyles[document.type] ?? faceStyles.custom;
  const Icon = getDocumentType(document.type).icon;
  return (
    <span
      aria-hidden
      className={cn(
        "relative flex aspect-[1.586/1] w-16 items-center justify-center overflow-hidden rounded-lg shadow-card ring-1 ring-id-ink/10 ring-inset",
        style.surface,
        className
      )}
    >
      {document.type === "driving-license" ? (
        <span className="absolute top-1.5 right-1.5 h-2.5 w-3.5 rounded-xs bg-face-chip ring-1 ring-id-ink/15 ring-inset" />
      ) : (
        <Signature type={document.type} compact />
      )}
      <Icon className="size-4.5 opacity-70" />
    </span>
  );
}
