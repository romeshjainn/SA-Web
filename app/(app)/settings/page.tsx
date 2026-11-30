import type { Metadata } from "next";
import { settingsSections } from "@/components/settings/settings-sections";
import { SettingsDetail } from "@/components/settings/settings-detail";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <div className="hidden lg:block">
      <SettingsDetail section={settingsSections[0]} />
    </div>
  );
}
