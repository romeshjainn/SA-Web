import { UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DocumentTypeId, VaultDocument } from "@/lib/types";
import { documentTypeLabel, getDocumentType } from "@/lib/document-types";
import { formatDate, maskNumber } from "@/lib/format";

type DocumentFaceProps = { document: VaultDocument; revealed: boolean; compact?: boolean };

type Layout = "identity" | "paper";

type FaceStyle = { layout: Layout; surface: string; heading?: string; subheading?: string };

export const faceStyles: Record<DocumentTypeId, FaceStyle> = {
  aadhaar: { layout: "identity", surface: "bg-id-paper text-id-ink", heading: "आधार", subheading: "Aadhaar" },
  pan: { layout: "identity", surface: "bg-id-pan text-id-ink", heading: "Permanent Account Number", subheading: "PAN card" },
  passport: { layout: "identity", surface: "bg-id-passport text-id-gold", heading: "Passport", subheading: "पासपोर्ट" },
  "driving-license": { layout: "identity", surface: "bg-id-license text-id-ink", heading: "Driving Licence" },
  "voter-id": { layout: "identity", surface: "bg-id-voter text-id-ink", heading: "Voter ID", subheading: "मतदाता पहचान पत्र" },
  marksheet: { layout: "paper", surface: "bg-id-marksheet text-id-ink" },
  certificate: { layout: "paper", surface: "bg-id-certificate text-id-ink" },
  medical: { layout: "paper", surface: "bg-id-paper text-id-ink" },
  insurance: { layout: "paper", surface: "bg-id-paper text-id-ink" },
  custom: { layout: "paper", surface: "bg-id-paper text-id-ink" },
};

const identityKeys: Partial<Record<DocumentTypeId, string[]>> = {
  aadhaar: ["dob", "gender"],
  pan: ["fatherName", "dob"],
  passport: ["nationality", "dob"],
  "driving-license": ["classes", "dob", "bloodGroup"],
  "voter-id": ["constituency", "dob"],
};

function faceFacts(doc: VaultDocument, keys?: string[]) {
  const { fields } = getDocumentType(doc.type);
  return fields
    .filter((field) => !keys || keys.includes(field.key))
    .flatMap((field) => {
      const value = doc.values?.[field.key];
      if (!value) return [];
      return [{ key: field.key, label: field.label, value: field.type === "date" ? formatDate(value) : value }];
    });
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <p className="truncate text-xs">
      <span className="opacity-75">{label} </span>
      <span className="font-medium">{value}</span>
    </p>
  );
}

export function Signature({ type, compact }: { type: DocumentTypeId; compact?: boolean }) {
  switch (type) {
    case "aadhaar":
      return (
        <span aria-hidden className="absolute inset-x-0 top-0 flex h-1.5 flex-col">
          <span className="flex-1 bg-id-saffron" />
          <span className="flex-1 bg-id-green" />
        </span>
      );
    case "driving-license":
      return (
        <span
          aria-hidden
          className={cn(
            "absolute rounded-md bg-face-chip ring-1 ring-id-ink/15 ring-inset",
            compact ? "top-3 right-3 h-4 w-5 rounded-sm" : "top-4 right-4 h-6 w-8"
          )}
        />
      );
    case "passport":
      return <span aria-hidden className={cn("absolute border border-id-gold/35", compact ? "inset-1.5 rounded-lg" : "inset-2 rounded-xl")} />;
    case "voter-id":
      return <span aria-hidden className="absolute inset-y-0 left-0 w-1.5 bg-doc-voter" />;
    case "certificate":
      return (
        <span aria-hidden className={cn("absolute border-double border-id-ink/25", compact ? "inset-1.5 rounded-md border-[3px]" : "inset-2 rounded-lg border-2")} />
      );
    default:
      return null;
  }
}

