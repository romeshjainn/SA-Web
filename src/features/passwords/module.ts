import type { ModuleDefinition } from "@/core/module-registry";
import type { SearchProvider } from "@/core/search/types";
import { credentials, CREDENTIAL_TYPE_LABEL } from "@/design-data/passwords";

/** Searches titles, usernames and sites only. Secrets are never indexed. */
const searchProvider: SearchProvider = {
  moduleId: "passwords",
  search(query) {
    const q = query.text.trim().toLowerCase();
    if (!q) return [];
    return credentials
      .filter((c) => !c.archived)
      .filter((c) => [c.title, c.username, c.url, c.wifi?.ssid].some((v) => v?.toLowerCase().includes(q)))
      .slice(0, query.limit ?? 8)
      .map((c) => {
        const at = c.title.toLowerCase().indexOf(q);
        return {
          id: `passwords.${c.id}`,
          moduleId: "passwords",
          recordType: `credential.${c.type}`,
          title: c.title,
          subtitle: c.username ?? CREDENTIAL_TYPE_LABEL[c.type],
          href: "/passwords",
          score: at === 0 ? 1 : 0.6,
          highlights: at >= 0 ? [[at, at + q.length] as [number, number]] : undefined,
        };
      });
  },
};

export const passwordsModule: ModuleDefinition = {
  id: "passwords",
  name: "Passwords",
  recordTypes: ["credential", "credential-group"],
  routes: [{ path: "/passwords", label: "Passwords", icon: "key", primaryNav: true, order: 10 }],
  quickActions: [
    { id: "passwords.add", label: "Add password", icon: "key", href: "/passwords", keywords: ["password", "login", "new"] },
    { id: "passwords.health", label: "Security check", icon: "shield", href: "/passwords", keywords: ["weak", "reused", "health"] },
  ],
  searchProvider,
};
