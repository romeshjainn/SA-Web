"use client";

import { useFormStatus } from "react-dom";
import { Loader2, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SyncEngine } from "@/lib/sync/engine";
import { useSignOut } from "@/components/auth/use-sign-out";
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
  const signOut = useSignOut(engine);

  return (
    <form action={signOut}>
      <SignOutSubmit className={className} />
    </form>
  );
}
