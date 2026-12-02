"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { randomId } from "@/lib/crypto/random";
import { deleteAttachment, uploadAttachment } from "@/lib/files/attachments";
import type { TransferProgress } from "@/lib/files/types";
import type { DocumentFile } from "@/lib/types";
import { documentFileFromAttachment } from "@/components/files/attachment-ref";
import { fileErrorMessage, isRetryableFileError, VAULT_LOCKED_MESSAGE } from "@/components/files/file-errors";
import { useFilesContext, type FilesContext } from "@/components/files/use-files-context";

export type UploadEntry = {
  id: string;
  name: string;
  status: "queued" | "uploading" | "failed";
  progress: TransferProgress | null;
  message?: string;
  retryable?: boolean;
};

type UploadQueueOptions = {
  itemId?: string | null;
  onUploaded: (file: DocumentFile, uploadId: string) => void;
  concurrency?: number;
};

export function useUploadQueue({ itemId = null, onUploaded, concurrency = 2 }: UploadQueueOptions) {
  const context = useFilesContext();
  const [entries, setEntries] = useState<UploadEntry[]>([]);
  const contextRef = useRef<FilesContext>(context);
  const onUploadedRef = useRef(onUploaded);
  const itemIdRef = useRef(itemId);
  const filesRef = useRef(new Map<string, File>());
  const controllersRef = useRef(new Map<string, AbortController>());
  const queueRef = useRef<string[]>([]);
  const mountedRef = useRef(true);

  useEffect(() => {
    contextRef.current = context;
    onUploadedRef.current = onUploaded;
    itemIdRef.current = itemId;
  });

  const patch = useCallback((id: string, next: Partial<UploadEntry>) => {
    if (!mountedRef.current) return;
    setEntries((current) => current.map((entry) => (entry.id === id ? { ...entry, ...next } : entry)));
  }, []);

  const drop = useCallback((id: string) => {
    filesRef.current.delete(id);
    if (!mountedRef.current) return;
    setEntries((current) => current.filter((entry) => entry.id !== id));
  }, []);

  const pump = useCallback(() => {
    const run = () => {
      while (mountedRef.current && controllersRef.current.size < concurrency && queueRef.current.length > 0) {
        const id = queueRef.current.shift()!;
        const file = filesRef.current.get(id);
        if (!file) continue;
        const { userId, vaultKey, supabase, queue } = contextRef.current;
        if (!userId || !vaultKey) {
          patch(id, { status: "failed", progress: null, message: VAULT_LOCKED_MESSAGE, retryable: true });
          continue;
        }
        const controller = new AbortController();
        controllersRef.current.set(id, controller);
        patch(id, { status: "uploading", progress: null, message: undefined, retryable: undefined });
        uploadAttachment({
          file,
          userId,
          vaultKey,
          supabase,
          queue,
          itemId: itemIdRef.current,
          signal: controller.signal,
          onProgress: (progress) => {
            if (!controller.signal.aborted) patch(id, { progress });
          },
        })
          .then((attachment) => {
            if (controller.signal.aborted || !mountedRef.current) {
              void deleteAttachment({ attachmentId: attachment.id, userId, supabase, queue }).catch(() => undefined);
              return;
            }
            drop(id);
            onUploadedRef.current(documentFileFromAttachment(attachment), id);
          })
          .catch((error: unknown) => {
            if (controller.signal.aborted) return;
            patch(id, {
              status: "failed",
              progress: null,
              message: fileErrorMessage(error),
              retryable: isRetryableFileError(error),
            });
          })
          .finally(() => {
            if (controllersRef.current.get(id) === controller) controllersRef.current.delete(id);
            run();
          });
      }
    };
    run();
  }, [concurrency, drop, patch]);

  useEffect(() => {
    mountedRef.current = true;
    const controllers = controllersRef.current;
    return () => {
      mountedRef.current = false;
      queueRef.current = [];
      for (const controller of controllers.values()) controller.abort();
      controllers.clear();
    };
  }, []);

  const add = useCallback(
    (list: FileList | File[] | null) => {
      const files = Array.from(list ?? []);
      if (files.length === 0) return [];
      const added = files.map<UploadEntry>((file) => {
        const id = randomId();
        filesRef.current.set(id, file);
        queueRef.current.push(id);
        return { id, name: file.name || "Untitled file", status: "queued", progress: null };
      });
      setEntries((current) => [...current, ...added]);
      pump();
      return added.map((entry) => entry.id);
    },
    [pump],
  );

  const cancel = useCallback(
    (id: string) => {
      const controller = controllersRef.current.get(id);
      if (controller) {
        controllersRef.current.delete(id);
        controller.abort();
      }
      queueRef.current = queueRef.current.filter((queued) => queued !== id);
      drop(id);
      pump();
    },
    [drop, pump],
  );

  const retry = useCallback(
    (id: string) => {
      if (!filesRef.current.has(id) || controllersRef.current.has(id)) return;
      if (!queueRef.current.includes(id)) queueRef.current.push(id);
      patch(id, { status: "queued", progress: null, message: undefined, retryable: undefined });
      pump();
    },
    [patch, pump],
  );

  const dismiss = useCallback((id: string) => cancel(id), [cancel]);

  const busy = entries.some((entry) => entry.status !== "failed");

  return { entries, busy, add, cancel, retry, dismiss };
}