function IdentityFace({ document, number, style }: { document: VaultDocument; number: string; style: FaceStyle }) {
  const config = getDocumentType(document.type);
  return (
    <>
      <div className="flex items-baseline gap-2">
        <p className="truncate text-base font-semibold tracking-tight">{style.heading}</p>
        {style.subheading && <p className="truncate text-xs opacity-80">{style.subheading}</p>}
      </div>
      <div className="flex min-h-0 items-center gap-3">
        <span aria-hidden className="flex aspect-[4/5] h-16 shrink-0 items-center justify-center rounded-md bg-current/10 @[19rem]:h-19">
          <UserRound className="size-8 opacity-60" />
        </span>
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="truncate text-sm font-semibold">{document.holder || document.title}</p>
          {faceFacts(document, identityKeys[document.type]).map((fact) => (
            <Fact key={fact.key} label={fact.label} value={fact.value} />
          ))}
          {document.expiresOn && <Fact label="Valid till" value={formatDate(document.expiresOn)} />}
        </div>
      </div>
      <div className={cn("pr-11", document.type === "aadhaar" && "-mx-4 border-t-2 border-id-red px-13 pt-2 text-center")}>
        {document.type !== "aadhaar" && <p className="truncate text-[0.625rem] opacity-75">{config.numberLabel}</p>}
        <p className={cn("truncate font-mono font-semibold tracking-wider tabular-nums", document.type === "aadhaar" ? "text-lg" : "text-base")}>
          {number || "Number not added"}
        </p>
      </div>
    </>
  );
}

function PaperFace({ document, number }: { document: VaultDocument; number: string }) {
  const config = getDocumentType(document.type);
  const Icon = config.icon;
  const score = document.type === "marksheet" ? document.values?.score : undefined;
  const facts = faceFacts(document).filter((fact) => fact.value !== score);

  return (
    <>
      <div className="flex items-start gap-2.5">
        <Icon className="mt-0.5 size-5 shrink-0 opacity-70" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold tracking-tight">{document.issuer || documentTypeLabel(document)}</p>
          <p className="truncate text-xs opacity-80">{document.issuer ? documentTypeLabel(document) : document.holder}</p>
        </div>
        {score && <p className="max-w-24 shrink-0 truncate font-mono text-lg font-semibold tabular-nums">{score}</p>}
      </div>
      <div className="min-w-0 space-y-0.5 border-y border-current/15 py-2">
        {document.issuer && document.holder && <p className="truncate text-sm font-semibold">{document.holder}</p>}
        {facts.slice(0, document.type === "certificate" ? 3 : 2).map((fact) => (
          <Fact key={fact.key} label={fact.label} value={fact.value} />
        ))}
        {document.expiresOn ? (
          <Fact label="Valid till" value={formatDate(document.expiresOn)} />
        ) : (
          document.issuedOn && <Fact label="Issued" value={formatDate(document.issuedOn)} />
        )}
        {facts.length === 0 && !document.expiresOn && !document.issuedOn && !(document.issuer && document.holder) && (
          <p className="truncate text-sm font-semibold">{document.title}</p>
        )}
      </div>
      <div className="min-h-8 pr-11">
        {number && (
          <>
            <p className="truncate text-[0.625rem] opacity-75">{config.numberLabel}</p>
            <p className="truncate font-mono text-sm font-semibold tracking-wide tabular-nums">{number}</p>
          </>
        )}
      </div>
    </>
  );
}

function CompactFace({ document, number }: { document: VaultDocument; number: string }) {
  const Icon = getDocumentType(document.type).icon;
  const typeLabel = documentTypeLabel(document);
  return (
    <>
      <p className="flex min-w-0 items-center gap-1.5 pr-6">
        <Icon className="size-3.5 shrink-0 opacity-70" aria-hidden />
        <span className="truncate text-xs font-semibold tracking-tight">{typeLabel}</span>
      </p>
      <div className="min-w-0 pr-7">
        <p className="truncate text-xs opacity-80">{document.holder || document.issuer || document.title}</p>
        <p className="truncate font-mono text-xs font-semibold tracking-wide tabular-nums">{number || "No number"}</p>
      </div>
    </>
  );
}

export function DocumentFace({ document, revealed, compact }: DocumentFaceProps) {
  const style = faceStyles[document.type] ?? faceStyles.custom;
  const number = document.number
    ? revealed
      ? document.number
      : compact
        ? `•••• ${document.number.replace(/[^a-z0-9]/gi, "").slice(-4)}`
        : maskNumber(document.number)
    : "";

  return (
    <div
      data-slot="document-face"
      className={cn(
        "@container relative flex aspect-[1.586/1] w-full flex-col justify-between overflow-hidden text-left shadow-card ring-1 ring-id-ink/10 ring-inset select-none",
        compact ? "rounded-xl p-3" : "min-h-48 rounded-2xl p-4",
        style.surface
      )}
    >
      <Signature type={document.type} compact={compact} />
      {compact ? (
        <CompactFace document={document} number={number} />
      ) : style.layout === "identity" ? (
        <IdentityFace document={document} number={number} style={style} />
      ) : (
        <PaperFace document={document} number={number} />
      )}
    </div>
  );
}
