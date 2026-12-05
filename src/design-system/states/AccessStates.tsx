import type { ReactNode } from "react";
import { ClockIcon, LockIcon, ShieldIcon } from "@/design-system/icons";
import { Button } from "@/design-system/primitives";
import { StateShell, type HeadingLevel } from "./StateShell";

interface BaseProps {
  level?: HeadingLevel;
  className?: string;
}

export interface UnauthorizedStateProps extends BaseProps {
  /** Optional single action, e.g. a link back to the vault. */
  action?: ReactNode;
}

/** The signed-in person may not see this resource. Never reveals whether it exists or what it holds. */
export function UnauthorizedState({ action, level, className }: UnauthorizedStateProps) {
  return (
    <StateShell
      role="alert"
      icon={<ShieldIcon size={20} />}
      title="You don't have access to this"
      description="If that seems wrong, check you're signed in to the right account."
      action={action}
      level={level}
      className={className}
    />
  );
}

export interface SessionExpiredStateProps extends BaseProps {
  onSignIn?: () => void;
}

/** Session ended (timeout or revoked). Shows no account details or secrets. */
export function SessionExpiredState({ onSignIn, level, className }: SessionExpiredStateProps) {
  return (
    <StateShell
      role="alert"
      icon={<ClockIcon size={20} />}
      title="Your session ended."
      description="Sign in again to continue."
      action={onSignIn ? <Button onClick={onSignIn}>Sign in again</Button> : undefined}
      level={level}
      className={className}
    />
  );
}

export interface LockedStateProps extends BaseProps {
  onUnlock?: () => void;
}

/** Vault locked (manual, idle or app-switch). Decrypted data must already be cleared from memory. */
export function LockedState({ onUnlock, level, className }: LockedStateProps) {
  return (
    <StateShell
      tone="accent"
      icon={<LockIcon size={20} />}
      title="Locked."
      description="Your vault is encrypted on this device."
      action={onUnlock ? <Button onClick={onUnlock}>Unlock</Button> : undefined}
      level={level}
      className={className}
    />
  );
}
