import type { ModuleDefinition } from "@/core/module-registry";
import type { SearchProvider } from "@/core/search/types";

const searchProvider: SearchProvider = {
  moduleId: "sample",
  search(query) {
    const text = query.text.trim().toLowerCase();
    if (text === "" || !"hello".startsWith(text)) return [];
    return [
      {
        id: "sample.hello",
        moduleId: "sample",
        recordType: "sample.greeting",
        title: "Hello",
        href: "/sample",
        score: text === "hello" ? 1 : 0.5,
        highlights: [[0, text.length]],
      },
    ];
  },
};

/** Sample module definition: proves a feature plugs in through the contract with no core edits. */
export const sampleModule: ModuleDefinition = {
  id: "sample",
  name: "Sample",
  routes: [{ path: "/sample", label: "Sample" }],
  quickActions: [{ id: "sample.hello", label: "Say hello", href: "/sample", keywords: ["hello", "sample"] }],
  searchProvider,
};
