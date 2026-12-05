import type { ModuleDefinition } from "@/core/module-registry";
import type { SearchProvider, SearchResult } from "@/core/search/types";
import { ALL_CARDS } from "@/design-data/cards";

/** Searches bank, holder, network and last 4 only. Never the full number or CVV. */
const searchProvider: SearchProvider = {
  moduleId: "cards",
  search(query) {
    const text = query.text.trim().toLowerCase();
    if (text === "") return [];
    const results: SearchResult[] = [];
    for (const c of ALL_CARDS) {
      if (c.archived) continue;
      const last4 = c.number.slice(-4);
      const title = `${c.bankName} ${c.variant}`;
      const haystack = `${title} ${c.holder} ${c.network} ${last4} ${c.kind}`.toLowerCase();
      if (!haystack.includes(text)) continue;
      const at = title.toLowerCase().indexOf(text);
      results.push({
        id: `cards.${c.id}`,
        moduleId: "cards",
        recordType: c.kind === "credit" ? "cards.credit" : "cards.debit",
        title,
        subtitle: `${c.kind === "credit" ? "Credit" : "Debit"} card ending ${last4}`,
        href: `/cards/${c.id}`,
        score: at === 0 ? 1 : 0.6,
        highlights: at >= 0 ? [[at, at + text.length]] : undefined,
      });
    }
    return results;
  },
};

export const cardsModule: ModuleDefinition = {
  id: "cards",
  name: "Cards",
  recordTypes: ["cards.debit", "cards.credit"],
  routes: [{ path: "/cards", label: "Cards", icon: "card", primaryNav: true, order: 20 }],
  quickActions: [{ id: "cards.add", label: "Add card", icon: "card", href: "/cards?add=1", keywords: ["card", "debit", "credit", "add"] }],
  searchProvider,
};
