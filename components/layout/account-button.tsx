"use client";

import Link from "next/link";
import { useTransition } from "react";
import { Loader2, Lock, LogOut, Settings } from "lucide-react";
import { toast } from "sonner";
import { initialsOf } from "@/lib/format";
import { useVault, useVaultAccount, useVaultSync } from "@/lib/vault-store";
import { createClient } from "@/lib/supabase/client";
import { clearLocalDataOnSignOut } from "@/lib/sync/sign-out-cleanup";
import { markSigningOut } from "@/lib/auth/session-signal";
import { useVaultSession } from "@/lib/vault/session-provider";
import { signOut } from "@/app/(auth)/actions";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SessionWatchdog } from "@/components/auth/session-watchdog";

export function AccountButton() {
  const { profile } = useVault();
  const { email } = useVaultAccount();
  const { lock, lockAndWipe, userId } = useVaultSession();
  const { engine } = useVaultSync();
  const [signingOut, startSignOut] = useTransition();
  const name = profile.name.trim();
  const title = name || email || "Your account";
  const initials = initialsOf(name) || (email?.[0]?.toUpperCase() ?? "");

  function handleSignOut() {
    startSignOut(async () => {
      markSigningOut();
      try {
        if (userId) await clearLocalDataOnSignOut({ userId, supabase: createClient(), engine }).catch(() => undefined);
        await lockAndWipe().catch(() => undefined);
        await signOut();
      } catch {
        markSigningOut(false);
        toast.error("Couldn't sign out", { description: "Check your connection and try again." });
      }
    });
  }

  return (
    <>
      <SessionWatchdog engine={engine} />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-10 gap-2.5 rounded-full p-1 md:h-auto lg:rounded-lg lg:pr-3" aria-label={`Account menu for ${title}`}>
            <Avatar className="size-8 ring-1 ring-border ring-offset-1 ring-offset-background">
              <AvatarFallback className="bg-primary/10 text-xs font-medium text-primary">{initials}</AvatarFallback>
            </Avatar>
            <span className="hidden min-w-0 flex-col items-start text-left leading-tight lg:flex">
              <span className="max-w-40 truncate text-sm font-medium">{title}</span>
              <span className="max-w-40 truncate text-xs font-normal text-muted-foreground">{name && email ? email : "Personal vault"}</span>
            </span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" sideOffset={8} className="w-64 p-1.5">
          <DropdownMenuLabel className="flex flex-col gap-0.5 px-2 py-1.5">
            <span className="truncate text-sm font-medium">{name || "Signed in as"}</span>
            {email && <span className="truncate text-xs font-normal text-muted-foreground">{email}</span>}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild className="min-h-11 gap-3 px-2 md:min-h-9">
            <Link href="/settings">
              <Settings className="size-4" aria-hidden />
              Settings
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem className="min-h-11 gap-3 px-2 md:min-h-9" onSelect={() => lock()}>
            <Lock className="size-4" aria-hidden />
            Lock vault
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            className="min-h-11 gap-3 px-2 md:min-h-9"
            disabled={signingOut}
            onSelect={(event) => {
              event.preventDefault();
              handleSignOut();
            }}
          >
            {signingOut ? <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden /> : <LogOut className="size-4" aria-hidden />}
            {signingOut ? "Signing out…" : "Sign out"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
