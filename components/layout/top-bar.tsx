import { Menu, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AccountButton } from "@/components/layout/account-button";
import { CommandSearch } from "@/components/layout/command-search";
import { MobileNavSheet } from "@/components/layout/mobile-nav";
import { PageTitle } from "@/components/layout/page-title";
import { PrivacyToggle } from "@/components/layout/privacy-toggle";
import { QuickAddMenu } from "@/components/layout/quick-add-menu";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { VaultSyncIndicator } from "@/components/layout/vault-sync-indicator";

export function TopBar() {
  return (
    <header className="sticky top-0 z-20 border-b bg-background/90 pt-[env(safe-area-inset-top)] backdrop-blur-md">
      <div className="mx-auto flex h-14 w-full max-w-7xl items-center gap-1 px-4 md:h-16 md:gap-2 md:px-6 lg:px-8">
        <MobileNavSheet>
          <Button variant="ghost" size="icon" className="-ml-2 hidden size-11 md:inline-flex lg:hidden" aria-label="Open navigation">
            <Menu className="size-5" aria-hidden />
          </Button>
        </MobileNavSheet>

        <PageTitle className="min-w-0 flex-1" />

        <CommandSearch />

        <QuickAddMenu>
          <Button className="hidden h-9 gap-1.5 px-3 md:inline-flex">
            <Plus aria-hidden />
            Add
          </Button>
        </QuickAddMenu>

        <VaultSyncIndicator />
        <ThemeToggle />
        <PrivacyToggle />

        <span className="mx-1 hidden h-6 w-px bg-border md:block" aria-hidden />

        <AccountButton />
      </div>
    </header>
  );
}
