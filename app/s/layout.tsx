import type { Metadata } from "next";
import { Lock } from "lucide-react";
import { BrandMark } from "@/components/layout/brand-mark";

export const metadata: Metadata = {
  title: "Shared documents",
  robots: { index: false, follow: false, nocache: true },
  referrer: "no-referrer",
};

export default function SharedLinkLayout({ children }: LayoutProps<"/s">) {
  return (
    <div className="flex min-h-dvh flex-1 flex-col items-center px-4 pt-[calc(2rem+env(safe-area-inset-top))] pb-[calc(2rem+env(safe-area-inset-bottom))] md:py-12">
      <div className="flex w-full max-w-2xl flex-1 flex-col">
        <header className="mb-6 flex min-h-11 items-center gap-2.5 md:mb-8">
          <BrandMark />
          <span className="text-base font-semibold tracking-tight">Vault</span>
          <span className="ml-auto flex items-center gap-1.5 text-xs text-muted-foreground">
            <Lock className="size-3.5" aria-hidden />
            Encrypted link
          </span>
        </header>
        <main className="flex-1">{children}</main>
      </div>
      <p className="mt-10 flex max-w-md items-start gap-1.5 text-center text-xs text-muted-foreground md:items-center">
        <Lock className="mt-0.5 size-3.5 shrink-0 md:mt-0" aria-hidden />
        These documents are decrypted in your browser. The key is part of the link and never reaches Vault&apos;s servers.
      </p>
    </div>
  );
}
