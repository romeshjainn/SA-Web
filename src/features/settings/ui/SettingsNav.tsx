"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import {
  ArchiveIcon,
  BellIcon,
  ChevronRightIcon,
  InfoIcon,
  KeyIcon,
  LinkIcon,
  MonitorIcon,
  RefreshIcon,
  ShieldIcon,
  SunIcon,
} from "@/design-system/icons";
import { useTheme } from "@/design-system/theme";
import { cx } from "@/design-system/utils/cx";
import { APP_VERSION, PASSKEYS, SETTINGS_NAV } from "@/design-data/settings";
import { FingerprintIcon } from "./icons";

/** Icon and tint per settings destination (tints cycle through the category tokens). */
const META: Record<string, { icon: ReactNode; tint: string }> = {
  "/settings/security": { icon: <ShieldIcon size={20} />, tint: "bg-tint-1-soft text-tint-1-ink" },
  "/settings/passkeys": { icon: <FingerprintIcon size={20} />, tint: "bg-tint-3-soft text-tint-3-ink" },
  "/settings/autofill": { icon: <KeyIcon size={20} />, tint: "bg-tint-2-soft text-tint-2-ink" },
  "/settings/sharing": { icon: <LinkIcon size={20} />, tint: "bg-tint-5-soft text-tint-5-ink" },
  "/settings/backup": { icon: <ArchiveIcon size={20} />, tint: "bg-tint-4-soft text-tint-4-ink" },
  "/settings/sync": { icon: <RefreshIcon size={20} />, tint: "bg-tint-6-soft text-tint-6-ink" },
  "/settings/appearance": { icon: <SunIcon size={20} />, tint: "bg-tint-2-soft text-tint-2-ink" },
  "/settings/notifications": { icon: <BellIcon size={20} />, tint: "bg-tint-4-soft text-tint-4-ink" },
  "/settings/about": { icon: <InfoIcon size={20} />, tint: "bg-sunken text-muted" },
  "/settings/states": { icon: <MonitorIcon size={20} />, tint: "bg-sunken text-muted" },
};

const THEME_LABEL = { system: "Match device", light: "Light", dark: "Dark" } as const;

/** One short value per row; warnings get the warning ink. */
function useRowValue(): (href: string) => { text: string; warn?: boolean } | null {
  const { preference } = useTheme();
  return (href) => {
    switch (href) {
      case "/settings/security":
        return { text: "Locks after 5 min" };
      case "/settings/passkeys":
        return { text: PASSKEYS.length === 1 ? "1 passkey" : `${PASSKEYS.length} passkeys` };
      case "/settings/backup":
        return { text: "54 days ago", warn: true };
      case "/settings/sync":
        return { text: "Up to date" };
      case "/settings/appearance":
        return { text: THEME_LABEL[preference] ?? "" };
      case "/settings/about":
        return { text: APP_VERSION.version };
      default:
        return null;
    }
  };
}

function Tile({ href, size = "md" }: { href: string; size?: "sm" | "md" }) {
  const meta = META[href];
  return (
    <span
      aria-hidden="true"
      className={cx(
        "flex shrink-0 items-center justify-center rounded-md",
        size === "sm" ? "size-8 [&_svg]:size-4" : "size-10",
        meta?.tint ?? "bg-sunken text-muted",
      )}
    >
      {meta?.icon}
    </span>
  );
}

/** Desktop left pane with its title; hidden on the settings index, which already lists every section. */
export function SettingsAside() {
  const pathname = usePathname();
  if (pathname === "/settings") return null;
  return (
    <aside className="hidden w-52 shrink-0 lg:block">
      <div className="sticky top-6">
        <p className="mb-6 px-3 font-display text-2xl text-text">Settings</p>
        <SettingsSideNav />
      </div>
    </aside>
  );
}

/** Desktop left pane: compact grouped navigation with the current page marked. */
export function SettingsSideNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Settings" className="flex flex-col gap-5">
      {SETTINGS_NAV.map((group) => (
        <div key={group.title}>
          <h2 className="px-3 pb-1 text-xs text-subtle">{group.title}</h2>
          <ul className="flex flex-col gap-0.5">
            {group.items.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cx(
                      "flex min-h-touch items-center gap-3 rounded-md px-2 text-sm transition-colors duration-[var(--pv-dur-fast)] ease-pv",
                      active ? "bg-sunken font-medium text-text" : "text-muted hover:bg-sunken hover:text-text",
                    )}
                  >
                    <Tile href={item.href} size="sm" />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

/** Index list: grouped rows with a tinted icon tile and one short value each. */
export function SettingsIndexList() {
  const valueOf = useRowValue();
  return (
    <nav aria-label="Settings sections" className="flex flex-col gap-7">
      {SETTINGS_NAV.map((group) => {
        const headingId = `settings-group-${group.title.replace(/\s+/g, "-").toLowerCase()}`;
        return (
          <section key={group.title} aria-labelledby={headingId}>
            <h2 id={headingId} className="mb-2 px-1 text-sm text-subtle">
              {group.title}
            </h2>
            <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-raised">
              {group.items.map((item) => {
                const value = valueOf(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="flex min-h-16 items-center gap-4 px-4 py-2.5 transition-colors duration-[var(--pv-dur-fast)] ease-pv hover:bg-sunken"
                    >
                      <Tile href={item.href} />
                      <span className="min-w-0 flex-1 truncate text-base text-text">{item.label}</span>
                      {value ? (
                        <span className={cx("shrink-0 text-sm tabular", value.warn ? "text-warning" : "text-muted")}>{value.text}</span>
                      ) : null}
                      <ChevronRightIcon size={18} className="shrink-0 text-subtle" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </nav>
  );
}
