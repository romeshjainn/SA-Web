/**
 * Feature-module contract (spec §3). A feature registers itself through `registerModule`
 * and the core discovers its routes, search provider, quick actions, reminder sources,
 * relation types and dashboard widgets. Adding a module never requires a core edit.
 */
import type { ComponentType } from "react";
import type { SearchProvider } from "@/core/search/types";
import type { ReminderSource } from "@/core/reminders/types";

export type ModuleId = string;

export interface ModuleRoute {
  /** App-relative path, e.g. "/credentials". Must start with "/". */
  path: string;
  /** Short human label (navigation, palette). */
  label: string;
  /** Show in primary navigation (≤5 on mobile, enforced by the shell). */
  primaryNav?: boolean;
  /** Icon name from the design-system icon set. */
  icon?: string;
  /** Sort order within navigation; lower first. */
  order?: number;
}

export interface QuickAction {
  id: string;
  label: string;
  icon?: string;
  /** Keywords for the command palette. */
  keywords?: string[];
  /** Either navigate to an href or run a client-side handler. */
  href?: string;
  run?: () => void | Promise<void>;
  /** Optional keyboard shortcut hint, e.g. "mod+shift+p". */
  shortcut?: string;
  order?: number;
}

export interface RelationType {
  /** e.g. "card->bank-account". */
  id: string;
  from: ModuleId;
  to: ModuleId;
  label: string;
}

export interface DashboardWidget {
  id: string;
  title: string;
  /** Widgets are opt-in unless defaultEnabled (minimalism rule). */
  defaultEnabled?: boolean;
  component: ComponentType;
}

export interface ModuleDefinition {
  id: ModuleId;
  /** Human name, e.g. "Credentials". */
  name: string;
  /** Record types this module owns in the encrypted record store (Phase 04). */
  recordTypes?: string[];
  routes?: ModuleRoute[];
  searchProvider?: SearchProvider;
  quickActions?: QuickAction[];
  reminderSources?: ReminderSource[];
  relationTypes?: RelationType[];
  dashboardWidgets?: DashboardWidget[];
}

export interface ModuleRegistry {
  register(def: ModuleDefinition): void;
  get(id: ModuleId): ModuleDefinition | undefined;
  list(): readonly ModuleDefinition[];
  routes(): readonly (ModuleRoute & { moduleId: ModuleId })[];
  quickActions(): readonly (QuickAction & { moduleId: ModuleId })[];
  searchProviders(): readonly SearchProvider[];
  reminderSources(): readonly ReminderSource[];
  relationTypes(): readonly RelationType[];
  dashboardWidgets(): readonly (DashboardWidget & { moduleId: ModuleId })[];
  /** Subscribe to registry changes; returns an unsubscribe function. */
  subscribe(listener: () => void): () => void;
}
