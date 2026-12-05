"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";
import { LockIcon } from "@/design-system/icons";
import { DropdownMenu } from "@/design-system/overlays";
import { Monogram } from "@/design-system/primitives";
import { OfflineBanner } from "@/design-system/states";
import { cx } from "@/design-system/utils/cx";

/** Design pass (ADR-0006): the signed-in account shown in the shell is synthetic. */
const ACCOUNT = { name: "Asha Example", email: "asha@example.com" };

/** Lock the vault. Design pass: goes to the lock screen; the real lock wipes keys first (Phase 03). */
export function LockButton({ variant }: { variant: "side" | "row" }) {
  if (variant === "row") {
    return (
      <Link
        href="/unlock"
        className="flex min-h-touch flex-1 items-center gap-3 rounded-md px-1 text-text touch-manipulation hover:bg-sunken"
      >
        <LockIcon size={22} className="text-muted" />
        <span>Lock vault</span>
      </Link>
    );
  }
  return (
    <Link
      href="/unlock"
      className={cx(
        "flex min-h-touch min-w-touch items-center justify-center gap-1 rounded-md px-2 text-xs text-muted touch-manipulation",
        "flex-col lg:flex-row lg:gap-2 lg:text-sm",
        "transition-colors duration-[var(--pv-dur-fast)] ease-pv hover:bg-sunken hover:text-text",
      )}
    >
      <LockIcon size={20} />
      <span>Lock</span>
    </Link>
  );
}

/** Account menu in the top bar: Settings, Lock, Sign out. */
export function AccountMenu() {
  const router = useRouter();
  return (
    <DropdownMenu>
      <DropdownMenu.Trigger aria-label={`Account, ${ACCOUNT.name}`} className="min-w-touch px-1.5">
        <Monogram name={ACCOUNT.name} size="sm" decorative />
      </DropdownMenu.Trigger>
      <DropdownMenu.Content side="bottom" align="end">
        <div className="px-3 pt-2 pb-2.5">
          <p className="text-sm font-medium text-text">{ACCOUNT.name}</p>
          <p className="text-sm text-muted">{ACCOUNT.email}</p>
        </div>
        <DropdownMenu.Separator />
        <DropdownMenu.Item onSelect={() => router.push("/settings")}>Settings</DropdownMenu.Item>
        <DropdownMenu.Item onSelect={() => router.push("/unlock")}>Lock vault</DropdownMenu.Item>
        <DropdownMenu.Separator />
        <DropdownMenu.Item onSelect={() => router.push("/login")}>Sign out</DropdownMenu.Item>
      </DropdownMenu.Content>
    </DropdownMenu>
  );
}

const subscribeOnline = (cb: () => void) => {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
};

/** Banner slot under the top bar; shows the offline notice while the browser reports no network. */
export function OfflineSlot() {
  const online = useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true);
  if (online) return null;
  return (
    <div className="px-4 pt-4 sm:px-6 lg:px-10">
      <OfflineBanner />
    </div>
  );
}
