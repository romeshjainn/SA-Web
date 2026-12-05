import type { ModuleDefinition } from "@/core/module-registry";

/** Full search results page. Hidden from the nav (search has its own triggers); listed in the palette. */
export const searchModule: ModuleDefinition = {
  id: "search",
  name: "Search",
  routes: [{ path: "/search", label: "Search", icon: "search" }],
};
