import { BellRing, CloudOff, DatabaseBackup, Info, LockKeyhole, SlidersHorizontal, SunMoon, UserRound } from "lucide-react";
import type { SettingsSectionMeta } from "@/lib/types";

export const settingsGroups = ["Account", "Preferences", "Data"];

export const settingsSections: SettingsSectionMeta[] = [
  { id: "profile", label: "Profile", description: "Your personal details.", icon: UserRound, tint: "text-primary", group: "Account" },
  { id: "security", label: "Security", description: "Master password, auto-lock, sessions, devices and account.", icon: LockKeyhole, tint: "text-cat-bank", group: "Account" },
  { id: "vault", label: "Vault preferences", description: "Privacy mode.", icon: SlidersHorizontal, tint: "text-cat-identity", group: "Preferences" },
  { id: "reminders", label: "Reminders", description: "Credit card payment reminders.", icon: BellRing, tint: "text-cat-vehicle", group: "Preferences" },
  { id: "appearance", label: "Appearance", description: "Light, dark or match your device.", icon: SunMoon, tint: "text-cat-card", group: "Preferences" },
  { id: "data", label: "Data & backup", description: "Encrypted backups, restore and storage.", icon: DatabaseBackup, tint: "text-cat-contact", group: "Data" },
  { id: "offline", label: "Offline", description: "Use Vault on this device without a connection.", icon: CloudOff, tint: "text-cat-vehicle", group: "Data" },
  { id: "about", label: "About", description: "Version, updates and credits.", icon: Info, tint: "text-cat-password", group: "Data" },
];

export function findSettingsSection(id: string) {
  return settingsSections.find((section) => section.id === id);
}
