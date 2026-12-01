"use client";

import { BellOff } from "lucide-react";
import { toast } from "sonner";
import { openNotificationSettings, requestReminderPermission } from "@/lib/reminders/native";
import { useReminderPermission } from "@/lib/reminders/use-reminder-permission";
import { Button } from "@/components/ui/button";

export function NotificationNotice() {
  const { supported, permission } = useReminderPermission();
  if (!supported || permission === null || permission === "granted") return null;
  const denied = permission === "denied";

  function act() {
    const action: Promise<unknown> = denied ? openNotificationSettings() : requestReminderPermission();
    action.catch(() => toast.error("Couldn't open notification settings"));
  }

  return (
    <div role="status" className="flex flex-wrap items-center gap-3 rounded-xl border bg-subtle px-4 py-3">
      <BellOff className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      <p className="min-w-0 flex-1 basis-48 text-sm text-muted-foreground">
        {denied ? "Notifications are off for Vault. Your dates still show here." : "Allow notifications to be reminded when Vault is closed."}
      </p>
      <Button variant="outline" className="h-11 bg-card px-3 md:h-9" onClick={act}>
        {denied ? "Open settings" : "Allow"}
      </Button>
    </div>
  );
}
