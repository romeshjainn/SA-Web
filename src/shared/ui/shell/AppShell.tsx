"use client";

import { usePathname, useRouter } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";
import type { QuickAction } from "@/core/module-registry";
import { useCommandPaletteShortcut } from "@/design-system/overlays";
import { BottomNav } from "./BottomNav";
import { buildNavModel } from "./nav-model";
import { ShellContext, type ShellActions } from "./shell-context";
import { ShellPalette } from "./ShellPalette";
import { MoreSheet, QuickActionSheet } from "./ShellSheets";
import { OfflineSlot } from "./ShellChrome";
import { SideNav } from "./SideNav";
import { TopBar } from "./TopBar";
import { useRegistryQuickActions, useRegistryRoutes, useRegistrySearchProviders } from "./use-registry";

type OpenSheet = "more" | "quick" | null;

/**
 * Responsive app shell (Phase 02 Stream C):
 * - ≥ 1024px sidebar · 768–1023px icon rail with captions · < 768px bottom bar + More sheet + FAB.
 * - One command palette (Ctrl/Cmd+K) fed from the module registry.
 * - Exactly one overlay at a time (no modal-on-modal): opening the palette closes any sheet.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const routes = useRegistryRoutes();
  const actions = useRegistryQuickActions();
  const providers = useRegistrySearchProviders();
  const nav = useMemo(() => buildNavModel(routes), [routes]);

  const [paletteOpen, setPaletteOpen] = useState(false);
  const [sheet, setSheet] = useState<OpenSheet>(null);

  const shell = useMemo<ShellActions>(
    () => ({
      openPalette: () => {
        setSheet(null);
        setPaletteOpen(true);
      },
      openQuickActions: () => {
        setPaletteOpen(false);
        setSheet("quick");
      },
    }),
    [],
  );

  useCommandPaletteShortcut(() => {
    if (paletteOpen) setPaletteOpen(false);
    else shell.openPalette();
  });

  const runAction = (action: QuickAction) => {
    setSheet(null);
    if (action.run) void action.run();
    else if (action.href) router.push(action.href);
  };

  return (
    <ShellContext value={shell}>
      <div className="min-h-dvh md:flex">
        <SideNav nav={nav} pathname={pathname} />
        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar onSearch={shell.openPalette} />
          <OfflineSlot />
          <main
            id="main"
            tabIndex={-1}
            className="flex-1 focus:outline-none pb-[calc(4rem+env(safe-area-inset-bottom)+2rem)] md:pb-12"
          >
            {children}
          </main>
        </div>
        <BottomNav
          pathname={pathname}
          modules={nav.mobile}
          onSearch={shell.openPalette}
          onQuickActions={shell.openQuickActions}
          onMore={() => setSheet("more")}
          moreOpen={sheet === "more"}
          quickOpen={sheet === "quick"}
        />
      </div>

      <MoreSheet
        open={sheet === "more"}
        onOpenChange={(open) => setSheet((s) => (open ? "more" : s === "more" ? null : s))}
        destinations={nav.more}
        pathname={pathname}
      />
      <QuickActionSheet
        open={sheet === "quick"}
        onOpenChange={(open) => setSheet((s) => (open ? "quick" : s === "quick" ? null : s))}
        actions={actions}
        onAction={runAction}
      />
      <ShellPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        routes={routes}
        actions={actions}
        providers={providers}
        onNavigate={(href) => router.push(href)}
      />
    </ShellContext>
  );
}
