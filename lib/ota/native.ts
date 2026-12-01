import { isNativeAndroid } from "@/lib/sms/native";

export type NativeInfo = {
  version: string;
  build: number;
  nativeApi: number;
  builtAt: string;
};

type AppInfoPlugin = {
  getInfo(): Promise<{ version: string; build: number; nativeApi: number; builtAt: number }>;
};

export const LEGACY_NATIVE_API = 1;

export async function getNativeInfo(): Promise<NativeInfo | null> {
  if (!isNativeAndroid()) return null;
  try {
    const { Capacitor, registerPlugin } = await import("@capacitor/core");
    if (!Capacitor.isPluginAvailable("AppInfo")) return null;
    const info = await registerPlugin<AppInfoPlugin>("AppInfo").getInfo();
    return { version: info.version, build: info.build, nativeApi: info.nativeApi, builtAt: new Date(info.builtAt).toISOString() };
  } catch {
    return null;
  }
}
