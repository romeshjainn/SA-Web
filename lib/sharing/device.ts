const BROWSERS: [RegExp, string][] = [
  [/\bEdg(?:e|A|iOS)?\//, "Edge"],
  [/\b(?:OPR|Opera)\//, "Opera"],
  [/\bSamsungBrowser\//, "Samsung Internet"],
  [/\bFirefox\/|\bFxiOS\//, "Firefox"],
  [/\bChrome\/|\bCriOS\/|\bChromium\//, "Chrome"],
  [/\bVersion\/[\d.]+.*\bSafari\//, "Safari"],
];

const SYSTEMS: [RegExp, string][] = [
  [/\biPad\b/, "iPadOS"],
  [/\biPhone\b|\biPod\b/, "iOS"],
  [/\bAndroid\b/, "Android"],
  [/\bCrOS\b/, "ChromeOS"],
  [/\bWindows\b/, "Windows"],
  [/\bMac OS X\b|\bMacintosh\b/, "macOS"],
  [/\bLinux\b/, "Linux"],
];

const BOT = /bot|crawler|spider|preview|curl|wget|python|httpclient|okhttp/i;

export function coarseDevice(userAgent: string | null | undefined): string {
  if (!userAgent) return "Unknown device";
  const ua = userAgent.slice(0, 512);
  if (BOT.test(ua)) return "Automated client";
  const browser = BROWSERS.find(([pattern]) => pattern.test(ua))?.[1];
  const system = SYSTEMS.find(([pattern]) => pattern.test(ua))?.[1];
  if (browser && system) return `${browser} on ${system}`;
  return browser ?? system ?? "Unknown device";
}

export type DeviceKind = "phone" | "tablet" | "desktop" | "unknown";

export function deviceKind(label: string | null | undefined): DeviceKind {
  if (!label) return "unknown";
  if (/\biPadOS\b/.test(label)) return "tablet";
  if (/\b(?:iOS|Android)\b/.test(label)) return "phone";
  if (/\b(?:Windows|macOS|Linux|ChromeOS)\b/.test(label)) return "desktop";
  return "unknown";
}
