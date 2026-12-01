"use client";

import { useSyncExternalStore } from "react";
import { getReminderPermission, remindersSupported, subscribeReminderPermission } from "@/lib/reminders/native";

const subscribeNever = () => () => undefined;

export function useReminderPermission() {
  const supported = useSyncExternalStore(subscribeNever, remindersSupported, () => false);
  const permission = useSyncExternalStore(subscribeReminderPermission, getReminderPermission, () => null);
  return { supported, permission };
}
