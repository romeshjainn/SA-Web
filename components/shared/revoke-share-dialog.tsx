"use client";

import { useState } from "react";
import { Loader2, Unlink } from "lucide-react";
import type { Share, VaultDocument } from "@/lib/types";
import { shareHeading } from "@/lib/shares";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { shareErrorMessage } from "@/components/shared/share-attachments";

type RevokeShareDialogProps = {
  share: Share | null;
  documents: VaultDocument[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => Promise<void>;
};

const REVOKE_FALLBACK = "The link couldn't be revoked. Check your connection and try again.";

export function RevokeShareDialog({ share, documents, open, onOpenChange, onConfirm }: RevokeShareDialogProps) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!share) return null;

  const { title } = shareHeading(documents);
  const { recipient } = share.link;

  function changeOpen(next: boolean) {
    if (pending) return;
    if (!next) setError(null);
    onOpenChange(next);
  }

  async function confirm(event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await onConfirm();
      setPending(false);
      onOpenChange(false);
    } catch (cause) {
      setPending(false);
      setError(shareErrorMessage(cause, REVOKE_FALLBACK));
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={changeOpen}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia className="bg-destructive/10 text-destructive">
            <Unlink aria-hidden />
          </AlertDialogMedia>
          <AlertDialogTitle>Revoke link for {title}?</AlertDialogTitle>
          <AlertDialogDescription>
            {recipient ? `${recipient} will` : "Anyone with the link will"} lose access immediately. The link stays in
            History for your records.
          </AlertDialogDescription>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="h-11 md:h-8" disabled={pending}>
            Keep link
          </AlertDialogCancel>
          <AlertDialogAction variant="destructive" className="h-11 md:h-8" onClick={confirm} disabled={pending}>
            {pending && <Loader2 className="motion-safe:animate-spin" aria-hidden />}
            {pending ? "Revoking…" : error ? "Try again" : "Revoke link"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
