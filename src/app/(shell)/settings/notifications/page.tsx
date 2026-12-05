import type { Metadata } from "next";
import { SettingsHeader, SettingsSection } from "@/features/settings/ui/parts";
import { DeliveryPanel, NotificationsPanel } from "@/features/settings/ui/PreferencePanels";

export const metadata: Metadata = { title: "Notifications" };

export default function NotificationsPage() {
  return (
    <>
      <SettingsHeader title="Notifications" />
      <SettingsSection id="delivery" title="Delivery">
        <DeliveryPanel />
      </SettingsSection>
      <SettingsSection id="topics" title="Notify me about">
        <NotificationsPanel />
      </SettingsSection>
    </>
  );
}
