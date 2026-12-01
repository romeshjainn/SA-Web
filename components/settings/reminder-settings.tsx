"use client";

import { useEffect } from "react";
import { cn } from "@/lib/utils";
import type { CardReminderSettings } from "@/lib/types";
import { openNotificationSettings, refreshReminderPermission, requestReminderPermission } from "@/lib/reminders/native";
import { REMINDER_DAYS, REMINDER_HOURS, readCardReminders, reminderDayLabel, reminderHourLabel } from "@/lib/reminders/settings";
import { useReminderPermission } from "@/lib/reminders/use-reminder-permission";
import { useVault } from "@/lib/vault-store";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { SettingRow } from "@/components/settings/setting-row";
import { SettingsGroup } from "@/components/settings/settings-group";

function PermissionRow() {
  const { supported, permission } = useReminderPermission();

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") void refreshReminderPermission().catch(() => undefined);
    };
    refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, []);

  if (!supported) {
    return <SettingRow label="Notifications" description="Reminders are delivered by the Vault Android app. Choices you make here apply there." />;
  }
  if (permission === "granted") return <SettingRow label="Notifications" description="Allowed on this device." />;
  if (permission === "denied") {
    return (
      <SettingRow label="Notifications are off" description="Allow notifications for Vault in Android settings to get reminders.">
        <Button variant="outline" className="h-11 px-3 md:h-9" onClick={() => void openNotificationSettings().catch(() => undefined)}>
          Open settings
        </Button>
      </SettingRow>
    );
  }
  return (
    <SettingRow label="Notifications" description="Vault needs permission to remind you on this device.">
      <Button className="h-11 px-3 md:h-9" onClick={() => void requestReminderPermission().catch(() => undefined)}>
        Allow
      </Button>
    </SettingRow>
  );
}

export function ReminderSettings() {
  const { preferences, actions } = useVault();
  const settings = readCardReminders(preferences.cardReminders);
  const update = (patch: Partial<CardReminderSettings>) => actions.setPreference("cardReminders", { ...settings, ...patch });

  return (
    <SettingsGroup title="Credit card bills" description="Reminders stop as soon as a bill is marked paid.">
      <SettingRow label="Payment reminders" description="Amounts stay out of notifications while privacy mode is on.">
        <Switch aria-label="Payment reminders" checked={settings.enabled} onCheckedChange={(enabled) => update({ enabled })} />
      </SettingRow>
      {settings.enabled && (
        <>
          <PermissionRow />
          <div className="space-y-2 px-4 py-3.5 md:px-5">
            <p id="reminder-days" className="text-sm font-medium">
              Remind me
            </p>
            <div role="group" aria-labelledby="reminder-days" className="flex flex-wrap gap-2">
              {REMINDER_DAYS.map((day) => {
                const selected = settings.days.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => update({ days: REMINDER_DAYS.filter((item) => (item === day ? !selected : settings.days.includes(item))) })}
                    className={cn(
                      "inline-flex min-h-11 items-center rounded-lg border px-3 text-sm outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring md:min-h-8",
                      selected ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground"
                    )}
                  >
                    {reminderDayLabel(day)}
                  </button>
                );
              })}
            </div>
            {settings.days.length === 0 && <p className="text-xs text-warning">Choose at least one day to get reminders.</p>}
            <p className="text-xs text-muted-foreground">Cards on autopay get one reminder to keep the balance ready.</p>
          </div>
          <SettingRow label="Time" description="Android may deliver a little later to save battery.">
            <Select value={String(settings.hour)} onValueChange={(hour) => update({ hour: Number(hour) })}>
              <SelectTrigger aria-label="Reminder time" className="h-11! w-32 md:h-9!">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {REMINDER_HOURS.map((hour) => (
                  <SelectItem key={hour} value={String(hour)}>
                    {reminderHourLabel(hour)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </SettingRow>
        </>
      )}
    </SettingsGroup>
  );
}
