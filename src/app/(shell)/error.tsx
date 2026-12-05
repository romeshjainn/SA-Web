"use client";

import { ErrorFallback } from "@/shared/ui/shell";

/**
 * Error boundary for pages inside the shell: navigation stays usable while the page area shows
 * calm, generic copy and a retry. Logs only the digest (CR-10).
 */
export default function ShellError({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErrorFallback error={error} retry={retry} boundary="shell" />;
}
