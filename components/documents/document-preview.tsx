"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Expand, FileText, FileUp, ImageIcon, Loader2, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { DocumentFile, VaultDocument } from "@/lib/types";
import { formatFileSize, nowIso } from "@/lib/format";
import { useVault } from "@/lib/vault-store";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteDialog } from "@/components/common/confirm-delete-dialog";
import { ATTACHMENT_ACCEPT } from "@/components/files/attachment-ref";
import { downloadActionFor } from "@/components/files/download-action";
import { fileErrorMessage } from "@/components/files/file-errors";
import { FilePreviewFrame } from "@/components/files/file-preview-frame";
import { TransferBar } from "@/components/files/transfer-bar";
import { transferLabel } from "@/components/files/transfer-label";
import { useAttachmentActions } from "@/components/files/use-attachment-actions";
import { useFilePreview } from "@/components/files/use-file-preview";
import { useReplaceFile } from "@/components/files/use-replace-file";

type DocumentPreviewProps = {
  files: DocumentFile[];
  tint: string;
  empty: React.ReactNode;
};

function fileMeta(file: DocumentFile) {
  const kind = file.kind === "pdf" ? `PDF${file.pages ? ` · ${file.pages} ${file.pages === 1 ? "page" : "pages"}` : ""}` : "Image";
  return `${kind} · ${formatFileSize(file.sizeKb)}`;
}

function PageMock({ file, tint, size }: { file: DocumentFile; tint: string; size: "lg" | "sm" }) {
  const large = size === "lg";

  if (file.kind === "image") {
    return (
      <div
        className={cn(
          "flex aspect-[1.586] flex-col rounded-md border bg-card shadow-card",
          large ? "w-52 gap-2.5 p-3.5 sm:w-60" : "w-12 gap-1 p-1"
        )}
      >
        <span className={cn("block rounded-full bg-current/25", tint, large ? "h-1.5 w-1/2" : "h-0.5 w-1/2")} />
        <div className={cn("flex flex-1", large ? "gap-3" : "gap-1")}>
          <span className={cn("aspect-[3/4] h-full rounded-sm bg-muted", !large && "rounded-[2px]")} />
          <div className={cn("flex flex-1 flex-col justify-center", large ? "gap-1.5" : "gap-0.5")}>
            <span className={cn("block w-full rounded-full bg-muted", large ? "h-1.5" : "h-0.5")} />
            <span className={cn("block w-3/4 rounded-full bg-muted", large ? "h-1.5" : "h-0.5")} />
            <span className={cn("block w-5/6 rounded-full bg-muted", large ? "h-1.5" : "h-0.5")} />
          </div>
        </div>
        <span className={cn("block w-2/3 rounded-full bg-muted", large ? "h-1.5" : "h-0.5")} />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex aspect-[3/4] flex-col rounded-md border bg-card shadow-card",
        large ? "w-36 gap-2 p-4 sm:w-40" : "h-11 gap-0.5 p-1.5"
      )}
    >
      <FileText className={cn(tint, large ? "mb-1 size-5" : "size-2.5")} aria-hidden />
      {["w-full", "w-4/5", "w-11/12", "w-2/3", "w-5/6", "w-3/4", "w-full"].slice(0, large ? 7 : 3).map((width, index) => (
        <span key={index} className={cn("block rounded-full bg-muted", width, large ? "h-1.5" : "h-0.5")} />
      ))}
    </div>
  );
}

