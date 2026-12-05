"use client";

import { ChevronRightIcon } from "@/design-system/icons";
import { ListRow } from "@/design-system/primitives";
import { NavIcon } from "./nav-icons";
import { SearchTrigger } from "./SearchTrigger";
import { useShell } from "./shell-context";
import { useRegistryQuickActions } from "./use-registry";

/** Home page search affordance: opens the shell's command palette. */
export function HomeSearch() {
  const { openPalette } = useShell();
  return <SearchTrigger onOpen={openPalette} label="Search your vault" className="min-h-12 text-base md:hidden" />;
}

/** Quick actions from the module registry, one row each (links navigate, handlers run). */
export function QuickActionList({ labelledBy }: { labelledBy: string }) {
  const actions = useRegistryQuickActions();
  if (actions.length === 0) {
    return <p className="text-sm text-muted">Actions from your modules will appear here.</p>;
  }
  return (
    <ul aria-labelledby={labelledBy} className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-raised">
      {actions.map((action) => {
        const common = {
          leading: <NavIcon name={action.icon} label={action.label} size={22} />,
          title: action.label,
          trailing: <ChevronRightIcon size={18} />,
        };
        return (
          <li key={action.id}>
            {action.href && !action.run ? (
              <ListRow {...common} href={action.href} />
            ) : (
              <ListRow {...common} onClick={() => void action.run?.()} />
            )}
          </li>
        );
      })}
    </ul>
  );
}
