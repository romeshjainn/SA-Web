"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { TransferProgress } from "@/lib/files/types";
import type { DocumentFile } from "@/lib/types";
import { fileErrorMessage } from "@/components/files/file-errors";
import { useAttachmentActions } from "@/components/files/use-attachment-actions";

type ReplaceFileOptions = {
  itemId?: string | null;
  onReplaced: (previous: DocumentFile, next: DocumentFile) => void;
};

export type ReplaceState = { fileId: string; progress: TransferProgress | null } | null;

export function useReplaceFile({ itemId = null, onReplaced }: ReplaceFileOptions) {
  const { replace } = useAttachmentActions();
  const [state, setState] = useState<ReplaceState>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const savingRef = useRef(false);
  const onReplacedRef = useRef(onReplaced);

  useEffect(() => {
    onReplacedRef.current = onReplaced;
  });

  useEffect(() => () => controllerRef.current?.abort(), []);

  const start = useCallback(
    async (previous: DocumentFile, next: File) => {
      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;
      savingRef.current = false;
      setState({ fileId: previous.id, progress: null });
      try {
        const replaced = await replace(previous, next, {
          itemId,
          signal: controller.signal,
          onProgress: (progress) => {
            if (controllerRef.current !== controller) return;
            if (progress.phase === "saving") savingRef.current = true;
            setState({ fileId: previous.id, progress });
          },
        });
        onReplacedRef.current(previous, replaced);
        toast.success(`${previous.name} replaced`);
      } catch (error) {
        if (controllerRef.current !== controller) return;
        toast.error(fileErrorMessage(error));
      } finally {
        if (controllerRef.current === controller) {
          controllerRef.current = null;
          setState(null);
        }
      }
    },
    [itemId, replace],
  );

  const cancel = useCallback(() => {
    const controller = controllerRef.current;
    if (!controller || savingRef.current) return;
    controllerRef.current = null;
    controller.abort();
    setState(null);
    toast("Replace cancelled");
  }, []);

  return { state, start, cancel, canCancel: state?.progress?.phase !== "saving" };
}
