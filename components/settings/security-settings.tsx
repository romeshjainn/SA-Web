"use client";

import { useState } from "react";
import { Trash2, UserRoundKey } from "lucide-react";
import { useVaultSession } from "@/lib/vault/session-provider";
import { Button } from "@/components/ui/button";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { ChangeAccountPasswordDialog } from "@/components/account/change-account-password-dialog";
import { DeleteAccountDialog } from "@/components/account/delete-account-dialog";
import { DevicesList } from "@/components/account/devices-list";
import { SecurityActivity } from "@/components/account/security-activity";
import { SessionsPanel } from "@/components/account/sessions-panel";
import { useSecurityOverview } from "@/components/account/use-security-overview";
import { MasterPasswordSection } from "@/components/settings/master-password-section";
import { SettingRow } from "@/components/settings/setting-row";
import { SettingsGroup } from "@/components/settings/settings-group";
import { useSyncEngine } from "@/components/settings/use-sync-engine";

type Overlay = "account" | "delete";

function SessionsAndActivity({ userId, engine, lock }: { userId: string; engine: ReturnType<typeof useSyncEngine>; lock: () => void }) {
  const { state, refresh, retry, refreshing } = useSecurityOverview();
  return (
    <>
      <SettingsGroup title="Sessions & devices" description="Everywhere your account is signed in. Sign out anything you don't recognise.">
        <SessionsPanel overview={state} refreshing={refreshing} onRefresh={refresh} onRetry={retry} userId={userId} engine={engine} lock={lock} />
      </SettingsGroup>
      <SettingsGroup title="Devices" description="Browsers that opened Vault with your account.">
        <DevicesList userId={userId} />
      </SettingsGroup>
      <SettingsGroup title="Recent security activity" description="The last 20 sign-ins, sign-outs and security changes. Locations are approximate.">
        <SecurityActivity overview={state} onRetry={retry} />
      </SettingsGroup>
    </>
  );
}

export function SecuritySettings() {
  const session = useVaultSession();
  const engine = useSyncEngine();
  const [overlay, setOverlay] = useState<Overlay | null>(null);
  const close = (open: boolean) => !open && setOverlay(null);
  const lockAndWipe = () => void session.lockAndWipe().catch(() => undefined);

  return (
    <>
      <MasterPasswordSection />

      <SettingsGroup title="Account" description="Your account password signs you in. It's separate from your master password.">
        <SettingRow label="Account password" description="Changing it signs you out everywhere, including this device.">
          <Button variant="outline" className="h-10 gap-1.5 md:h-8" disabled={!session.userId} onClick={() => setOverlay("account")}>
            <UserRoundKey aria-hidden />
            Change
          </Button>
        </SettingRow>
        <SettingRow label="Sign out" description="Locks Vault and signs you out on this device only.">
          <SignOutButton engine={engine} />
        </SettingRow>
      </SettingsGroup>

      {session.userId && <SessionsAndActivity userId={session.userId} engine={engine} lock={lockAndWipe} />}

      <SettingsGroup title="Danger zone" tone="destructive">
        <SettingRow label="Delete account" description="Permanently delete your account, vault, files and share links.">
          <Button variant="destructive" className="h-10 gap-1.5 md:h-8" disabled={!session.userId} onClick={() => setOverlay("delete")}>
            <Trash2 aria-hidden />
            Delete account
          </Button>
        </SettingRow>
      </SettingsGroup>

      <ChangeAccountPasswordDialog
        open={overlay === "account"}
        onOpenChange={close}
        userId={session.userId ?? null}
        engine={engine}
        lock={lockAndWipe}
      />
      {session.userId && (
        <DeleteAccountDialog open={overlay === "delete"} onOpenChange={close} userId={session.userId} engine={engine} lock={lockAndWipe} />
      )}
    </>
  );
}
