"use client";

import Link from "next/link";
import type { MouseEvent } from "react";
import type { ModuleId, QuickAction } from "@/core/module-registry";
import { ChevronRightIcon } from "@/design-system/icons";
import { Sheet } from "@/design-system/overlays";
import { ListRow } from "@/design-system/primitives";
import { ThemeToggle } from "@/design-system/theme";
import { cx } from "@/design-system/utils/cx";
import { NavIcon } from "./nav-icons";
import { LockButton } from "./ShellChrome";
import { isActivePath, type NavDestination } from "./nav-model";

type RegistryAction = QuickAction & { moduleId: ModuleId };

export interface MoreSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  destinations: NavDestination[];
  pathname: string | null;
}

/** Mobile "More": the destinations that don't fit the bottom bar, plus appearance. */
export function MoreSheet({ open, onOpenChange, destinations, pathname }: MoreSheetProps) {
  // Any link inside closes the sheet (including a link to the current page).
  const closeOnLink = (event: MouseEvent<HTMLElement>) => {
    if (event.target instanceof Element && event.target.closest("a")) onOpenChange(false);
  };
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <Sheet.Content side="bottom">
        <Sheet.Title>More</Sheet.Title>
        {destinations.length > 0 ? (
          <nav aria-label="More destinations" onClick={closeOnLink} className="-mx-5 mt-3 sm:-mx-6">
            <ul className="divide-y divide-border">
              {destinations.map((item) => {
                const active = isActivePath(pathname, item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cx(
                        "flex min-h-14 w-full items-center gap-3 px-5 py-2.5 sm:px-6 touch-manipulation",
                        "transition-colors duration-[var(--pv-dur-fast)] ease-pv hover:bg-sunken active:bg-sunken",
                        active ? "font-medium text-text" : "text-text",
                      )}
                    >
                      <NavIcon name={item.icon} label={item.label} size={22} className={active ? "text-accent" : "text-muted"} />
                      <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      <ChevronRightIcon size={18} className="text-subtle" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        ) : null}
        <div className="mt-4 flex border-t border-border pt-3">
          <LockButton variant="row" />
        </div>
        <div className="mt-3 flex min-h-touch items-center justify-between gap-4 border-t border-border pt-3">
          <span className="text-sm text-muted">Appearance</span>
          <ThemeToggle iconOnly />
        </div>
      </Sheet.Content>
    </Sheet>
  );
}

export interface QuickActionSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  actions: readonly RegistryAction[];
  onAction: (action: RegistryAction) => void;
}

/** Floating quick-action button target: every registry quick action, one tap each. */
export function QuickActionSheet({ open, onOpenChange, actions, onAction }: QuickActionSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <Sheet.Content side="bottom">
        <Sheet.Title>Quick actions</Sheet.Title>
        {actions.length > 0 ? (
          <ul className="-mx-5 mt-3 divide-y divide-border sm:-mx-6">
            {actions.map((action) => {
              return (
                <li key={action.id}>
                  <ListRow
                    onClick={() => onAction(action)}
                    leading={<NavIcon name={action.icon} label={action.label} size={22} />}
                    title={action.label}
                    trailing={<ChevronRightIcon size={18} />}
                    className="px-5 sm:px-6"
                  />
                </li>
              );
            })}
          </ul>
        ) : (
          <Sheet.Description className="mt-2">Actions from your modules will appear here.</Sheet.Description>
        )}
      </Sheet.Content>
    </Sheet>
  );
}
