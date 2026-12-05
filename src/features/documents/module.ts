import type { ModuleDefinition } from "@/core/module-registry";
import type { SearchProvider } from "@/core/search/types";
import { documents } from "@/design-data/documents";

const searchProvider: SearchProvider = {
  moduleId: "documents",
  search(query) {
    const text = query.text.trim().toLowerCase();
    if (text === "") return [];
    return documents
      .filter((d) => `${d.title} ${d.type} ${d.tags.join(" ")}`.toLowerCase().includes(text))
      .map((d) => {
        const at = d.title.toLowerCase().indexOf(text);
        return {
          id: `documents.${d.id}`,
          moduleId: "documents",
          recordType: "documents.document",
          title: d.title,
          subtitle: d.type,
          href: "/documents",
          score: at === 0 ? 1 : 0.5,
          highlights: at >= 0 ? ([[at, at + text.length]] as [number, number][]) : undefined,
        };
      });
  },
};

/** Document Vault (Phase 11). Design-first: search runs over synthetic design data (ADR-0006). */
export const documentsModule: ModuleDefinition = {
  id: "documents",
  name: "Documents",
  recordTypes: ["documents.document"],
  routes: [{ path: "/documents", label: "Documents", icon: "file" }],
  quickActions: [
    { id: "documents.add", label: "Add document", icon: "file", href: "/documents?upload=1", keywords: ["upload", "scan", "passport", "pan"] },
  ],
  searchProvider,
};
