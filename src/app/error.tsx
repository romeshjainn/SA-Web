"use client";

import { ErrorFallback } from "@/shared/ui/shell";

/** Root error boundary (outside the shell). Generic copy only; logs just the digest (CR-10). */
export default function RootError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <main id="main" tabIndex={-1} className="flex min-h-dvh items-center focus:outline-none">
      <ErrorFallback error={error} retry={retry} boundary="root" />
    </main>
  );
}
