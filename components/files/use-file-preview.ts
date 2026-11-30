"use client";

import { useAttachmentPreview } from "@/lib/files/use-attachment";
import type { DocumentFile } from "@/lib/types";
import { storedFileRef } from "@/components/files/attachment-ref";
import { useFilesContext } from "@/components/files/use-files-context";

export function useFilePreview(file: DocumentFile | undefined) {
  const context = useFilesContext();
  const attachment = file ? storedFileRef(file) : null;
  const { state, retry } = useAttachmentPreview({ ...context, attachment });
  return { state, retry, stored: attachment !== null, locked: context.vaultKey === null };
}

export type FilePreview = ReturnType<typeof useFilePreview>;
