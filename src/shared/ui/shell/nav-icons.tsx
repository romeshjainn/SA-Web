import { createElement } from "react";
import { createIcon } from "@/design-system/icons";
import { cx } from "@/design-system/utils/cx";
import {
  BankIcon,
  BellIcon,
  CalendarIcon,
  CarIcon,
  CardIcon,
  ChartIcon,
  FileIcon,
  HomeIcon,
  KeyIcon,
  LockIcon,
  NoteIcon,
  RefreshIcon,
  ScanIcon,
  SearchIcon,
  SettingsIcon,
  ShieldIcon,
  StarIcon,
  UserIcon,
  type IconComponent,
  type IconProps,
} from "@/design-system/icons";

/** Net worth: a balance scale (not in the design-system set). */
const ScaleIcon = createIcon(
  "Scale",
  <>
    <path d="M12 4v16M7 20h10M5 7h14" />
    <path d="M5 7l-3 6a3 3 0 0 0 6 0L5 7zM19 7l-3 6a3 3 0 0 0 6 0l-3-6z" />
  </>,
);

/** Money: a wallet (not in the design-system set). */
const WalletIcon = createIcon(
  "Wallet",
  <>
    <path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3" />
    <path d="M4 7.5V17a2 2 0 0 0 2 2h14v-11H6.5A2.5 2.5 0 0 1 4 7.5Z" />
    <path d="M16 13.5h.01" />
  </>,
);

/** Icon names a module may use in `ModuleRoute.icon` / `QuickAction.icon`. */
const NAV_ICONS: Record<string, IconComponent> = {
  home: HomeIcon,
  key: KeyIcon,
  card: CardIcon,
  bank: BankIcon,
  file: FileIcon,
  car: CarIcon,
  chart: ChartIcon,
  bell: BellIcon,
  note: NoteIcon,
  settings: SettingsIcon,
  shield: ShieldIcon,
  star: StarIcon,
  user: UserIcon,
  calendar: CalendarIcon,
  lock: LockIcon,
  scan: ScanIcon,
  search: SearchIcon,
  repeat: RefreshIcon,
  scale: ScaleIcon,
  wallet: WalletIcon,
};

/** Canonical icon per module id; wins over a route's own `icon` so the nav stays consistent. */
const MODULE_ICONS: Record<string, IconComponent> = {
  passwords: KeyIcon,
  cards: CardIcon,
  money: WalletIcon,
  documents: FileIcon,
  vehicles: CarIcon,
  notes: NoteIcon,
  settings: SettingsIcon,
  search: SearchIcon,
};

/** Icon name for a module id (used by the nav model). */
export function moduleIconName(moduleId: string | undefined): string | undefined {
  return moduleId && moduleId in MODULE_ICONS ? `module:${moduleId}` : undefined;
}

/** Resolves an icon name; unknown or missing names resolve to `undefined`. */
export function navIcon(name: string | undefined): IconComponent | undefined {
  if (!name) return undefined;
  if (name.startsWith("module:")) return MODULE_ICONS[name.slice(7)];
  return NAV_ICONS[name];
}

/**
 * Renders a registry icon by name. A module without a (known) icon gets a quiet letter tile
 * from its label instead of a meaningless generic glyph. Always decorative: the label is visible.
 */
export function NavIcon({
  name,
  label,
  size = 22,
  className,
}: Pick<IconProps, "className"> & { name: string | undefined; label: string; size?: number }) {
  const icon = navIcon(name);
  if (icon) return createElement(icon, { size, className });
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size }}
      className={cx(
        "inline-flex shrink-0 items-center justify-center rounded-sm border border-current text-[0.6875rem] leading-none font-semibold",
        className,
      )}
    >
      {label.trim().charAt(0).toUpperCase()}
    </span>
  );
}
