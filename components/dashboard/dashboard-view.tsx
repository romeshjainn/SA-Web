"use client";

import { CalendarClock, CreditCard, Layers, Plus, ShieldAlert, Vault } from "lucide-react";
import { useItemMeta, useVault } from "@/lib/vault-store";
import { getCounts, getExpiringItems, getPasswordStats, getRecentItems, totalItems } from "@/lib/selectors";
import { EXPIRY_WINDOW_DAYS, plural } from "@/lib/format";
import { getBills, summarizeBills } from "@/lib/card-bills";
import { useToday } from "@/lib/use-today";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/common/empty-state";
import { QuickAddMenu } from "@/components/layout/quick-add-menu";
import { StatTile } from "@/components/dashboard/stat-tile";
import { AttentionList } from "@/components/dashboard/attention-list";
import { RecentList } from "@/components/dashboard/recent-list";
import { MoneySummaryCard } from "@/components/dashboard/money-summary-card";
import { ReminderPrompt } from "@/components/dashboard/reminder-prompt";
import { BillList } from "@/components/credit-cards/bill-list";
import { useBillActions } from "@/components/credit-cards/use-bill-actions";
import { useShowAmounts } from "@/components/money/use-show-amounts";
import { DueRemindersCard } from "@/components/dashboard/due-reminders-card";
import { CategoryGrid } from "@/components/dashboard/category-grid";

function statusLine(attention: number, atRisk: number, bills: number) {
  const parts = [
    bills > 0 && `${plural(bills, "card bill")} ${bills === 1 ? "needs" : "need"} attention`,
    attention > 0 && `${plural(attention, "item")} ${attention === 1 ? "needs" : "need"} attention`,
    atRisk > 0 && `${plural(atRisk, "password")} at risk`,
  ].filter(Boolean);
  return parts.length ? parts.join(" · ") : "Everything in your vault is in order.";
}

export function DashboardView() {
  const state = useVault();
  const meta = useItemMeta();
  const [show, toggleShow] = useShowAmounts();
  const billing = useBillActions();
  const bills = summarizeBills(getBills(state.creditCards, useToday()));
  const counts = getCounts(state);
  const total = totalItems(state);
  const expiring = getExpiringItems(state);
  const expiredCount = expiring.filter((item) => item.status.tone === "expired").length;
  const nextDue = expiring.find((item) => item.status.tone === "soon");
  const passwords = getPasswordStats(state);
  const recent = getRecentItems(state, meta);
  const sections = Object.entries(counts).filter(([href, count]) => href !== "/shared" && count > 0).length;
  const firstName = state.profile.name.split(/\s+/)[0];

  const expiringMeta = [
    expiredCount > 0 && `${expiredCount} expired`,
    nextDue && `next in ${plural(nextDue.status.days, "day")}`,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="space-y-6 md:space-y-8">
      <div>
        <h2 className="text-lg font-semibold tracking-tight md:text-xl">Welcome back{firstName ? `, ${firstName}` : ""}</h2>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {total === 0 ? "Your vault is empty." : statusLine(expiring.length, passwords.atRisk, bills.attention)}
        </p>
      </div>

      <BillList cards={state.creditCards} show={show} limit={5} onMarkPaid={billing.onMarkPaid} onAddBill={billing.onAddBill}>
        <ReminderPrompt />
      </BillList>

      <DueRemindersCard />

      <MoneySummaryCard show={show} onToggle={toggleShow} />

      <section aria-label="Summary" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Total items" value={total} meta={`Across ${plural(sections, "section")}`} icon={Layers} />
        <StatTile
          label="Expiring soon"
          value={expiring.length}
          meta={expiringMeta || `Nothing due in ${EXPIRY_WINDOW_DAYS} days`}
          metaTone={expiredCount > 0 ? "destructive" : expiring.length > 0 ? "warning" : "default"}
          icon={CalendarClock}
        />
        <StatTile
          label="Payment cards"
          value={state.debitCards.length + state.creditCards.length}
          meta={`${state.debitCards.length} debit · ${state.creditCards.length} credit`}
          icon={CreditCard}
        />
        <StatTile
          label="Passwords at risk"
          value={passwords.atRisk}
          meta={
            passwords.atRisk > 0
              ? `${passwords.weak} weak · ${passwords.reused} reused${passwords.old > 0 ? ` · ${passwords.old} old` : ""}`
              : passwords.old > 0
                ? `${plural(passwords.old, "password")} over a year old`
                : "All passwords look healthy"
          }
          metaTone={passwords.atRisk > 0 ? "warning" : "default"}
          icon={ShieldAlert}
        />
      </section>

      <CategoryGrid counts={counts} />

      {total === 0 ? (
        <EmptyState icon={Vault} title="Nothing stored yet" description="Add your first document, card or password to see it here.">
          <QuickAddMenu align="center">
            <Button className="h-11 gap-1.5 px-4 md:h-9">
              <Plus aria-hidden />
              Add item
            </Button>
          </QuickAddMenu>
        </EmptyState>
      ) : (
        <div className="grid gap-3 lg:grid-cols-5 lg:items-start lg:gap-4">
          <AttentionList items={expiring} className="lg:col-span-3" />
          {recent.length > 0 && <RecentList items={recent} className="lg:col-span-2" />}
        </div>
      )}

      {billing.overlay}

      <div className="fixed right-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 md:hidden">
        <QuickAddMenu side="top" align="end">
          <button
            type="button"
            aria-label="Quick add"
            className="flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-card outline-none transition-colors duration-150 hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <Plus className="size-5" aria-hidden />
          </button>
        </QuickAddMenu>
      </div>
    </div>
  );
}
