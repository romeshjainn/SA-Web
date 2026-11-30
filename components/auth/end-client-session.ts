import type { SyncEngine, SyncSupabaseClient } from "@/lib/sync/engine";
import { clearLocalDataOnSignOut } from "@/lib/sync/sign-out-cleanup";
import { loginPathForReason, markSigningOut, notifySessionEnded, type SessionEndReason } from "@/lib/auth/session-signal";

type AuthCapableClient = SyncSupabaseClient & { auth: { signOut(options: { scope: "local" }): Promise<unknown> } };

export type EndClientSessionOptions = {
  reason: SessionEndReason;
  userId: string | null | undefined;
  supabase: AuthCapableClient;
  engine?: Pick<SyncEngine, "stop"> | null;
  lock?: () => void;
  next?: string;
  navigate?: (path: string) => void;
  cleanup?: typeof clearLocalDataOnSignOut;
};

let ending: Promise<void> | null = null;

export function resetEndClientSessionForTests() {
  ending = null;
  markSigningOut(false);
}

export function endClientSession(options: EndClientSessionOptions): Promise<void> {
  ending ??= run(options);
  return ending;
}

async function run({ reason, userId, supabase, engine, lock, next, navigate, cleanup = clearLocalDataOnSignOut }: EndClientSessionOptions) {
  markSigningOut();
  try {
    lock?.();
  } catch {}
  if (userId) await cleanup({ userId, supabase, engine }).catch(() => undefined);
  await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
  notifySessionEnded(reason);
  const path = loginPathForReason(reason, next);
  (navigate ?? ((target: string) => window.location.assign(new URL(target, window.location.origin).href)))(path);
}
