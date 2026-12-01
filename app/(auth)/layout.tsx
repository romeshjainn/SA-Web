import type { Metadata } from "next";
import Link from "next/link";
import { Lock } from "lucide-react";
import { BrandMark } from "@/components/layout/brand-mark";
import { InstallAppButton } from "@/components/offline/install-app-button";
import { PwaController } from "@/components/offline/pwa-controller";
import { OtaController } from "@/components/ota/ota-controller";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-1 flex-col items-center px-4 pt-[calc(2.5rem+env(safe-area-inset-top))] pb-[calc(2.5rem+env(safe-area-inset-bottom))] md:justify-center md:py-16">
      <PwaController warm={false} />
      <OtaController signedIn={false} />
      <div className="flex w-full max-w-sm flex-col">
        <Link
          href="/login"
          className="mx-auto mb-8 flex min-h-11 items-center gap-2.5 rounded-lg px-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <BrandMark />
          <span className="text-base font-semibold tracking-tight">Vault</span>
        </Link>
        <main>{children}</main>
        <InstallAppButton variant="ghost" className="mt-4 w-full text-muted-foreground" />
      </div>
      <p className="mt-10 flex max-w-sm items-start gap-1.5 text-center text-xs text-muted-foreground md:items-center">
        <Lock className="mt-0.5 size-3.5 shrink-0 md:mt-0" aria-hidden />
        Your vault is encrypted on your device. Your master password never leaves it.
      </p>
    </div>
  );
}
