import { AlertIcon } from "@/design-system/icons";
import { Button } from "@/design-system/primitives";
import { Notice } from "./StateShell";

export interface PartialFailureNoticeProps {
  /** How many items failed. */
  failed: number;
  /** Optional safe detail; defaults to reassurance that the rest is saved. */
  message?: string;
  onReview?: () => void;
  className?: string;
}

export function PartialFailureNotice({ failed, message, onReview, className }: PartialFailureNoticeProps) {
  return (
    <Notice
      tone="warning"
      icon={<AlertIcon size={18} />}
      title={`${failed} ${failed === 1 ? "item" : "items"} couldn't sync`}
      description={message ?? "Everything else is saved. Review these when you have a moment."}
      action={onReview ? <Button variant="secondary" onClick={onReview}>Review</Button> : undefined}
      className={className}
    />
  );
}
