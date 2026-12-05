import type { ModuleDefinition } from "@/core/module-registry";
import type { SearchProvider, SearchResult } from "@/core/search/types";
import { BANK_ACCOUNTS } from "@/design-data/banks";
import { HOLDINGS, typeLabel } from "@/design-data/investments";
import { WALLETS, WALLET_KIND_LABEL } from "@/design-data/wallets";

/** Searches names and kinds only. Never balances, account numbers or gift card codes. */
const searchProvider: SearchProvider = {
  moduleId: "money",
  search(query) {
    const text = query.text.trim().toLowerCase();
    if (text === "") return [];
    const results: SearchResult[] = [];
    const add = (id: string, recordType: string, title: string, subtitle: string, href: string, extra = "") => {
      if (!`${title} ${subtitle} ${extra}`.toLowerCase().includes(text)) return;
      const at = title.toLowerCase().indexOf(text);
      results.push({
        id: `money.${id}`,
        moduleId: "money",
        recordType,
        title,
        subtitle,
        href,
        score: at === 0 ? 1 : 0.6,
        highlights: at >= 0 ? [[at, at + text.length]] : undefined,
      });
    };
    for (const a of BANK_ACCOUNTS) add(a.id, "money.bank", a.nickname, a.bank, `/money/banks/${a.id}`, a.type);
    for (const w of WALLETS) add(w.id, "money.wallet", w.label ? `${w.name}, ${w.label}` : w.name, WALLET_KIND_LABEL[w.kind], "/money");
    for (const h of HOLDINGS) add(h.id, "money.investment", h.name, typeLabel(h), "/money", h.broker);
    return results;
  },
};

export const moneyModule: ModuleDefinition = {
  id: "money",
  name: "Money",
  recordTypes: ["money.bank", "money.wallet", "money.investment"],
  routes: [{ path: "/money", label: "Money", icon: "bank", primaryNav: true, order: 30 }],
  quickActions: [
    { id: "money.update", label: "Update balances", icon: "bank", href: "/money?update=1", keywords: ["balance", "update", "money", "bank"] },
    { id: "money.add-bank", label: "Add bank account", icon: "bank", href: "/money?add=bank", keywords: ["bank", "account", "add"] },
    { id: "money.add-investment", label: "Add investment", icon: "chart", href: "/money?add=investment", keywords: ["investment", "fund", "stock", "add"] },
    { id: "money.add-wallet", label: "Add wallet", icon: "bank", href: "/money?add=wallet", keywords: ["wallet", "cash", "gift card", "upi", "add"] },
  ],
  searchProvider,
};
