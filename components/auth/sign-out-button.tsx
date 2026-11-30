"use client";

import { useFormStatus } from "react-dom";
import { Loader2, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { signOut } from "@/app/(auth)/actions";
import { markSigningOut } from "@/lib/auth/session-signal";
import { createClient } from "@/lib/supabase/client";
import { clearLocalDataOnSignOut } from "@/lib/sync/sign-out-cleanup";
import type { SyncEngine } from "@/lib/sync/engine";
import { useVaultSession } from "@/lib/vault/session-provider";
import { Button } from "@/components/ui/button";

function SignOutSubmit({ className }: { className?: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="outline" disabled={pending} className={cn("h-10 gap-1.5 md:h-8", className)}>
      {pending ? <Loader2 className="motion-safe:animate-spin" aria-hidden /> : <LogOut aria-hidden />}
      {pending ? "Signing out…" : "Sign out"}
    </Button>
  );
}

export function SignOutButton({ className, engine = null }: { className?: string; engine?: Pick<SyncEngine, "stop"> | null }) {
  const { userId, lockAndWipe } = useVaultSession();

  async function signOutAndClear() {
    markSigningOut();
    try {
      if (userId) await clearLocalDataOnSignOut({ userId, supabase: createClient(), engine }).catch(() => undefined);
      await lockAndWipe().catch(() => undefined);
      await signOut();
    } catch (error) {
      markSigningOut(false);
      throw error;
    }
  }

  return (
    <form action={signOutAndClear}>
      <SignOutSubmit className={className} />
    </form>
  );
}
