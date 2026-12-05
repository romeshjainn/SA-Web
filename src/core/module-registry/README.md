# core/module-registry

Feature-module contract (spec §3). A feature registers itself; the core discovers its routes, search
provider, quick actions, reminder sources, relation types and dashboard widgets. Adding a module never
requires a core edit (see `src/features/sample`).

## Public API (`@/core/module-registry`)
- `registerModule(def)` — registers into the app-wide `moduleRegistry`.
- `createModuleRegistry()` — isolated registry (tests, previews).
- `ModuleRegistry`: `register`, `get`, `list`, `routes`, `quickActions`, `searchProviders`,
  `reminderSources`, `relationTypes`, `dashboardWidgets`, `subscribe(listener) → unsubscribe`.
- `ModuleRegistrationError` — thrown for developer errors.

## Rules (enforced at `register`)
- Module id is a non-empty string, unique. Registering the **exact same definition object** again is
  a no-op (dev HMR re-evaluating a feature index); a different definition with the same id throws.
- Route paths start with `/` and are normalised (trailing slashes removed; `/` stays `/`), so `/x`
  and `/x/` collide; no duplicate route path across (or within) modules. `routes()` returns the
  normalised path.
- Quick-action, dashboard-widget and relation-type ids are each unique across (and within) modules.

## Ordering
Modules: by `name`, then `id`. Routes and quick actions: by `order` (unset last), then `label`, then
registration order. Returned arrays are frozen; route/action/widget entries carry `moduleId`.
`subscribe` listeners fire after each successful `register`.

## Security notes
The registry holds metadata and functions only, never vault data.