export function DocumentPreview({ files, tint, empty }: DocumentPreviewProps) {
  const { documents, actions } = useVault();
  const { remove } = useAttachmentActions();
  const [activeId, setActiveId] = useState(files[0]?.id);
  const [pendingDelete, setPendingDelete] = useState<DocumentFile>();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string>();
  const frameRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const documentsRef = useRef(documents);
  const active = files.find((file) => file.id === activeId) ?? files[0];
  const owner = active ? documents.find((doc) => doc.files.some((file) => file.id === active.id)) : undefined;
  const preview = useFilePreview(active);

  useEffect(() => {
    documentsRef.current = documents;
  }, [documents]);

  function ownerOf(fileId: string | undefined) {
    if (!fileId) return undefined;
    return documentsRef.current.find((doc) => doc.files.some((file) => file.id === fileId));
  }

  function saveFiles(doc: VaultDocument, nextFiles: DocumentFile[]) {
    const updated = { ...doc, files: nextFiles, updatedAt: nowIso() };
    documentsRef.current = documentsRef.current.map((item) => (item.id === doc.id ? updated : item));
    actions.save("documents", updated);
  }

  const replacer = useReplaceFile({
    itemId: owner?.id ?? null,
    onReplaced: (previous, next) => {
      const doc = ownerOf(previous.id);
      if (!doc) return;
      saveFiles(doc, doc.files.map((file) => (file.id === previous.id ? next : file)));
      setActiveId(next.id);
    },
  });

  if (!active) return empty;

  const ActiveIcon = active.kind === "pdf" ? FileText : ImageIcon;
  const download = downloadActionFor(active, preview);
  const replacing = replacer.state?.fileId === active.id;
  const deleting = deletingId === active.id;
  const canFullscreen =
    preview.state.status === "ready" && preview.state.previewable && typeof document !== "undefined" && document.fullscreenEnabled;

  async function confirmDelete() {
    const file = pendingDelete;
    setConfirmOpen(false);
    if (!file) return;
    setDeletingId(file.id);
    try {
      await remove(file);
      const doc = ownerOf(file.id);
      if (doc) saveFiles(doc, doc.files.filter((item) => item.id !== file.id));
      toast.success(`${file.name} deleted`);
    } catch (error) {
      toast.error(fileErrorMessage(error));
    } finally {
      setDeletingId(undefined);
    }
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => undefined);
      return;
    }
    frameRef.current?.requestFullscreen().catch(() => toast.error("Full screen isn't available here"));
  }

  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <div ref={frameRef} className="relative flex h-52 items-center justify-center bg-subtle sm:h-60 [&:fullscreen]:h-dvh">
        <FilePreviewFrame key={active.id} file={active} preview={preview} />
        {canFullscreen && (
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="absolute top-2.5 right-2.5 size-10 bg-card md:size-8"
            aria-label={`Open ${active.name} full screen`}
            onClick={toggleFullscreen}
          >
            <Expand aria-hidden />
          </Button>
        )}
      </div>

      <div className="flex items-center gap-1 border-t py-2 pr-1.5 pl-3.5">
        <ActiveIcon className="mr-2 size-4 shrink-0 text-muted-foreground" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{active.name}</p>
          <p className="truncate font-mono text-xs text-muted-foreground tabular-nums" aria-live="polite">
            {replacing ? `Replacing · ${transferLabel(replacer.state?.progress ?? null)}` : fileMeta(active)}
          </p>
        </div>
        {preview.stored && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-10 shrink-0 text-muted-foreground md:size-8"
            aria-label={download.label}
            disabled={download.disabled}
            onClick={download.run}
          >
            {download.busy ? <Loader2 className="motion-safe:animate-spin" aria-hidden /> : <Download aria-hidden />}
          </Button>
        )}
        {owner && (
          <>
            <input
              ref={inputRef}
              type="file"
              accept={ATTACHMENT_ACCEPT}
              className="sr-only"
              tabIndex={-1}
              aria-hidden
              onChange={(event) => {
                const next = event.target.files?.[0];
                event.target.value = "";
                if (next) void replacer.start(active, next);
              }}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-10 shrink-0 text-muted-foreground md:size-8"
              aria-label={replacing ? `Cancel replacing ${active.name}` : `Replace ${active.name}`}
              disabled={deleting || (replacer.state !== null && !replacing) || (replacing && !replacer.canCancel)}
              onClick={() => (replacing ? replacer.cancel() : inputRef.current?.click())}
            >
              {replacing ? <X aria-hidden /> : <FileUp aria-hidden />}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-10 shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive md:size-8"
              aria-label={`Delete ${active.name}`}
              disabled={deleting || replacing}
              onClick={() => {
                setPendingDelete(active);
                setConfirmOpen(true);
              }}
            >
              {deleting ? <Loader2 className="motion-safe:animate-spin" aria-hidden /> : <Trash2 aria-hidden />}
            </Button>
          </>
        )}
      </div>
      {replacing && (
        <TransferBar progress={replacer.state?.progress ?? null} label={`Replacing ${active.name}`} className="h-0.5 rounded-none" />
      )}

      {files.length > 1 && (
        <ul className="flex gap-2 overflow-x-auto border-t px-3 py-2.5" aria-label="Attachments">
          {files.map((file) => (
            <li key={file.id} className="shrink-0">
              <button
                type="button"
                onClick={() => setActiveId(file.id)}
                aria-pressed={file.id === active.id}
                aria-label={`Preview ${file.name}`}
                className={cn(
                  "flex size-14 items-center justify-center rounded-lg border bg-subtle outline-none transition-colors duration-150 hover:border-foreground/20 focus-visible:ring-2 focus-visible:ring-ring",
                  file.id === active.id && "border-primary ring-1 ring-primary"
                )}
              >
                <PageMock file={file} tint={tint} size="sm" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDeleteDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Delete ${pendingDelete?.name ?? "file"} for good?`}
        description={`This file will be removed from ${owner?.title ?? "this document"}. You can't undo this.`}
        confirmLabel="Delete file"
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}
