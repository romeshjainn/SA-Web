"use client";

import { createContext, use, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { coarseDevice } from "@/lib/sharing/device";
import { createClient } from "@/lib/supabase/client";
import { createAutoLock } from "./auto-lock";
import { createAttemptLimiter } from "./backoff";
import { createSupabaseKeyringRepo, subscribeKeyringChanges, type KeyringRepo } from "./keyring";
import { createIdbKeyringCache, isOfflineEnabled, type KeyringCache } from "./keyring-cache";
import { watchKeyring } from "./keyring-watch";
import {
  getLockPreferencesSnapshot,
  getServerLockPreferences,
  setAutoLockMinutes,
  setHideGraceSeconds,
  setLockOnHide,
  subscribeLockPreferences,
} from "./preferences";
import {
  createVaultSessionCore,
  type KeyringCheck,
  type LockReason,
  type VaultSecurityEvent,
  type VaultSessionCore,
  type VaultSessionState,
} from "./session-core";
import { createBroadcastLockChannel, createVaultSessionController, type VaultSessionController } from "./session-controller";

export type VaultSession = VaultSessionState &
  Pick<
    VaultSessionCore,
    "getVaultKey" | "deriveSubkey" | "setup" | "unlock" | "unlockWithRecovery" | "changeMasterPassword" | "regenerateRecoveryKey"
  > & {
    lock: () => void;
    lockAndWipe: () => Promise<void>;
    verifyKeyring: () => Promise<KeyringCheck>;
    retry: () => Promise<void>;
    onLock: (listener: (reason: LockReason) => void) => () => void;
    autoLockMinutes: number;
    setAutoLockMinutes: (minutes: number) => void;
    lockOnHide: boolean;
    setLockOnHide: (enabled: boolean) => void;
    hideGraceSeconds: number;
    setHideGraceSeconds: (seconds: number) => void;
  };

const VaultSessionContext = createContext<VaultSession | null>(null);

type VaultSessionProviderProps = {
  children: React.ReactNode;
  userId?: string;
  repo?: KeyringRepo;
  cache?: KeyringCache | null;
};

function safeLocalStorage(): Storage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

async function recordSecurityEvent(kind: VaultSecurityEvent) {
  const supabase = createClient();
  if (typeof supabase.rpc !== "function") return;
  const device = coarseDevice(typeof navigator === "undefined" ? null : navigator.userAgent).slice(0, 64);
  await supabase.rpc("record_security_event", { p_kind: kind, p_device: device });
}

export function VaultSessionProvider({ children, userId: userIdProp, repo, cache }: VaultSessionProviderProps) {
  const [controller] = useState<VaultSessionController>(() =>
    createVaultSessionController({
      channel: typeof window === "undefined" ? null : createBroadcastLockChannel(),
      createCore: (userId) =>
        createVaultSessionCore({
          userId,
          repo: repo ?? createSupabaseKeyringRepo(createClient()),
          cache: cache === undefined ? createIdbKeyringCache() : cache,
          limiter: createAttemptLimiter({ storage: safeLocalStorage() }),
          isOfflineEnabled: () => isOfflineEnabled(),
          recordEvent: recordSecurityEvent,
        }),
    }),
  );
  const state = useSyncExternalStore(controller.subscribe, controller.getSnapshot, controller.getSnapshot);
  const prefs = useSyncExternalStore(subscribeLockPreferences, getLockPreferencesSnapshot, getServerLockPreferences);

  useEffect(() => {
    if (userIdProp) {
      controller.setUser(userIdProp);
      return () => controller.setUser(undefined);
    }
    let active = true;
    const supabase = createClient();
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (active) controller.setUser(data.session?.user.id ?? null);
      })
      .catch(() => {
        if (active) controller.setUser(null);
      });
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === "SIGNED_OUT") void controller.lockAndWipe();
      controller.setUser(session?.user.id ?? null);
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
      controller.setUser(undefined);
    };
  }, [controller, userIdProp]);

  const unlocked = state.status === "unlocked";
  useEffect(() => {
    if (!unlocked) return;
    const autoLock = createAutoLock({
      idleMs: prefs.autoLockMinutes * 60_000,
      lockOnHide: prefs.lockOnHide,
      hideGraceMs: prefs.hideGraceSeconds * 1000,
      onLock: (reason) => controller.lock(reason),
    });
    return () => autoLock.dispose();
  }, [controller, unlocked, prefs.autoLockMinutes, prefs.lockOnHide, prefs.hideGraceSeconds]);

  const userId = state.userId;
  useEffect(() => {
    if (!unlocked || !userId) return;
    return watchKeyring({
      check: () => void controller.verifyKeyring(),
      subscribeRemote: repo ? undefined : (onChange) => subscribeKeyringChanges(createClient(), userId, onChange),
    });
  }, [controller, unlocked, userId, repo]);

  useEffect(() => {
    const onOnline = () => void controller.refresh();
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [controller]);

  const value = useMemo<VaultSession>(
    () => ({
      ...state,
      getVaultKey: controller.getVaultKey,
      deriveSubkey: controller.deriveSubkey,
      setup: controller.setup,
      unlock: controller.unlock,
      unlockWithRecovery: controller.unlockWithRecovery,
      changeMasterPassword: controller.changeMasterPassword,
      regenerateRecoveryKey: controller.regenerateRecoveryKey,
      lock: () => controller.lock("manual"),
      lockAndWipe: controller.lockAndWipe,
      verifyKeyring: controller.verifyKeyring,
      retry: controller.refresh,
      onLock: controller.onLock,
      autoLockMinutes: prefs.autoLockMinutes,
      setAutoLockMinutes,
      lockOnHide: prefs.lockOnHide,
      setLockOnHide,
      hideGraceSeconds: prefs.hideGraceSeconds,
      setHideGraceSeconds,
    }),
    [controller, state, prefs],
  );

  return <VaultSessionContext value={value}>{children}</VaultSessionContext>;
}

export function useVaultSession(): VaultSession {
  const session = use(VaultSessionContext);
  if (!session) throw new Error("useVaultSession must be used inside VaultSessionProvider");
  return session;
}
