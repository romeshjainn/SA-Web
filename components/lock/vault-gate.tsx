"use client";

import { useEffect, useState } from "react";
import { useVaultSession, VaultSessionProvider } from "@/lib/vault/session-provider";
import { LockScreen } from "@/components/lock/lock-screen";
import { LockShell } from "@/components/lock/lock-shell";
import { RecoveryKeyStep } from "@/components/lock/recovery-key-step";
import { RecoveryUnlock } from "@/components/lock/recovery-unlock";
import { SetupMasterPassword } from "@/components/lock/setup-master-password";
import { VaultLoading } from "@/components/lock/vault-loading";
import { VaultUnavailable } from "@/components/lock/vault-unavailable";
import { SessionWatchdog } from "@/components/auth/session-watchdog";

type PendingRecoveryKey = { key: string | null; reason: "setup" | "recovery" };

type VaultGateProps = {
  userId?: string;
  children: React.ReactNode;
};

export function VaultGate({ userId, children }: VaultGateProps) {
  return (
    <VaultSessionProvider userId={userId}>
      <VaultGateContent>{children}</VaultGateContent>
    </VaultSessionProvider>
  );
}

function VaultGateContent({ children }: { children: React.ReactNode }) {
  const session = useVaultSession();
  const { onLock } = session;
  const [pending, setPending] = useState<PendingRecoveryKey | null>(null);
  const [mode, setMode] = useState<"password" | "recovery">("password");

  useEffect(
    () =>
      onLock(() => {
        setPending(null);
        setMode("password");
      }),
    [onLock],
  );

  if (session.status === "unlocked" && !pending) return children;

  let screen: React.ReactNode;
  const expect = (reason: PendingRecoveryKey["reason"]) => ({
    onStart: () => setPending({ key: null, reason }),
    onFailed: () => setPending(null),
  });

  if (session.status === "unlocked" && pending) {
    screen =
      pending.key === null ? (
        <VaultLoading />
      ) : (
        <RecoveryKeyStep recoveryKey={pending.key} reason={pending.reason} onDone={() => setPending(null)} />
      );
  } else if (session.status === "needs-setup") {
    screen = <SetupMasterPassword {...expect("setup")} onCreated={(key) => setPending({ key, reason: "setup" })} />;
  } else if (session.status === "locked") {
    screen =
      mode === "recovery" ? (
        <RecoveryUnlock
          {...expect("recovery")}
          onBack={() => setMode("password")}
          onRecovered={(key) => {
            setPending({ key, reason: "recovery" });
            setMode("password");
          }}
        />
      ) : (
        <LockScreen onForgot={() => setMode("recovery")} />
      );
  } else if (session.loadError) {
    screen = <VaultUnavailable error={session.loadError} onRetry={session.retry} />;
  } else {
    screen = <VaultLoading />;
  }

  return (
    <LockShell>
      {session.userId && <SessionWatchdog />}
      {screen}
    </LockShell>
  );
}
