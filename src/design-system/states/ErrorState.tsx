import { AlertIcon } from "@/design-system/icons";
import { Button } from "@/design-system/primitives";
import { StateShell, type HeadingLevel } from "./StateShell";

export interface ErrorStateProps {
  title?: string;
  /**
   * A safe, user-facing message (e.g. AppError.userMessage). Never pass raw exception text,
   * stack traces, ids or anything that could contain secret material.
   */
  message?: string;
  onRetry?: () => void;
  retryLabel?: string;
  level?: HeadingLevel;
  className?: string;
}

export function ErrorState({
  title = "Something went wrong",
  message = "Nothing was lost. Try again in a moment.",
  onRetry,
  retryLabel = "Try again",
  level,
  className,
}: ErrorStateProps) {
  return (
    <StateShell
      role="alert"
      tone="danger"
      icon={<AlertIcon size={20} />}
      title={title}
      description={message}
      action={onRetry ? <Button onClick={onRetry}>{retryLabel}</Button> : undefined}
      level={level}
      className={className}
    />
  );
}
