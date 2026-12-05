"use client";

import { fontVariables } from "@/design-system/fonts";
import { ThemeProvider } from "@/design-system/theme";
import { ErrorFallback } from "@/shared/ui/shell";
import "./globals.css";

/**
 * Last-resort boundary: replaces the root layout when it fails, so it renders its own document.
 * The bootstrap theme script cannot run here (no nonce), so ThemeProvider applies the stored
 * theme after mount. Generic copy only; logs just the digest (CR-10).
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en" className={fontVariables} suppressHydrationWarning>
      <body>
        <title>Something went wrong · Personal Vault</title>
        <ThemeProvider>
          <main id="main" className="flex min-h-dvh items-center">
            <ErrorFallback error={error} retry={retry} boundary="global" />
          </main>
        </ThemeProvider>
      </body>
    </html>
  );
}
