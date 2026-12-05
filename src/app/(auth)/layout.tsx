import Link from "next/link";
import type { ReactNode } from "react";
import { ThemeToggle } from "@/design-system/theme";
import { LogoMark } from "@/shared/ui/shell/LogoMark";

/** Calm, centred frame for auth screens: brand mark, theme toggle, no app shell. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-surface text-text">
      <header className="flex items-center justify-between gap-4 px-4 pt-[max(1rem,env(safe-area-inset-top))] sm:px-8 sm:pt-6">
        <Link
          href="/login"
          className="inline-flex min-h-touch items-center gap-2.5 rounded-md focus-visible:outline-2 focus-visible:outline-focus"
        >
          <LogoMark className="size-7" />
          <span className="font-display text-lg tracking-tight">Personal Vault</span>
        </Link>
        <ThemeToggle iconOnly />
      </header>

      <main id="main" className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8 sm:py-16">
        <div className="w-full max-w-[24rem]">{children}</div>
      </main>

      <footer className="px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center text-xs text-subtle sm:px-8">
        Encrypted on your device before it&rsquo;s stored.
      </footer>
    </div>
  );
}
