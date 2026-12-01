import { Lock } from "lucide-react";
import { BrandMark } from "@/components/layout/brand-mark";

export function LockShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-1 flex-col items-center px-4 pt-[calc(2.5rem+env(safe-area-inset-top))] pb-[calc(2.5rem+env(safe-area-inset-bottom))] md:justify-center md:py-16">
      <div className="flex w-full max-w-sm flex-col">
        <div className="mx-auto mb-8 flex min-h-11 items-center gap-2.5 px-1">
          <BrandMark />
          <span className="text-base font-semibold tracking-tight">Vault</span>
        </div>
        <main>{children}</main>
      </div>
      <p className="mt-10 flex max-w-sm items-start gap-1.5 text-center text-xs text-muted-foreground md:items-center">
        <Lock className="mt-0.5 size-3.5 shrink-0 md:mt-0" aria-hidden />
        Your master password never leaves this device. Vault only stores encrypted data.
      </p>
    </div>
  );
}
