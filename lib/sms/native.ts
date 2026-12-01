import type { SmsPage, SmsPermission, SmsReader } from "@/lib/sms/types";

type PermissionResult = { sms: "granted" | "denied" | "prompt" | "prompt-with-rationale" };

type SmsReaderPlugin = {
  checkPermissions(): Promise<PermissionResult>;
  requestPermissions(): Promise<PermissionResult>;
  openSettings(): Promise<void>;
  readMessages(range: { since: number; until: number; limit: number }): Promise<SmsPage>;
};

type CapacitorWindow = Window & { Capacitor?: { isNativePlatform?: () => boolean; getPlatform?: () => string } };

export function isNativeAndroid() {
  if (typeof window === "undefined") return false;
  const { Capacitor } = window as CapacitorWindow;
  return Capacitor?.isNativePlatform?.() === true && Capacitor.getPlatform?.() === "android";
}

const toPermission = ({ sms }: PermissionResult): SmsPermission => (sms === "granted" || sms === "denied" ? sms : "prompt");

let reader: Promise<SmsReader> | null = null;

export function loadSmsReader(): Promise<SmsReader> {
  if (!reader) {
    reader = import("@capacitor/core").then(({ registerPlugin }) => {
      const plugin = registerPlugin<SmsReaderPlugin>("SmsReader");
      return {
        checkPermission: async () => toPermission(await plugin.checkPermissions()),
        requestPermission: async () => toPermission(await plugin.requestPermissions()),
        openSettings: () => plugin.openSettings(),
        read: (range) => plugin.readMessages(range),
      };
    });
    reader.catch(() => {
      reader = null;
    });
  }
  return reader;
}
