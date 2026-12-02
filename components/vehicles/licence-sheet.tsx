"use client";

import { useState } from "react";
import { IdCard } from "lucide-react";
import { cn } from "@/lib/utils";
import type { VaultDocument } from "@/lib/types";
import { getExpiryStatus, lastFour } from "@/lib/format";
import { renewalToneStyles } from "@/lib/vehicles";
import { Button } from "@/components/ui/button";
import { DocumentDetailSheet } from "@/components/documents/document-detail-sheet";
import { useDownloadFiles } from "@/components/files/use-download-files";

type LicenceSheetProps = { licence: VaultDocument };

export function LicenceSheet({ licence }: LicenceSheetProps) {
  const [open, setOpen] = useState(false);
  const downloadFiles = useDownloadFiles();
  const status = getExpiryStatus(licence.expiresOn);
  const tone = renewalToneStyles[status?.tone ?? "missing"];
  const ending = lastFour(licence.number);

  return (
    <>
      <Button
        variant="outline"
        aria-label={`Driving licence ending ${ending}${status ? `, ${status.label}` : ""}`}
        onClick={() => setOpen(true)}
        className="h-11 gap-2 px-3 md:h-9"
      >
        <IdCard aria-hidden />
        Licence
        <span className="font-mono text-xs text-muted-foreground tabular-nums">••{ending}</span>
        <span className={cn("size-1.5 rounded-full", tone.dot)} aria-hidden />
      </Button>
      <DocumentDetailSheet
        document={licence}
        open={open}
        onOpenChange={setOpen}
        onDownload={() => void downloadFiles(licence.files)}
      />
    </>
  );
}
