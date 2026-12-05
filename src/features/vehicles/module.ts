import type { ModuleDefinition } from "@/core/module-registry";
import type { SearchProvider, SearchResult } from "@/core/search/types";
import { vehicles } from "@/design-data/vehicles";

const searchProvider: SearchProvider = {
  moduleId: "vehicles",
  search(query) {
    const text = query.text.trim().toLowerCase();
    if (text === "") return [];
    const results: SearchResult[] = [];
    for (const v of vehicles) {
      const title = v.name.toLowerCase();
      const hay = `${title} ${v.manufacturer} ${v.model}`.toLowerCase();
      if (!hay.includes(text)) continue;
      const at = title.indexOf(text);
      results.push({
        id: `vehicles.${v.id}`,
        moduleId: "vehicles",
        recordType: "vehicles.vehicle",
        title: v.name,
        // Registration numbers are only exposed as a masked tail in search.
        subtitle: `${v.manufacturer} ${v.model} · ••••${v.registrationNumber.slice(-4)}`,
        href: `/vehicles?id=${v.id}`,
        score: at === 0 ? 1 : 0.6,
        highlights: at >= 0 ? [[at, at + text.length]] : [],
      });
    }
    return results;
  },
};

export const vehiclesModule: ModuleDefinition = {
  id: "vehicles",
  name: "Vehicles",
  routes: [{ path: "/vehicles", label: "Vehicles", icon: "car" }],
  quickActions: [
    { id: "vehicles.add", label: "Add vehicle", icon: "plus", href: "/vehicles?add=1", keywords: ["car", "bike", "vehicle", "add"] },
  ],
  searchProvider,
};
