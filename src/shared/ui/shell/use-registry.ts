"use client";

import { useSyncExternalStore } from "react";
import { ensureModulesRegistered } from "@/features/registry";

// Registration happens at import time in both the server (SSR) and client bundles, so the server
// snapshot and the first client render agree.
const registry = ensureModulesRegistered();

const subscribe = (onChange: () => void) => registry.subscribe(onChange);
const getRoutes = () => registry.routes();
const getQuickActions = () => registry.quickActions();
const getSearchProviders = () => registry.searchProviders();
const getModules = () => registry.list();

/** Registry routes (ordered, frozen; stable between registrations). */
export function useRegistryRoutes() {
  return useSyncExternalStore(subscribe, getRoutes, getRoutes);
}

/** Registry quick actions (ordered, frozen). */
export function useRegistryQuickActions() {
  return useSyncExternalStore(subscribe, getQuickActions, getQuickActions);
}

/** Registry search providers (frozen). */
export function useRegistrySearchProviders() {
  return useSyncExternalStore(subscribe, getSearchProviders, getSearchProviders);
}

/** Registered modules (sorted by name). */
export function useRegistryModules() {
  return useSyncExternalStore(subscribe, getModules, getModules);
}
