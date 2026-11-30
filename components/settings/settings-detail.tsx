import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SettingsSectionMeta } from "@/lib/types";
import { appVersion } from "@/lib/security/version";
import { Button } from "@/components/ui/button";
import { DataSettings } from "@/components/settings/data-settings";
import { OfflineSettings } from "@/components/settings/offline-settings";
import { ProfileDetails } from "@/components/settings/profile-details";
import { SettingRow } from "@/components/settings/setting-row";
import { SecuritySettings } from "@/components/settings/security-settings";
import { SettingsGroup } from "@/components/settings/settings-group";
import { ThemePicker } from "@/components/settings/theme-picker";
import { VaultPreferences } from "@/components/settings/vault-preferences";

const mono = "font-mono text-sm text-muted-foreground tabular-nums";

const credits = [
  { name: "Next.js", role: "Framework" },
  { name: "Supabase", role: "Database & auth" },
  { name: "shadcn/ui", role: "Components" },
  { name: "Lucide", role: "Icons" },
  { name: "Geist", role: "Typeface" },
  { name: "hash-wasm", role: "Argon2id" },
];

function buildCommit() {
  const sha = process.env.VERCEL_GIT_COMMIT_SHA;
  return sha && /^[0-9a-f]{7,40}$/i.test(sha) ? sha.slice(0, 7) : null;
}

function renderContent(id: string) {
  switch (id) {
    case "profile":
      return <ProfileDetails />;
    case "security":
      return <SecuritySettings />;
    case "vault":
      return <VaultPreferences />;
    case "appearance":
      return (
        <SettingsGroup title="Theme" description="Choose a look, or follow your device setting.">
          <ThemePicker />
        </SettingsGroup>
      );
    case "data":
      return <DataSettings />;
    case "offline":
      return <OfflineSettings />;
    case "about": {
      const commit = buildCommit();
      return (
        <>
          <SettingsGroup title="Vault" description="Your personal digital vault, encrypted on your devices.">
            <SettingRow label="Version">
              <span className={mono}>{appVersion()}</span>
            </SettingRow>
            <SettingRow label="Build" description={commit ? undefined : "Not built from a tracked commit."}>
              <span className={mono}>{commit ?? "Local build"}</span>
            </SettingRow>
            <SettingRow label="Encryption" description="Argon2id key derivation, AES-256-GCM for every item and file.">
              <span className={mono}>v1</span>
            </SettingRow>
          </SettingsGroup>
          <SettingsGroup title="Built with">
            <ul className="flex flex-wrap gap-1.5 px-4 py-4 md:px-5">
              {credits.map((credit) => (
                <li key={credit.name} className="rounded-md border bg-subtle px-2 py-1 text-xs">
                  <span className="font-medium">{credit.name}</span>{" "}
                  <span className="text-muted-foreground">· {credit.role}</span>
                </li>
              ))}
            </ul>
          </SettingsGroup>
        </>
      );
    }
    default:
      return null;
  }
}

type SettingsDetailProps = {
  section: SettingsSectionMeta;
  className?: string;
};

export function SettingsDetail({ section, className }: SettingsDetailProps) {
  const Icon = section.icon;

  return (
    <div className={cn("space-y-3 md:space-y-4", className)}>
      <header className="flex items-start gap-2 lg:items-center lg:gap-3.5">
        <Button
          asChild
          variant="ghost"
          size="icon"
          className="-mt-2 -ml-2.5 size-11 shrink-0 text-muted-foreground hover:text-foreground lg:hidden"
        >
          <Link href="/settings" aria-label="Back to settings">
            <ArrowLeft className="size-5" aria-hidden />
          </Link>
        </Button>
        <span
          className={cn("hidden size-10 shrink-0 items-center justify-center rounded-xl bg-current/10 lg:flex", section.tint)}
        >
          <Icon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0">
          <h2 className="truncate text-xl font-semibold tracking-tight md:text-2xl">{section.label}</h2>
          <p className="truncate text-sm text-muted-foreground">{section.description}</p>
        </div>
      </header>
      {renderContent(section.id)}
    </div>
  );
}
