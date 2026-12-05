"use client";

import { useMemo } from "react";
import type { ModuleRoute, QuickAction } from "@/core/module-registry";
import type { SearchProvider, SearchResult } from "@/core/search/types";
import { CommandPalette, type PaletteGroup, type PaletteSource } from "@/design-system/overlays";
import { HOME } from "./nav-model";
import { useRegistryModules } from "./use-registry";

const RESULT_LIMIT = 8;
const EMPTY_SOURCES: readonly PaletteSource[] = [];

/**
 * Builds one palette source that fans a query out to every registered module's search provider
 * (client-side, in-memory — spec §search) and groups the results by module name. A failing
 * provider is skipped so one module can never break search for the others.
 */
export function createProviderSource(
  providers: readonly SearchProvider[],
  moduleName: (moduleId: string) => string,
): PaletteSource {
  return async (query, signal) => {
    const text = query.trim();
    if (!text) return [];
    const settled = await Promise.all(
      providers.map(async (provider) => {
        try {
          return await provider.search({ text, limit: RESULT_LIMIT });
        } catch {
          return [] as SearchResult[];
        }
      }),
    );
    if (signal.aborted) return [];
    const groups = new Map<string, PaletteGroup>();
    for (const result of settled.flat().sort((a, b) => b.score - a.score).slice(0, RESULT_LIMIT)) {
      const name = moduleName(result.moduleId);
      const group = groups.get(name) ?? { group: name, items: [] };
      group.items.push({ id: `result:${result.moduleId}:${result.id}`, label: result.title, hint: result.subtitle, href: result.href });
      groups.set(name, group);
    }
    return [...groups.values()];
  };
}

export interface ShellPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  routes: readonly ModuleRoute[];
  actions: readonly QuickAction[];
  providers: readonly SearchProvider[];
  onNavigate: (href: string) => void;
}

/** The one command palette of the app, fed from the module registry. */
export function ShellPalette({ open, onOpenChange, routes, actions, providers, onNavigate }: ShellPaletteProps) {
  const modules = useRegistryModules();
  const allRoutes = useMemo<ModuleRoute[]>(
    () => [{ path: HOME.href, label: HOME.label, icon: HOME.icon }, ...routes.filter((r) => r.path !== HOME.href)],
    [routes],
  );
  const sources = useMemo<readonly PaletteSource[]>(() => {
    if (providers.length === 0) return EMPTY_SOURCES;
    const names = new Map(modules.map((m) => [m.id, m.name]));
    return [createProviderSource(providers, (id) => names.get(id) ?? "Results")];
  }, [providers, modules]);

  return (
    <CommandPalette
      open={open}
      onOpenChange={onOpenChange}
      actions={actions}
      routes={allRoutes}
      sources={sources}
      onNavigate={onNavigate}
    />
  );
}
