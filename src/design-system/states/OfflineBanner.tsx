import { CloudOffIcon } from "@/design-system/icons";
import { Notice } from "./StateShell";

export interface OfflineBannerProps {
  /** Changes waiting to sync, if known. */
  pending?: number;
  className?: string;
}

/** Shown while offline. Reassures that work is kept locally and will sync later. */
export function OfflineBanner({ pending = 0, className }: OfflineBannerProps) {
  const description =
    pending > 0
      ? `${pending} ${pending === 1 ? "change is" : "changes are"} saved on this device and will sync when you're back online.`
      : "Changes are saved on this device and will sync when you're back online.";
  return (
    <Notice
      tone="warning"
      icon={<CloudOffIcon size={18} />}
      title="You're offline"
      description={description}
      className={className}
    />
  );
}
