"use client";

import { useRef, useState, type ReactNode } from "react";
import { Button } from "@/design-system/primitives";
import { Dialog } from "./dialog";

export interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  body?: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  /** "danger" for destructive actions: red confirm, initial focus on Cancel. */
  tone?: "default" | "danger";
  /** May return a promise; the dialog shows a busy state and closes when it resolves. */
  onConfirm: () => void | Promise<void>;
}

/** Confirmation for destructive or irreversible actions. Closes only after onConfirm succeeds. */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  body,
  confirmLabel,
  cancelLabel = "Cancel",
  tone = "default",
  onConfirm,
}: ConfirmDialogProps) {
  const [busy, setBusy] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);

  async function confirm() {
    setBusy(true);
    try {
      await onConfirm();
      onOpenChange(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !busy && onOpenChange(next)}>
      <Dialog.Content
        size="sm"
        role="alertdialog"
        dismissOnBackdrop={!busy}
        initialFocusRef={tone === "danger" ? cancelRef : confirmRef}
      >
        <Dialog.Title>{title}</Dialog.Title>
        {body ? <Dialog.Description>{body}</Dialog.Description> : null}
        <Dialog.Footer>
          <Dialog.Close ref={cancelRef} disabled={busy}>
            {cancelLabel}
          </Dialog.Close>
          <Button
            ref={confirmRef}
            variant={tone === "danger" ? "danger" : "primary"}
            loading={busy}
            disabled={busy}
            onClick={confirm}
          >
            {confirmLabel}
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog>
  );
}
