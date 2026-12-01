"use client";

import { useEffect } from "react";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { OTA_SHELL_URLS } from "@/lib/ota/shell-urls";
import { checkForUpdate, restartToUpdate, type UpdateStatus } from "@/lib/ota/updater";
import { useUpdates } from "@/lib/ota/use-updates";
import { useOnlineStatus } from "@/lib/pwa/use-online-status";
import type { OtaBuild } from "@/lib/pwa/sw-rules";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SettingRow } from "@/components/settings/setting-row";
import { SettingsGroup } from "@/components/settings/settings-group";

const mono = "font-mono text-sm text-muted-foreground tabular-nums";

export function formatUpdatedAt(iso: string | null): string {
  if (!iso || !Number.isFinite(Date.parse(iso))) return "Not available";
  return formatDateTime(iso);
}

const STATUS: Record<UpdateStatus, { label: string; description?: string; tone: string }> = {
  unknown: { label: "Not checked", tone: "text-muted-foreground" },
  checking: { label: "Checking…", tone: "text-muted-foreground" },
  current: { label: "Up to date", tone: "text-success" },
  available: { label: "Update available", tone: "text-primary" },
  updating: { label: "Updating", description: "Downloading in the background.", tone: "text-primary" },
  installing: { label: "Updating", description: "Finishing the installation.", tone: "text-primary" },
  ready: { label: "Update ready", description: "It installs the next time you open Vault.", tone: "text-primary" },
  "rolled-back": { label: "Update failed", description: "Vault went back to the last working version.", tone: "text-destructive" },
  incompatible: { label: "New app needed", description: "This update needs a newer Android app.", tone: "text-destructive" },
  "download-failed": { label: "Update available", description: "The download didn't finish. Vault tries again later.", tone: "text-primary" },
  failed: { label: "Couldn't check", description: "Try again in a moment.", tone: "text-muted-foreground" },
};

function buildLabel(build: OtaBuild | null) {
  if (!build) return "Development";
  return `${build.version} (${build.commit || "local"})`;
}

export function AppUpdate() {
  const updates = useUpdates();
  const online = useOnlineStatus();

  useEffect(() => {
    void checkForUpdate(OTA_SHELL_URLS);
  }, []);

  if (!updates) {
    return (
      <SettingsGroup title="Version">
        {["App version", "Last updated", "Update status"].map((label) => (
          <SettingRow key={label} label={label}>
            <Skeleton className="h-4 w-28" />
          </SettingRow>
        ))}
      </SettingsGroup>
    );
  }

  const { status, isNative, native, installed, lastUpdated } = updates;
  const offline = !online && (status === "unknown" || status === "failed" || status === "checking");
  const state = offline ? { label: "Offline", description: "Vault checks again when you reconnect.", tone: "text-muted-foreground" } : STATUS[status];
  const canRestart = status === "ready" || (!isNative && status === "available");
  const busy = status === "checking" || status === "updating" || status === "installing";

  return (
    <SettingsGroup title="Version">
      {isNative && (
        <SettingRow label="App version">
          <span className={mono}>{native ? `${native.version} (${native.build})` : "Android app"}</span>
        </SettingRow>
      )}
      <SettingRow label={isNative ? "Installed update" : "App version"}>
        <span className={mono}>{buildLabel(installed)}</span>
      </SettingRow>
      <SettingRow label="Last updated">
        {lastUpdated ? (
          <time dateTime={lastUpdated} className={mono}>
            {formatUpdatedAt(lastUpdated)}
          </time>
        ) : (
          <span className={mono}>{formatUpdatedAt(null)}</span>
        )}
      </SettingRow>
      <SettingRow label="Update status" description={state.description}>
        <span role="status" className={cn("text-sm font-medium", state.tone)}>
          {state.label}
        </span>
        {canRestart ? (
          <Button variant="outline" className="h-11 md:h-8" onClick={() => void restartToUpdate()}>
            {isNative ? "Restart" : "Reload"}
          </Button>
        ) : (
          <Button
            variant="ghost"
            className="h-11 md:h-8"
            disabled={!online || busy || !installed}
            onClick={() => void checkForUpdate(OTA_SHELL_URLS, { force: true })}
          >
            Check
          </Button>
        )}
      </SettingRow>
    </SettingsGroup>
  );
}
