"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { changeAccountPassword } from "@/app/(app)/settings/actions";
import { initialSettingsActionState } from "@/app/(app)/settings/_lib/account-schemas";
import { createLoginVerifier, rememberDerivedLogin } from "@/lib/auth/login-verifier";
import {
  clearPasswordHandoff,
  isPasswordHandoffReady,
  subscribePasswordHandoff,
  takeHandoffPassword,
  takeOutdatedLoginSecret,
} from "@/lib/auth/password-handoff";
import { markSigningOut } from "@/lib/auth/session-signal";
import { createClient } from "@/lib/supabase/client";
import { isVaultSessionError } from "@/lib/vault/errors";
import { useVaultSession } from "@/lib/vault/session-provider";
import { endClientSession } from "@/components/auth/end-client-session";

export type AlignOutcome = "ok" | "failed" | "signed-out";

let aligning: Promise<AlignOutcome> | null = null;

async function runAlign(password: string, secret: string): Promise<AlignOutcome> {
  markSigningOut();
  try {
    const { verifier, kdf } = await createLoginVerifier(password);
    const form = new FormData();
    form.set("currentPassword", secret);
    form.set("password", verifier);
    form.set("loginKdf", JSON.stringify(kdf));
    const result = await changeAccountPassword(initialSettingsActionState, form);
    if (result.status !== "success") return "failed";
    rememberDerivedLogin();
    return result.signedOut ? "signed-out" : "ok";
  } catch {
    return "failed";
  } finally {
    markSigningOut(false);
  }
}

export function alignLoginPassword(password: string, secret: string): Promise<AlignOutcome> {
  const run = runAlign(password, secret).finally(() => {
    if (aligning === run) aligning = null;
  });
  aligning = run;
  return run;
}

type SetupHandlers = {
  onStart: () => void;
  onCreated: (recoveryKey: string, password: string) => void;
  onFailed: () => void;
};

export function usePasswordHandoff() {
  const { userId, status, unlock, setup, onLock, lockAndWipe } = useVaultSession();
  const ready = useSyncExternalStore(subscribePasswordHandoff, isPasswordHandoffReady, () => false);
  const [holding, setHolding] = useState(false);
  const [attempting, setAttempting] = useState(false);
  const [mismatch, setMismatch] = useState(false);

  useEffect(
    () =>
      onLock(() => {
        clearPasswordHandoff();
        setMismatch(false);
      }),
    [onLock],
  );

  const begin = useCallback(async () => {
    setHolding(true);
    await aligning;
  }, []);

  const cancel = useCallback(() => setHolding(false), []);

  const complete = useCallback(
    async (password: string) => {
      setMismatch(false);
      const secret = takeOutdatedLoginSecret(password);
      if (secret) {
        setHolding(true);
        const outcome = await alignLoginPassword(password, secret);
        if (outcome === "signed-out") {
          await endClientSession({
            reason: "password-changed",
            userId,
            supabase: createClient(),
            lock: () => void lockAndWipe().catch(() => undefined),
          });
        } else if (outcome === "ok") {
          toast.success("You now have one password", { description: "From now on, sign in with your master password." });
        } else {
          toast.error("Your sign-in password is still separate", {
            description: "Vault will try to combine it with your master password the next time you sign in.",
          });
        }
      }
      setHolding(false);
    },
    [userId, lockAndWipe],
  );

  const attempt = useCallback(
    async (handlers: SetupHandlers) => {
      const password = takeHandoffPassword();
      if (!password) return;
      setAttempting(true);
      try {
        if (status === "needs-setup") {
          handlers.onStart();
          try {
            const { recoveryKey } = await setup(password);
            handlers.onCreated(recoveryKey, password);
          } catch {
            handlers.onFailed();
          }
          return;
        }
        await begin();
        await unlock(password);
        await complete(password);
      } catch (error) {
        if (isVaultSessionError(error) && error.code === "wrong_password") setMismatch(true);
        cancel();
      } finally {
        setAttempting(false);
      }
    },
    [status, setup, unlock, begin, complete, cancel],
  );

  return { waiting: ready || attempting, ready, holding, mismatch, begin, cancel, complete, attempt };
}
