import type { ReactNode } from "react";
import { CheckIcon } from "@/design-system/icons";
import { StateShell, type HeadingLevel } from "./StateShell";

export interface SuccessStateProps {
  title: string;
  description?: string;
  /** Usually the next step, e.g. "Back to vault". */
  action?: ReactNode;
  level?: HeadingLevel;
  className?: string;
}

export function SuccessState({ title, description, action, level, className }: SuccessStateProps) {
  return (
    <StateShell
      role="status"
      tone="success"
      icon={<CheckIcon size={20} />}
      title={title}
      description={description}
      action={action}
      level={level}
      className={className}
    />
  );
}
