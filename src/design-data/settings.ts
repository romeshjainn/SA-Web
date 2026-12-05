/* Synthetic, design-only data for the settings screens (ADR-0006). Delete by Phase 21. */

export interface SettingsNavItem {
  href: string;
  label: string;
  description: string;
}

export interface SettingsNavGroup {
  title: string;
  items: SettingsNavItem[];
}

export const SETTINGS_NAV: SettingsNavGroup[] = [
  {
    title: "Vault",
    items: [
      { href: "/settings/security", label: "Security", description: "Master password, recovery key, locking, sessions" },
      { href: "/settings/passkeys", label: "Passkeys", description: "Unlock with your device's screen lock" },
      { href: "/settings/autofill", label: "Autofill and browser", description: "What your browser can and can't do" },
    ],
  },
  {
    title: "Data",
    items: [
      { href: "/settings/sharing", label: "Sharing", description: "Share links and trusted contacts" },
      { href: "/settings/backup", label: "Backup and restore", description: "Encrypted exports and restores" },
      { href: "/settings/sync", label: "Sync", description: "Status, pending changes, conflicts, local data" },
    ],
  },
  {
    title: "Preferences",
    items: [
      { href: "/settings/appearance", label: "Appearance", description: "Theme, density, motion, currency" },
      { href: "/settings/notifications", label: "Notifications", description: "Reminders and alerts" },
    ],
  },
  {
    title: "Personal Vault",
    items: [
      { href: "/settings/about", label: "About", description: "Version, licences, privacy, limitations" },
      { href: "/settings/states", label: "UI states", description: "Every global state, for review" },
    ],
  },
];

export type DeviceKind = "desktop" | "phone" | "tablet";

export interface SessionRecord {
  id: string;
  browser: string;
  os: string;
  kind: DeviceKind;
  signedIn: string;
  lastActive: string;
  current?: boolean;
}

export const SESSIONS: SessionRecord[] = [
  { id: "s1", browser: "Firefox", os: "Windows 11", kind: "desktop", signedIn: "3 Nov 2026", lastActive: "Active now", current: true },
  { id: "s2", browser: "Chrome", os: "Android 15", kind: "phone", signedIn: "28 Oct 2026", lastActive: "2 hours ago" },
  { id: "s3", browser: "Safari", os: "iPadOS 19", kind: "tablet", signedIn: "12 Oct 2026", lastActive: "Yesterday" },
  { id: "s4", browser: "Edge", os: "Windows 11", kind: "desktop", signedIn: "2 Sep 2026", lastActive: "6 days ago" },
  { id: "s5", browser: "Safari", os: "iOS 19", kind: "phone", signedIn: "19 Aug 2026", lastActive: "3 weeks ago" },
];

export const SECURITY_SUMMARY = {
  passwordChanged: "14 Feb 2026",
  recoveryKeyCreated: "12 Mar 2026",
  recoveryKeySample: "7HQ4-K9WX-M2RT-PZ8C-3NVB-E6YD",
};

export interface PasskeyRecord {
  id: string;
  name: string;
  created: string;
  lastUsed: string;
  unlock: boolean;
  synced: boolean;
}

export const PASSKEYS: PasskeyRecord[] = [
  { id: "p1", name: "Work laptop", created: "12 Jan 2026", lastUsed: "Today", unlock: true, synced: false },
  { id: "p2", name: "Phone", created: "3 Mar 2026", lastUsed: "2 days ago", unlock: true, synced: true },
  { id: "p3", name: "Security key (USB)", created: "20 Jun 2026", lastUsed: "4 months ago", unlock: false, synced: false },
];

export type CapabilityStatus = "supported" | "partial" | "unsupported" | "not-built";

export interface Capability {
  id: string;
  name: string;
  status: CapabilityStatus;
  note: string;
}

export const CAPABILITIES: Capability[] = [
  { id: "copy", name: "Copy and paste", status: "supported", note: "One tap to copy. The clipboard clears after the time you set in Security." },
  { id: "passkey", name: "Unlock with a passkey", status: "supported", note: "Needs a browser with the WebAuthn PRF extension. Hidden where it isn't available." },
  { id: "own-form", name: "Browser saves your vault sign-in", status: "supported", note: "Our sign-in form uses standard autocomplete markup, so your browser can offer to save it." },
  { id: "install", name: "Install as an app", status: "supported", note: "Chrome, Edge and Safari on most devices. On iPhone use Share, then Add to Home Screen." },
  { id: "share", name: "Share text or files into the vault", status: "partial", note: "Works when installed on Android. Not available on iPhone or desktop Safari." },
  { id: "badge", name: "Reminder count on the app icon", status: "partial", note: "Installed app on desktop Chrome and Edge only." },
  { id: "autofill", name: "Fill passwords on other websites", status: "unsupported", note: "Browsers don't let a web app act as a system autofill provider." },
  { id: "extension", name: "Browser extension", status: "not-built", note: "Not built. It would need its own security review first." },
];

export interface NotificationPref {
  id: string;
  label: string;
  description: string;
  defaultOn: boolean;
}

export const NOTIFICATION_GROUPS: { title: string; prefs: NotificationPref[] }[] = [
  {
    title: "Reminders",
    prefs: [
      { id: "expiry", label: "Expiring documents and cards", description: "Passports, licences, cards and policies." , defaultOn: true },
      { id: "renewals", label: "Renewals and due dates", description: "Card dues, insurance, vehicle papers.", defaultOn: true },
      { id: "backup", label: "Backup reminders", description: "When your last backup is more than 30 days old.", defaultOn: true },
    ],
  },
  {
    title: "Security",
    prefs: [
      { id: "new-session", label: "New sign-in", description: "When your account is used on a new device.", defaultOn: true },
      { id: "share-opened", label: "Share link opened", description: "When someone opens a link you shared.", defaultOn: false },
      { id: "weak", label: "Weak or reused passwords", description: "A weekly note, only if something changed.", defaultOn: false },
    ],
  },
];

export const LICENCES: { name: string; licence: string }[] = [
  { name: "Next.js", licence: "MIT" },
  { name: "React", licence: "MIT" },
  { name: "Tailwind CSS", licence: "MIT" },
  { name: "Fraunces", licence: "SIL Open Font License 1.1" },
  { name: "Instrument Sans", licence: "SIL Open Font License 1.1" },
  { name: "JetBrains Mono", licence: "SIL Open Font License 1.1" },
  { name: "argon2 (WASM)", licence: "MIT / Apache-2.0" },
  { name: "Supabase JS", licence: "MIT" },
];

export const APP_VERSION = { version: "0.9.0-design", build: "2026.11.26", channel: "Design preview" };
