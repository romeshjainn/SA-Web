import type { ModuleId, ModuleRoute } from "@/core/module-registry";
import { moduleIconName } from "./nav-icons";

/** One navigation destination (shell-owned Home or a module route). */
export interface NavDestination {
  href: string;
  label: string;
  /** Icon name from the design-system icon set (see nav-icons.tsx). */
  icon?: string;
  moduleId?: ModuleId;
}

export interface NavModel {
  /** Sidebar/rail primary group: Home + module routes flagged `primaryNav`. */
  primary: NavDestination[];
  /** Sidebar/rail secondary group: every other module route. */
  secondary: NavDestination[];
  /** Mobile bottom bar module destinations (at most MAX_MOBILE_MODULES). */
  mobile: NavDestination[];
  /** Everything not in the mobile bar (listed in the "More" sheet). */
  more: NavDestination[];
}

/** Home is owned by the shell, not by a module. */
export const HOME: NavDestination = { href: "/", label: "Overview", icon: "home" };

/**
 * Bottom bar = Home, Search, quick action, ≤ 2 module destinations, More — i.e. ≤ 5
 * destinations (the quick action is an action, not a destination). DESIGN_PRINCIPLES.md.
 */
export const MAX_MOBILE_MODULES = 2;

type RegistryRoute = ModuleRoute & { moduleId?: ModuleId };

/** Canonical primary order (sidebar primary group; the first MAX_MOBILE_MODULES go in the bottom bar). */
export const PRIMARY_MODULE_ORDER: readonly string[] = ["passwords", "documents", "cards", "money", "vehicles", "notes"];

/** Canonical secondary order (sidebar footer); modules not listed anywhere follow these in registry order. */
export const MORE_MODULE_ORDER: readonly string[] = ["settings"];

/** The module destinations shown in the mobile bottom bar, in order. */
const MOBILE_MODULES: readonly string[] = ["passwords", "money"];

/** Modules reachable elsewhere in the shell (search has its own trigger), so never listed as destinations. */
const HIDDEN_MODULES: readonly string[] = ["search"];

function rank(order: readonly string[], id: string | undefined): number {
  const i = id ? order.indexOf(id) : -1;
  return i === -1 ? Number.POSITIVE_INFINITY : i;
}

/** Builds every navigation group from the registry's routes, in the canonical module order. */
export function buildNavModel(routes: readonly RegistryRoute[]): NavModel {
  const toDestination = (r: RegistryRoute): NavDestination => ({
    href: r.path,
    label: r.label,
    icon: moduleIconName(r.moduleId) ?? r.icon,
    moduleId: r.moduleId,
  });
  const modules = routes.filter((r) => r.path !== HOME.href && !HIDDEN_MODULES.includes(r.moduleId ?? ""));
  const isPrimary = (r: RegistryRoute) =>
    PRIMARY_MODULE_ORDER.includes(r.moduleId ?? "") || (r.primaryNav === true && !MORE_MODULE_ORDER.includes(r.moduleId ?? ""));
  const sortBy = (order: readonly string[]) => (a: RegistryRoute, b: RegistryRoute) =>
    rank(order, a.moduleId) - rank(order, b.moduleId) || 0;
  const primaryModules = modules.filter(isPrimary).sort(sortBy(PRIMARY_MODULE_ORDER)).map(toDestination);
  const secondary = modules
    .filter((r) => !isPrimary(r))
    .sort(sortBy(MORE_MODULE_ORDER))
    .map(toDestination);
  const mobile = primaryModules.filter((d) => MOBILE_MODULES.includes(d.moduleId ?? "")).slice(0, MAX_MOBILE_MODULES);
  return {
    primary: [HOME, ...primaryModules],
    secondary,
    mobile,
    more: [...primaryModules.filter((d) => !mobile.includes(d)), ...secondary],
  };
}

/** True when `pathname` is the destination itself or one of its sub-pages ("/" only matches "/"). */
export function isActivePath(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
