import type { Metadata } from "next";
import { SettingsHeader, SettingsSection } from "@/features/settings/ui/parts";
import { DisplayPanel, RegionPanel, ThemePanel } from "@/features/settings/ui/PreferencePanels";

export const metadata: Metadata = { title: "Appearance" };

export default function AppearancePage() {
  return (
    <>
      <SettingsHeader title="Appearance" />
      <SettingsSection id="theme" title="Theme">
        <ThemePanel />
      </SettingsSection>
      <SettingsSection id="display" title="Display">
        <DisplayPanel />
      </SettingsSection>
      <SettingsSection id="region" title="Currency and region">
        <RegionPanel />
      </SettingsSection>
    </>
  );
}
