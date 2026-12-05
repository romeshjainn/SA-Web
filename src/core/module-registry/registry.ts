import type { SearchProvider } from "@/core/search/types";
import type { ReminderSource } from "@/core/reminders/types";
import type {
  DashboardWidget,
  ModuleDefinition,
  ModuleId,
  ModuleRegistry,
  ModuleRoute,
  QuickAction,
  RelationType,
} from "./types";

/** Developer error: a module definition conflicts with the registry. */
export class ModuleRegistrationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ModuleRegistrationError";
  }
}

type Ordered = { order?: number; label: string };

/** "/x/" → "/x", "/x//" → "/x"; the root "/" stays "/". */
function normalizeRoutePath(path: string): string {
  const trimmed = path.replace(/\/+$/, "");
  return trimmed === "" ? "/" : trimmed;
}

function byOrderThenLabel<T extends Ordered>(items: T[]): T[] {
  // Array.prototype.sort is stable, so equal keys keep registration order.
  return [...items].sort((a, b) => {
    const oa = a.order ?? Number.POSITIVE_INFINITY;
    const ob = b.order ?? Number.POSITIVE_INFINITY;
    if (oa !== ob) return oa < ob ? -1 : 1;
    return a.label.localeCompare(b.label);
  });
}

export function createModuleRegistry(): ModuleRegistry {
  const modules: ModuleDefinition[] = [];
  const byId = new Map<ModuleId, ModuleDefinition>();
  const listeners = new Set<() => void>();
  let cache: {
    list: readonly ModuleDefinition[];
    routes: readonly (ModuleRoute & { moduleId: ModuleId })[];
    quickActions: readonly (QuickAction & { moduleId: ModuleId })[];
    searchProviders: readonly SearchProvider[];
    reminderSources: readonly ReminderSource[];
    relationTypes: readonly RelationType[];
    dashboardWidgets: readonly (DashboardWidget & { moduleId: ModuleId })[];
  } | null = null;

  function build() {
    if (cache) return cache;
    const list = Object.freeze(
      [...modules].sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id)),
    );
    cache = {
      list,
      routes: Object.freeze(
        byOrderThenLabel(
          list.flatMap((m) =>
            (m.routes ?? []).map((r) => ({ ...r, path: normalizeRoutePath(r.path), moduleId: m.id })),
          ),
        ),
      ),
      quickActions: Object.freeze(
        byOrderThenLabel(list.flatMap((m) => (m.quickActions ?? []).map((q) => ({ ...q, moduleId: m.id })))),
      ),
      searchProviders: Object.freeze(list.flatMap((m) => (m.searchProvider ? [m.searchProvider] : []))),
      reminderSources: Object.freeze(list.flatMap((m) => m.reminderSources ?? [])),
      relationTypes: Object.freeze(list.flatMap((m) => m.relationTypes ?? [])),
      dashboardWidgets: Object.freeze(
        list.flatMap((m) => (m.dashboardWidgets ?? []).map((w) => ({ ...w, moduleId: m.id }))),
      ),
    };
    return cache;
  }

  function validate(def: ModuleDefinition): void {
    const fail = (msg: string): never => {
      throw new ModuleRegistrationError(`Cannot register module "${def.id}": ${msg}`);
    };
    if (typeof def.id !== "string" || def.id.trim() === "") fail("module id must be a non-empty string");
    if (byId.has(def.id)) fail("a module with this id is already registered");

    /** Ids must be unique across all registered modules and within `def` itself. */
    const checkUnique = <T>(
      kind: string,
      items: readonly T[] | undefined,
      keyOf: (item: T) => string,
      registered: (m: ModuleDefinition) => readonly T[] | undefined,
    ) => {
      const taken = new Map<string, ModuleId>();
      for (const m of modules) for (const item of registered(m) ?? []) taken.set(keyOf(item), m.id);
      const own = new Set<string>();
      for (const item of items ?? []) {
        const key = keyOf(item);
        const owner = taken.get(key);
        if (owner !== undefined) fail(`${kind} "${key}" is already registered by module "${owner}"`);
        if (own.has(key)) fail(`${kind} "${key}" is declared twice`);
        own.add(key);
      }
    };

    for (const r of def.routes ?? []) {
      if (typeof r.path !== "string" || !r.path.startsWith("/")) fail(`route path "${r.path}" must start with "/"`);
    }
    checkUnique("route path", def.routes, (r) => normalizeRoutePath(r.path), (m) => m.routes);
    checkUnique("quick action", def.quickActions, (q) => q.id, (m) => m.quickActions);
    checkUnique("dashboard widget", def.dashboardWidgets, (w) => w.id, (m) => m.dashboardWidgets);
    checkUnique("relation type", def.relationTypes, (t) => t.id, (m) => m.relationTypes);
  }

  return {
    register(def) {
      // Idempotent for the exact same definition object (dev HMR re-evaluating a feature index);
      // a different definition with the same id still throws in validate().
      if (byId.get(def.id) === def) return;
      validate(def);
      modules.push(def);
      byId.set(def.id, def);
      cache = null;
      for (const listener of [...listeners]) listener();
    },
    get: (id) => byId.get(id),
    list: () => build().list,
    routes: () => build().routes,
    quickActions: () => build().quickActions,
    searchProviders: () => build().searchProviders,
    reminderSources: () => build().reminderSources,
    relationTypes: () => build().relationTypes,
    dashboardWidgets: () => build().dashboardWidgets,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/** Application-wide registry. Feature modules call `registerModule` from their `index.ts`. */
export const moduleRegistry: ModuleRegistry = createModuleRegistry();

export function registerModule(def: ModuleDefinition): void {
  moduleRegistry.register(def);
}
