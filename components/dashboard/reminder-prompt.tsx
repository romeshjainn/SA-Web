"use client";

import { BellRing } from "lucide-react";
import { toast } from "sonner";
import { requestReminderPermission } from "@/lib/reminders/native";
import { readCardReminders } from "@/lib/reminders/settings";
import { useReminderPermission } from "@/lib/reminders/use-reminder-permission";
import { useVault } from "@/lib/vault-store";
import { Button } from "@/components/ui/button";

export function ReminderPrompt() {
  const { preferences } = useVault();
  const { permission } = useReminderPermission();

  if (permission !== "prompt" || !readCardReminders(preferences.cardReminders).enabled) return null;

  async function turnOn() {
    const result = await requestReminderPermission().catch(() => null);
    if (result === "granted") toast.success("Payment reminders are on");
    else toast("Reminders are off", { description: "You can turn them on later in Settings, Reminders." });
  }

  return (
    <div className="flex items-center gap-3 rounded-xl border bg-subtle px-4 py-2">
      <BellRing className="size-4 shrink-0 text-primary" aria-hidden />
      <p className="min-w-0 flex-1 text-xs text-muted-foreground">Get reminded before bills are due</p>
      <Button variant="outline" size="sm" className="h-11 px-3 md:h-8" onClick={turnOn}>
        Turn on
      </Button>
    </div>
  );
}
