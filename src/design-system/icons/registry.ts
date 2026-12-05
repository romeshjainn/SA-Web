import type { IconComponent } from "./Icon";
import * as icons from "./icons";

type IconExportName = keyof typeof icons;
/** Icon names as used in data (module registry `icon` fields): the export name without "Icon", e.g. "Lock". */
export type IconName = IconExportName extends `${infer N}Icon` ? N : never;

const byName = new Map<string, IconComponent>(
  Object.entries(icons).flatMap(([exportName, component]) =>
    exportName.endsWith("Icon") ? [[exportName.slice(0, -4).toLowerCase(), component as IconComponent]] : [],
  ),
);

/**
 * Looks an icon up by name (case-insensitive; "Lock", "lock" and "LockIcon" all match;
 * kebab-case such as "chevron-right" is accepted). Unknown or empty names return undefined,
 * so callers render nothing.
 */
export function getIcon(name: string | undefined | null): IconComponent | undefined {
  if (!name) return undefined;
  const key = name.replace(/[-_\s]/g, "").replace(/icon$/i, "").toLowerCase();
  return byName.get(key);
}
