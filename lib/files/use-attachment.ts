"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { attachmentBlob, downloadAttachment, uploadAttachment, type FilesSupabaseClient } from "./attachments";
import { AttachmentError, PreviewError, UploadError } from "./errors";
import { isBrowserPreviewable, type AttachmentKind, type AttachmentMime } from "./sniff";
import type { AttachmentBlobCache, AttachmentRef, TransferProgress } from "./types";
import type { AttachmentTransport } from "./transport";

type FilesContext = {
  userId: string | null;
  vaultKey: CryptoKey | null;
  supabase: FilesSupabaseClient;
  cache?: AttachmentBlobCache | null;
  transport?: AttachmentTransport;
};

export type AttachmentPreviewState =
  | { status: "idle" }
  | { status: "loading"; progress: TransferProgress | null }
  | { status: "ready"; url: string; blob: Blob; mime: AttachmentMime; kind: AttachmentKind; previewable: boolean; size: number }
  | { status: "error"; error: AttachmentError };

export type UseAttachmentPreviewOptions = FilesContext & {
  attachment: Pick<AttachmentRef, "id" | "sha256" | "sizeBytes" | "wrappedKey"> | null;
};

type KeyedPreview = { key: string; state: AttachmentPreviewState };

export function useAttachmentPreview(options: UseAttachmentPreviewOptions) {
  const { attachment, userId, vaultKey, supabase, cache, transport } = options;
  const [attempt, setAttempt] = useState(0);
  const [current, setCurrent] = useState<KeyedPreview | null>(null);

  const id = attachment?.id ?? null;
  const sha256 = attachment?.sha256 ?? null;
  const sizeBytes = attachment?.sizeBytes ?? 0;
  const wrappedIv = attachment?.wrappedKey.iv ?? null;
  const wrappedCt = attachment?.wrappedKey.ct ?? null;
  const key = id && userId && vaultKey ? `${id}:${sha256}:${attempt}` : null;

  useEffect(() => {
    if (!id || !sha256 || !wrappedIv || !wrappedCt || !userId || !vaultKey || !key) return;
    const controller = new AbortController();
    let url: string | null = null;
    downloadAttachment({
      attachment: { id, sha256, sizeBytes, wrappedKey: { v: 1, iv: wrappedIv, ct: wrappedCt } },
      userId,
      vaultKey,
      supabase,
      cache,
      transport,
      signal: controller.signal,
      onProgress: (progress) => {
        if (!controller.signal.aborted) setCurrent({ key, state: { status: "loading", progress } });
      },
    })
      .then((decrypted) => {
        const blob = attachmentBlob(decrypted);
        decrypted.bytes.fill(0);
        if (controller.signal.aborted) return;
        url = URL.createObjectURL(blob);
        setCurrent({
          key,
          state: {
            status: "ready",
            url,
            blob,
            mime: decrypted.mime,
            kind: decrypted.kind,
            previewable: isBrowserPreviewable(decrypted.mime),
            size: blob.size,
          },
        });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setCurrent({
          key,
          state: { status: "error", error: error instanceof AttachmentError ? error : new PreviewError("failed") },
        });
      });
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [id, sha256, sizeBytes, wrappedIv, wrappedCt, userId, vaultKey, supabase, cache, transport, key]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  let state: AttachmentPreviewState;
  if (!key) state = { status: "idle" };
  else if (current?.key === key) state = current.state;
  else state = { status: "loading", progress: null };

  return { state, retry };
}

export type AttachmentUploadState =
  | { status: "idle" }
  | { status: "uploading"; progress: TransferProgress | null; fileName: string }
  | { status: "done"; attachment: AttachmentRef }
  | { status: "error"; error: AttachmentError };

export type UseAttachmentUploadOptions = FilesContext;

export function useAttachmentUpload(options: UseAttachmentUploadOptions) {
  const { userId, vaultKey, supabase, cache, transport } = options;
  const [state, setState] = useState<AttachmentUploadState>({ status: "idle" });
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => () => controllerRef.current?.abort(), []);

  const upload = useCallback(
    async (file: File, uploadOptions?: { itemId?: string | null }): Promise<AttachmentRef | null> => {
      controllerRef.current?.abort();
      if (!userId || !vaultKey) {
        setState({ status: "error", error: new UploadError("rejected") });
        return null;
      }
      const controller = new AbortController();
      controllerRef.current = controller;
      setState({ status: "uploading", progress: null, fileName: file.name });
      try {
        const attachment = await uploadAttachment({
          file,
          userId,
          vaultKey,
          supabase,
          cache,
          transport,
          itemId: uploadOptions?.itemId ?? null,
          signal: controller.signal,
          onProgress: (progress) => {
            if (controllerRef.current === controller) {
              setState({ status: "uploading", progress, fileName: file.name });
            }
          },
        });
        if (controllerRef.current === controller) {
          controllerRef.current = null;
          setState({ status: "done", attachment });
        }
        return attachment;
      } catch (error) {
        if (controllerRef.current === controller) {
          controllerRef.current = null;
          setState({ status: "error", error: error instanceof AttachmentError ? error : new UploadError("server") });
        }
        return null;
      }
    },
    [userId, vaultKey, supabase, cache, transport],
  );

  const cancel = useCallback(() => {
    const controller = controllerRef.current;
    if (!controller) return;
    controllerRef.current = null;
    controller.abort();
    setState({ status: "error", error: new UploadError("aborted") });
  }, []);

  const reset = useCallback(() => {
    controllerRef.current?.abort();
    controllerRef.current = null;
    setState({ status: "idle" });
  }, []);

  return { state, upload, cancel, reset };
}

export function transferFraction(progress: TransferProgress | null): number {
  if (!progress || progress.total <= 0) return 0;
  return Math.min(1, Math.max(0, progress.loaded / progress.total));
}
