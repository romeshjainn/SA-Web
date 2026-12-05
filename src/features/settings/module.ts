import type { ModuleDefinition } from "@/core/module-registry";
import type { SearchProvider } from "@/core/search/types";
import { SETTINGS_NAV } from "@/design-data/settings";

const pages = SETTINGS_NAV.flatMap((g) => g.items);

const searchProvider: SearchProvider = {
  moduleId: "settings",
  search(query) {
    const text = query.text.trim().toLowerCase();
    if (text === "") return [];
    return pages
      .filter((p) => `${p.label} ${p.description}`.toLowerCase().includes(text))
      .map((p) => ({
        id: `settings.${p.href}`,
        moduleId: "settings",
        recordType: "settings.page",
        title: p.label,
        subtitle: p.description,
        href: p.href,
        score: p.label.toLowerCase().startsWith(text) ? 0.9 : 0.5,
      }));
  },
};

/** Settings module: one nav destination plus quick actions for the most common settings. */
export const settingsModule: ModuleDefinition = {
  id: "settings",
  name: "Settings",
  routes: [{ path: "/settings", label: "Settings", icon: "settings", order: 90 }],
  quickActions: [
    { id: "settings.lock", label: "Change auto-lock", icon: "settings", href: "/settings/security#locking", keywords: ["lock", "timeout"] },
    { id: "settings.passkey", label: "Add a passkey", icon: "key", href: "/settings/passkeys", keywords: ["passkey", "biometric", "webauthn"] },
    { id: "settings.theme", label: "Change theme", icon: "settings", href: "/settings/appearance", keywords: ["dark", "light", "theme"] },
  ],
  searchProvider,
};
