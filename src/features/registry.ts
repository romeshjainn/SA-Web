/**
 * Composition root for feature modules (Phase 01 review CR-07). This is the ONLY place that lists
 * the app's features: each feature's `index.ts` registers itself on import (side effect), and the
 * shell calls `ensureModulesRegistered()` before reading the registry. Adding a module = one import
 * line here, never a core edit.
 *
 * `src/features/sample` is kept only as a reference/test fixture and is not registered.
 *
 * HMR safety: `moduleRegistry.register` is a no-op for the exact same definition object, so
 * re-evaluating this file (or calling `ensureModulesRegistered()` repeatedly) never throws.
 */
import { moduleRegistry, type ModuleDefinition, type ModuleRegistry } from "@/core/module-registry";
import { passwordsModule } from "@/features/passwords";
import { documentsModule } from "@/features/documents";
import { cardsModule } from "@/features/cards";
import { moneyModule } from "@/features/money";
import { vehiclesModule } from "@/features/vehicles";
import { notesModule } from "@/features/notes";
import { searchModule } from "@/features/search";
import { settingsModule } from "@/features/settings";

/** Every feature module of the app, in registration order. */
const FEATURE_MODULES: readonly ModuleDefinition[] = [
  passwordsModule,
  documentsModule,
  cardsModule,
  moneyModule,
  vehiclesModule,
  notesModule,
  searchModule,
  settingsModule,
];

/** Registers all feature modules (idempotent) and returns the app-wide registry. */
export function ensureModulesRegistered(): ModuleRegistry {
  for (const definition of FEATURE_MODULES) moduleRegistry.register(definition);
  return moduleRegistry;
}
