"use client";

import { useCallback } from "react";
import { deleteAttachment, replaceAttachment, uploadAttachment } from "@/lib/files/attachments";
import { UploadError } from "@/lib/files/errors";
import type { ProgressHandler } from "@/lib/files/types";
import type { DocumentFile } from "@/lib/types";
import { documentFileFromAttachment, storedFileRef } from "@/components/files/attachment-ref";
import { useFilesContext } from "@/components/files/use-files-context";

export class VaultLockedError extends Error {
  constructor() {
    super("Vault is locked.");
    this.name = "VaultLockedError";
  }
}

type ReplaceOptions = { itemId?: string | null; signal?: AbortSignal; onProgress?: ProgressHandler };

export function useAttachmentActions() {
  const { userId, vaultKey, supabase, queue } = useFilesContext();

  const remove = useCallback(
    async (file: DocumentFile): Promise<void> => {
      if (!storedFileRef(file)) return;
      if (!userId) throw new VaultLockedError();
      await deleteAttachment({ attachmentId: file.id, userId, supabase, queue });
    },
    [userId, supabase, queue],
  );

  const replace = useCallback(
    async (previous: DocumentFile, next: File, options: ReplaceOptions = {}): Promise<DocumentFile> => {
      if (!userId || !vaultKey) throw new VaultLockedError();
      const params = { file: next, userId, vaultKey, supabase, queue, itemId: options.itemId ?? null, signal: options.signal, onProgress: options.onProgress };
      try {
        if (!storedFileRef(previous)) return documentFileFromAttachment(await uploadAttachment(params));
        const { attachment } = await replaceAttachment({ ...params, previousId: previous.id });
        return documentFileFromAttachment(attachment);
      } catch (error) {
        if (options.signal?.aborted) throw new UploadError("aborted");
        throw error;
      }
    },
    [userId, vaultKey, supabase, queue],
  );

  return { remove, replace };
}
