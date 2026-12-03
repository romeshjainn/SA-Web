"use client";

import { useState } from "react";
import { ChevronDown, Download, Expand, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DocumentFile } from "@/lib/types";
import { formatFileSize } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { FilePreviewFrame } from "@/components/files/file-preview-frame";
import { FileThumbnail } from "@/components/files/file-thumbnail";
import { FileViewer } from "@/components/files/file-viewer";
import { useDownloadFiles } from "@/components/files/use-download-files";
import { useFilePreview } from "@/components/files/use-file-preview";

export function ReminderFile({ file }: { file: DocumentFile }) {
  const [open, setOpen] = useState(file.kind === "image");
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const preview = useFilePreview(open ? file : undefined);
  const download = useDownloadFiles();

  async function save() {
    setDownloading(true);
    try {
      await download([file]);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <li className="overflow-hidden rounded-xl border bg-subtle">
      <div className="flex items-center bg-card pr-1">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
          className="flex min-h-12 min-w-0 flex-1 items-center gap-3 py-2 pl-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
        >
          <FileThumbnail file={file} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm">{file.name}</span>
            <span className="block font-mono text-xs text-muted-foreground tabular-nums">
              {file.kind === "pdf" ? "PDF" : "Image"} · {formatFileSize(file.sizeKb)}
            </span>
          </span>
          <ChevronDown
            className={cn("size-4 shrink-0 text-muted-foreground transition-transform duration-150 motion-reduce:transition-none", open && "rotate-180")}
            aria-hidden
          />
        </button>
        <Button
          variant="ghost"
          size="icon"
          className="size-11 text-muted-foreground md:size-9"
          aria-label={`Open ${file.name} full screen`}
          onClick={() => setViewingId(file.id)}
        >
          <Expand aria-hidden />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="size-11 text-muted-foreground md:size-9"
          aria-label={`Download ${file.name}`}
          disabled={downloading}
          onClick={() => void save()}
        >
          {downloading ? <Loader2 className="motion-safe:animate-spin" aria-hidden /> : <Download aria-hidden />}
        </Button>
      </div>
      {open && (
        <div className={cn("relative flex items-center justify-center border-t", file.kind === "pdf" ? "h-96" : "h-56")}>
          <FilePreviewFrame file={file} preview={preview} />
        </div>
      )}
      <FileViewer files={[file]} activeId={viewingId} onActiveChange={setViewingId} />
    </li>
  );
}
