import { BranchIcon } from "@/design-system/icons";
import { Button } from "@/design-system/primitives";
import { Notice } from "./StateShell";

export interface ConflictNoticeProps {
  /** Optional safe detail, e.g. which item. Never include field values. */
  message?: string;
  onReview?: () => void;
  className?: string;
}

/** A record changed in two places. Both versions are kept; nothing is overwritten silently. */
export function ConflictNotice({ message, onReview, className }: ConflictNoticeProps) {
  return (
    <Notice
      tone="warning"
      icon={<BranchIcon size={18} />}
      title="Changed on another device"
      description={message ?? "We kept both versions, so nothing is lost. Choose which one to keep."}
      action={onReview ? <Button variant="secondary" onClick={onReview}>Review</Button> : undefined}
      className={className}
    />
  );
}
