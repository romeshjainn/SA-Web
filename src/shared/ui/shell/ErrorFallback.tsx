"use client";

import { useEffect } from "react";
import { logger } from "@/core/logging";
import { ErrorState } from "@/design-system/states";

/** The digest Next.js attaches to server errors (a hash; safe to log). Nothing else is read. */
function digestOf(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null || !("digest" in error)) return undefined;
  const digest = (error as { digest?: unknown }).digest;
  return typeof digest === "string" ? digest : undefined;
}

export interface ErrorFallbackProps {
  error: unknown;
  retry: () => void;
  /** Where the boundary sits, for the log line only (e.g. "root", "shell"). */
  boundary: string;
}

/**
 * Shared body of every route error boundary (Phase 01 review CR-10). It never renders or logs the
 * error message, stack or value — those can contain secrets. Only the boundary name and Next's
 * digest are logged, through the redacting logger, and the user sees calm, generic copy.
 */
export function ErrorFallback({ error, retry, boundary }: ErrorFallbackProps) {
  useEffect(() => {
    logger.error("ui.error_boundary", { boundary, digest: digestOf(error) });
  }, [error, boundary]);

  return (
    <div className="mx-auto flex w-full max-w-md flex-col justify-center px-4 py-16 sm:px-6">
      <ErrorState
        message="Nothing was lost. Try again, and if it keeps happening, reload the app."
        onRetry={retry}
      />
    </div>
  );
}
