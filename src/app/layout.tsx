import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { headers } from "next/headers";
import { SkipLink } from "@/design-system/a11y";
import { fontVariables } from "@/design-system/fonts";
import { themeBootstrapScript } from "@/design-system/theme/theme-script";
import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Personal Vault", template: "%s · Personal Vault" },
  description: "A private, encrypted personal life organiser.",
  applicationName: "Personal Vault",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f3ec" },
    { media: "(prefers-color-scheme: dark)", color: "#131416" },
  ],
};

/*
 * While the mobile bottom navigation is on the page (it is `md:hidden`), expose its height as
 * --pv-bottom-offset so toasts and other bottom-anchored UI sit above it. Pure CSS (:has), so it
 * is correct on first paint and on pages without the shell.
 */
const BOTTOM_OFFSET = "max-md:has-[[data-pv-bottom-nav]]:[--pv-bottom-offset:4rem]";

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  // Reading headers makes every page dynamic, which the per-request CSP nonce requires (ADR-0002).
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    <html lang="en" className={`${fontVariables} ${BOTTOM_OFFSET}`} suppressHydrationWarning>
      <head>
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: themeBootstrapScript }} />
      </head>
      <body>
        <SkipLink />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
