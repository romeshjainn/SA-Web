import type { ReactNode } from "react";
import { InboxIcon } from "@/design-system/icons";
import { StateShell, type HeadingLevel } from "./StateShell";

export interface EmptyStateProps {
  title: string;
  /** One line: what belongs here and why it's worth adding. */
  description?: string;
  /** Decorative icon. Default: an inbox glyph. */
  icon?: ReactNode;
  /** The single primary action, e.g. <Button>Add a password</Button>. */
  action?: ReactNode;
  level?: HeadingLevel;
  className?: string;
}

export function EmptyState({ title, description, icon, action, level, className }: EmptyStateProps) {
  return (
    <StateShell
      icon={icon ?? <InboxIcon size={20} />}
      title={title}
      description={description}
      action={action}
      level={level}
      className={className}
    />
  );
}
