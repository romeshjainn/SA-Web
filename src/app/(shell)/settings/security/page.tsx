import type { Metadata } from "next";
import { Skeleton } from "@/design-system/primitives";
import { ErrorState } from "@/design-system/states";
import { SettingsHeader, SettingsSection, readViewState, type SearchParams } from "@/features/settings/ui/parts";
import {
  DeleteAccountPanel,
  LockingPanel,
  MasterPasswordPanel,
  RecoveryKeyPanel,
  SessionsEmpty,
  SessionsPanel,
} from "@/features/settings/ui/SecurityPanels";

export const metadata: Metadata = { title: "Security" };

export default async function SecurityPage({ searchParams }: { searchParams: SearchParams }) {
  const view = readViewState((await searchParams).state);
  return (
    <>
      <SettingsHeader title="Security" />

      <SettingsSection id="password" title="Master password">
        <MasterPasswordPanel />
      </SettingsSection>

      <SettingsSection id="recovery" title="Recovery key">
        <RecoveryKeyPanel />
      </SettingsSection>

      <SettingsSection id="locking" title="Locking and privacy">
        <LockingPanel />
      </SettingsSection>

      <SettingsSection id="sessions" title="Signed-in sessions">
        {view === "loading" ? (
          <div aria-busy="true" className="flex flex-col gap-3 rounded-lg border border-border bg-raised p-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton shape="circle" className="size-8" />
                <div className="flex flex-1 flex-col gap-2">
                  <Skeleton className="w-1/2" />
                  <Skeleton className="w-1/3" />
                </div>
              </div>
            ))}
            <span className="sr-only">Loading sessions…</span>
          </div>
        ) : view === "error" ? (
          <ErrorState title="Couldn't load sessions" message="Check your connection and try again." level={3} />
        ) : view === "empty" ? (
          <SessionsEmpty />
        ) : (
          <SessionsPanel />
        )}
      </SettingsSection>

      <SettingsSection id="danger" title="Danger zone" tone="danger">
        <DeleteAccountPanel />
      </SettingsSection>
    </>
  );
}
