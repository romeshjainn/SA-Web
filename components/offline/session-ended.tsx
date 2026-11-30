"use client";

import { useTransition } from "react";
import { Loader2, LogIn, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { clearLocalDataOnSignOut } from "@/lib/sync/sign-out-cleanup";
import { useVaultSync } from "@/lib/vault-store";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/common/empty-state";

export function useSignInAgain() {
  const { userId, engine } = useVaultSync();
  const [pending, startTransition] = useTransition();

  function signInAgain() {
    startTransition(async () => {
      try {
        const supabase = createClient();
        if (userId) await clearLocalDataOnSignOut({ userId, supabase, engine }).catch(() => undefined);
        const { error } = await supabase.auth.signOut({ scope: "local" });
        if (error) throw error;
        window.location.replace("/login?signedOut=1");
      } catch {
        toast.error("Couldn't sign out", { description: "Check your connection and try again." });
      }
    });
  }

  return { signInAgain, pending };
}

export function SessionEndedState() {
  const { signInAgain, pending } = useSignInAgain();
  const { status } = useVaultSync();
  const revoked = status.errorCode === "session_revoked";

  return (
    <EmptyState
      icon={ShieldAlert}
      title={revoked ? "Your session ended" : "Your session expired"}
      description={
        revoked
          ? "This device was signed out from another device or the session was revoked. Offline data on this device was removed. Sign in again to continue."
          : "Sign in again to keep using Vault on this device. Changes you made here are kept and sync after you sign in."
      }
    >
      <Button className="h-11 gap-1.5 px-4 md:h-9" onClick={signInAgain} disabled={pending}>
        {pending ? <Loader2 className="motion-safe:animate-spin" aria-hidden /> : <LogIn aria-hidden />}
        {pending ? "Signing out…" : "Sign in again"}
      </Button>
    </EmptyState>
  );
}
