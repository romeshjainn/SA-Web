"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import { CloudOff, Loader2, RotateCw } from "lucide-react";
import { isSessionEndedCode } from "@/lib/sync/errors";
import { useVaultSync } from "@/lib/vault-store";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/empty-state";
import { SessionEndedState } from "@/components/offline/session-ended";
import DashboardLoading from "@/app/(app)/(dashboard)/loading";
import BankAccountsLoading from "@/app/(app)/bank-accounts/loading";
import CreditCardsLoading from "@/app/(app)/credit-cards/loading";
import DebitCardsLoading from "@/app/(app)/debit-cards/loading";
import DocumentsLoading from "@/app/(app)/documents/loading";
import EmailsMobileLoading from "@/app/(app)/emails-mobile/loading";
import InvestmentsWalletsLoading from "@/app/(app)/investments-wallets/loading";
import MoneyLoading from "@/app/(app)/money/loading";
import NotesLoading from "@/app/(app)/notes/loading";
import PasswordsLoading from "@/app/(app)/passwords/loading";
import SharedLoading from "@/app/(app)/shared/loading";
import VehicleLoading from "@/app/(app)/vehicle/loading";

const ROUTE_SKELETONS: [string, React.ComponentType][] = [
  ["/bank-accounts", BankAccountsLoading],
  ["/credit-cards", CreditCardsLoading],
  ["/debit-cards", DebitCardsLoading],
  ["/documents", DocumentsLoading],
  ["/emails-mobile", EmailsMobileLoading],
  ["/investments-wallets", InvestmentsWalletsLoading],
  ["/money", MoneyLoading],
  ["/notes", NotesLoading],
  ["/passwords", PasswordsLoading],
  ["/shared", SharedLoading],
  ["/vehicle", VehicleLoading],
  ["/settings", SettingsSkeleton],
];

function SettingsSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading settings">
      {[3, 2].map((rows, group) => (
        <div key={group} className="space-y-2.5">
          <Skeleton className="h-4 w-24 rounded-full" />
          <div className="divide-y rounded-xl border bg-card shadow-card">
            {Array.from({ length: rows }, (_, row) => (
              <div key={row} className="flex min-h-14 items-center gap-3 px-4 py-3 md:px-5">
                <Skeleton className="size-8 shrink-0 rounded-lg" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3 w-32 rounded-full" />
                  <Skeleton className="h-2.5 w-48 max-w-full rounded-full" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function skeletonFor(pathname: string) {
  const match = ROUTE_SKELETONS.find(([prefix]) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  const RouteSkeleton = match ? match[1] : DashboardLoading;
  return <RouteSkeleton />;
}

function VaultLoadFailed() {
  const { retry, status } = useVaultSync();
  const [retrying, setRetrying] = useState(false);
  const offline = status.errorCode === "network" || status.state === "offline";

  async function onRetry() {
    setRetrying(true);
    try {
      await retry();
    } finally {
      setRetrying(false);
    }
  }

  return (
    <EmptyState
      icon={CloudOff}
      title={offline ? "You're offline" : "Couldn't load your vault"}
      description={
        offline
          ? "Connect to the internet to load your items. Turn on offline access in settings to use Vault without a connection."
          : (status.error ?? "Vault couldn't reach the server. Your data is safe — try again in a moment.")
      }
    >
      <Button className="h-11 gap-1.5 px-4 md:h-9" onClick={onRetry} disabled={retrying}>
        {retrying ? <Loader2 className="motion-safe:animate-spin" aria-hidden /> : <RotateCw aria-hidden />}
        {retrying ? "Retrying…" : "Try again"}
      </Button>
    </EmptyState>
  );
}

export function VaultContent({ children }: { children: React.ReactNode }) {
  const { phase, sessionEnded, status } = useVaultSync();
  const pathname = usePathname();

  if (sessionEnded || (phase === "error" && isSessionEndedCode(status.errorCode))) return <SessionEndedState />;
  if (phase === "ready") return children;
  if (phase === "error") return <VaultLoadFailed />;
  return skeletonFor(pathname);
}
