"use client";

import Link from "next/link";
import { cx } from "@/design-system/utils/cx";
import { LogoMark } from "./LogoMark";
import { LockButton } from "./ShellChrome";
import { NavIcon } from "./nav-icons";
import { isActivePath, type NavDestination, type NavModel } from "./nav-model";

/*
 * ≥ 1024px: a compact 240px sidebar with labels beside icons.
 * 768–1023px: a collapsed 80px rail — icon with a short caption underneath (always visible, so
 * nothing depends on hover or tooltips, and touch tablets get labels too).
 * < 768px: hidden (the bottom bar takes over).
 */

function SideNavItem({ item, active }: { item: NavDestination; active: boolean }) {
  return (
    <li>
      <Link
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={cx(
          "relative flex min-h-touch w-full items-center rounded-md touch-manipulation",
          "flex-col justify-center gap-1 px-1 py-2 text-xs",
          "lg:flex-row lg:justify-start lg:gap-3 lg:px-3 lg:py-0 lg:text-sm",
          "transition-colors duration-[var(--pv-dur-fast)] ease-pv",
          "before:absolute before:top-2.5 before:bottom-2.5 before:left-0 before:w-0.5 before:rounded-pill before:transition-colors",
          active
            ? "bg-sunken font-medium text-text before:bg-accent"
            : "text-muted before:bg-transparent hover:bg-sunken hover:text-text",
        )}
      >
        <NavIcon name={item.icon} label={item.label} size={22} className={cx("shrink-0", active ? "text-accent" : undefined)} />
        <span className="w-full truncate text-center lg:text-left">{item.label}</span>
      </Link>
    </li>
  );
}

export function SideNav({ nav, pathname }: { nav: NavModel; pathname: string | null }) {
  return (
    <aside
      aria-label="Sidebar"
      data-pv-side-nav=""
      className="sticky top-0 hidden h-dvh w-20 shrink-0 flex-col border-r border-border bg-surface md:flex lg:w-60"
    >
      <div className="flex h-16 shrink-0 items-center justify-center lg:justify-start lg:px-5">
        <Link
          href="/"
          aria-label="Personal Vault, home"
          className="flex min-h-touch min-w-touch items-center justify-center gap-2.5 rounded-md lg:justify-start"
        >
          <LogoMark className="size-7" />
          <span aria-hidden="true" className="hidden font-display text-lg font-semibold tracking-tight lg:inline">
            Vault
          </span>
        </Link>
      </div>

      <nav aria-label="Primary" className="scrollbar-none flex-1 overflow-y-auto px-2 pt-2 lg:px-3">
        <ul className="flex flex-col gap-0.5">
          {nav.primary.map((item) => (
            <SideNavItem key={item.href} item={item} active={isActivePath(pathname, item.href)} />
          ))}
        </ul>
      </nav>

      <div className="flex shrink-0 flex-col gap-0.5 border-t border-border px-2 py-3 lg:px-3">
        {nav.secondary.length > 0 ? (
          <ul aria-label="Settings" className="flex flex-col gap-0.5">
            {nav.secondary.map((item) => (
              <SideNavItem key={item.href} item={item} active={isActivePath(pathname, item.href)} />
            ))}
          </ul>
        ) : null}
        <div className="flex justify-center lg:justify-start">
          <LockButton variant="side" />
        </div>
      </div>
    </aside>
  );
}
