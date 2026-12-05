"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { MoreHorizontalIcon, PlusIcon, SearchIcon, type IconComponent } from "@/design-system/icons";
import { cx } from "@/design-system/utils/cx";
import { NavIcon } from "./nav-icons";
import { HOME, isActivePath, type NavDestination } from "./nav-model";

/*
 * Mobile (< 768px) bottom bar: Home · Search · [quick action] · ≤ 2 module destinations · More.
 * 64px tall plus env(safe-area-inset-bottom); every control is ≥ 44 × 44px. The bar carries
 * `data-pv-bottom-nav`, which the root layout turns into --pv-bottom-offset for toasts.
 */

const ITEM =
  "flex h-16 w-full min-w-0 flex-col items-center justify-center gap-1 text-xs touch-manipulation " +
  "[-webkit-tap-highlight-color:transparent] transition-colors duration-[var(--pv-dur-fast)] ease-pv";

function ItemContent({ icon, label, active }: { icon: ReactNode; label: string; active?: boolean }) {
  return (
    <>
      <span
        className={cx(
          "flex h-7 w-12 items-center justify-center rounded-pill transition-colors duration-[var(--pv-dur-fast)] ease-pv",
          active ? "bg-accent-soft text-accent" : undefined,
        )}
      >
        {icon}
      </span>
      <span className="max-w-full truncate tracking-[-0.01em]">{label}</span>
    </>
  );
}

function NavLink({ item, pathname }: { item: NavDestination; pathname: string | null }) {
  const active = isActivePath(pathname, item.href);
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cx(ITEM, active ? "font-medium text-text" : "text-muted hover:text-text")}
    >
      <ItemContent icon={<NavIcon name={item.icon} label={item.label} />} label={item.label} active={active} />
    </Link>
  );
}

function NavButton({
  icon: Icon,
  label,
  onClick,
  expanded,
}: {
  icon: IconComponent;
  label: string;
  onClick: () => void;
  expanded?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-haspopup="dialog"
      aria-expanded={expanded}
      className={cx(ITEM, "text-muted hover:text-text")}
    >
      <ItemContent icon={<Icon size={22} />} label={label} />
    </button>
  );
}

function Slot({ children }: { children: ReactNode }) {
  return <li className="flex min-w-0 flex-1 justify-center">{children}</li>;
}

export interface BottomNavProps {
  pathname: string | null;
  modules: NavDestination[];
  onSearch: () => void;
  onQuickActions: () => void;
  onMore: () => void;
  moreOpen: boolean;
  quickOpen: boolean;
}

export function BottomNav({ pathname, modules, onSearch, onQuickActions, onMore, moreOpen, quickOpen }: BottomNavProps) {
  return (
    <nav
      aria-label="Primary"
      data-pv-bottom-nav=""
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="mx-auto flex max-w-lg items-stretch">
        <Slot>
          <NavLink item={HOME} pathname={pathname} />
        </Slot>
        <Slot>
          <NavButton icon={SearchIcon} label="Search" onClick={onSearch} />
        </Slot>
        <Slot>
          <div className="flex h-16 items-center justify-center">
            <button
              type="button"
              onClick={onQuickActions}
              aria-haspopup="dialog"
              aria-expanded={quickOpen}
              aria-label="Quick actions"
              className={cx(
                "flex size-12 items-center justify-center rounded-pill bg-accent text-accent-contrast shadow-1",
                "touch-manipulation [-webkit-tap-highlight-color:transparent]",
                "transition-[background-color,scale] duration-[var(--pv-dur-fast)] ease-pv hover:bg-accent-hover active:scale-95",
              )}
            >
              <PlusIcon size={24} />
            </button>
          </div>
        </Slot>
        {modules.map((item) => (
          <Slot key={item.href}>
            <NavLink item={item} pathname={pathname} />
          </Slot>
        ))}
        <Slot>
          <NavButton icon={MoreHorizontalIcon} label="More" onClick={onMore} expanded={moreOpen} />
        </Slot>
      </ul>
    </nav>
  );
}
