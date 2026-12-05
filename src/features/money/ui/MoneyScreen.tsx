"use client";

import { useState } from "react";
import { MoreHorizontalIcon } from "@/design-system/icons";
import { Button } from "@/design-system/primitives";
import { DropdownMenu } from "@/design-system/overlays";
import { EmptyState, ErrorState, LockedState, OfflineBanner } from "@/design-system/states";
import { D5ListSkeleton, D5Page, D5PageHeader, type D5ViewState } from "@/shared/ui/patterns/d5-page";
import { AddAccountSheet } from "@/features/banks/ui/AddAccountSheet";
import { BanksSection } from "@/features/banks/ui/BanksList";
import { InvestmentsSection } from "@/features/investments/ui/InvestmentsView";
import { NetWorthHero } from "@/features/net-worth/ui/NetWorthHero";
import { EditBalanceSheet, type BalanceTarget } from "./parts";
import { UpdateBalancesSheet } from "./UpdateBalancesSheet";
import { WalletsSection } from "./WalletsSection";

type Adding = "bank" | "wallet" | "investment" | null;

export function MoneyScreen({
  state,
  initialUpdateOpen = false,
  initialAdding = null,
}: {
  state: D5ViewState;
  initialUpdateOpen?: boolean;
  initialAdding?: Adding;
}) {
  const [hidden, setHidden] = useState(false);
  const [updateOpen, setUpdateOpen] = useState(initialUpdateOpen);
  const [editing, setEditing] = useState<BalanceTarget | null>(null);
  const [adding, setAdding] = useState<Adding>(initialAdding);
  const ready = state === "ready" || state === "offline";

  const header = (
    <D5PageHeader
      title="Money"
      actions={
        ready ? (
          <>
            <Button onClick={() => setUpdateOpen(true)}>Update balances</Button>
            <DropdownMenu>
              <DropdownMenu.Trigger aria-label="More money actions" tone="ghost">
                <MoreHorizontalIcon size={20} />
              </DropdownMenu.Trigger>
              <DropdownMenu.Content side="bottom" align="end">
                <DropdownMenu.Item onSelect={() => setAdding("bank")}>Add bank account</DropdownMenu.Item>
                <DropdownMenu.Item onSelect={() => setAdding("wallet")}>Add wallet</DropdownMenu.Item>
                <DropdownMenu.Item onSelect={() => setAdding("investment")}>Add investment</DropdownMenu.Item>
                <DropdownMenu.Separator />
                <DropdownMenu.Item onSelect={() => setHidden((h) => !h)}>{hidden ? "Show amounts" : "Hide amounts"}</DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu>
          </>
        ) : null
      }
    />
  );

  let body;
  if (state === "loading") body = <D5ListSkeleton label="Loading money" />;
  else if (state === "error") body = <ErrorState message="Your balances couldn't be opened on this device." onRetry={() => undefined} className="mt-10" />;
  else if (state === "locked") body = <LockedState onUnlock={() => undefined} className="mt-10" />;
  else if (state === "empty")
    body = (
      <EmptyState
        className="mt-10"
        title="Nothing here yet"
        description="Add a bank account, a wallet or an investment to see your net worth in one place."
        action={<Button onClick={() => setAdding("bank")}>Add bank account</Button>}
      />
    );
  else
    body = (
      <div className="mt-8 flex flex-col gap-14">
        {state === "offline" ? <OfflineBanner /> : null}
        <NetWorthHero hidden={hidden} onToggleHidden={() => setHidden((h) => !h)} />
        <BanksSection hidden={hidden} onEdit={setEditing} />
        <WalletsSection hidden={hidden} onEdit={setEditing} addOpen={adding === "wallet"} onAddOpenChange={(o) => setAdding(o ? "wallet" : null)} />
        <InvestmentsSection
          hidden={hidden}
          onEdit={setEditing}
          addOpen={adding === "investment"}
          onAddOpenChange={(o) => setAdding(o ? "investment" : null)}
        />
      </div>
    );

  return (
    <D5Page>
      {header}
      {body}
      <AddAccountSheet open={adding === "bank"} onOpenChange={(o) => setAdding(o ? "bank" : null)} />
      <UpdateBalancesSheet open={updateOpen} onOpenChange={setUpdateOpen} />
      <EditBalanceSheet target={editing} onClose={() => setEditing(null)} />
    </D5Page>
  );
}
