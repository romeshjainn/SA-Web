"use client";

import { Plus, Vault } from "lucide-react";
import { useItemMeta, useVault } from "@/lib/vault-store";
import { useVaultSession } from "@/lib/vault/session-provider";
import { getCounts, getRecentItems, totalItems } from "@/lib/selectors";
import { billUrgency, getOpenBills } from "@/lib/card-bills";
import { upcomingReminders } from "@/lib/important-dates";
import { balancePercent, getMoneySummary } from "@/lib/money";
import { securityScore } from "@/lib/security-score";
import { useToday } from "@/lib/use-today";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/common/empty-state";
import { QuickAddMenu } from "@/components/layout/quick-add-menu";
import { CategoryList } from "@/components/dashboard/category-list";
import { DUE_WINDOW_DAYS, DueRemindersCard } from "@/components/dashboard/due-reminders-card";
import { HomeKpis, type HomeKpi } from "@/components/dashboard/home-kpis";
import { RecentList } from "@/components/dashboard/recent-list";
import { ReminderPrompt } from "@/components/dashboard/reminder-prompt";
import { BillList } from "@/components/credit-cards/bill-list";
import { useBillActions } from "@/components/credit-cards/use-bill-actions";
import { useNow } from "@/components/important-dates/use-now";
import { useShowAmounts } from "@/components/money/use-show-amounts";

export function DashboardView() {
  const state = useVault();
  const session = useVaultSession();
  const meta = useItemMeta();
  const now = useNow();
  const today = useToday();
  const [show, toggleShow] = useShowAmounts();
  const billing = useBillActions();
  const empty = totalItems(state) === 0;
  const recent = getRecentItems(state, meta);

  const cardBills = getOpenBills(state.creditCards, today);
  const otherBills = upcomingReminders(state.reminders, now, DUE_WINDOW_DAYS).filter((reminder) => reminder.bill).length;
  const billCount = cardBills.length + otherBills;
  const overdue = cardBills.filter((bill) => billUrgency(bill) === "overdue").length;
  const warning = cardBills.filter((bill) => billUrgency(bill) === "warning").length;
  const security = securityScore({
    credentials: state.credentials,
    hasRecoveryKey: session.hasRecoveryKey,
    autoLockMinutes: session.autoLockMinutes,
    stayUnlocked: session.stayUnlocked,
  });
  const money = getMoneySummary(state);
  const balance = balancePercent(money);

  const kpis: HomeKpi[] = [
    {
      label: "Bills due",
      value: String(billCount),
      note: overdue > 0 ? `${overdue} overdue` : warning > 0 ? `${warning} due soon` : billCount > 0 ? "None urgent" : "All clear",
      href: cardBills.length === 0 && otherBills > 0 ? "#home-dates" : "#home-bills",
      tone: overdue > 0 ? "destructive" : warning > 0 ? "warning" : undefined,
    },
    {
      label: "Security score",
      value: String(security.score),
      note: security.label,
      href: security.tips[0]?.href ?? "/settings/security",
      tone: security.score < 50 ? "destructive" : security.score < 70 ? "warning" : undefined,
    },
    {
      label: "Balance",
      value: balance === undefined ? "–" : `${Math.max(0, balance)}%`,
      note: balance === undefined ? "Add balances" : money.net < 0 ? "Dues are more" : "After dues",
      href: "/money",
      tone: money.net < 0 ? "destructive" : undefined,
    },
  ];

  const counts = getCounts(state);

  if (empty) {
    return (
      <div className="space-y-6 md:space-y-8">
        <EmptyState icon={Vault} title="Nothing stored yet" description="Add your first document, card or password to see it here.">
          <QuickAddMenu align="center">
            <Button className="h-11 gap-1.5 px-4 md:h-9">
              <Plus aria-hidden />
              Add item
            </Button>
          </QuickAddMenu>
        </EmptyState>
        <CategoryList counts={counts} />
      </div>
    );
  }

  return (
    <div className="space-y-6 md:space-y-8">
      <HomeKpis items={kpis} />

      <div className="grid gap-6 md:gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-[auto_1fr] xl:grid-cols-[minmax(0,1fr)_22rem]">
        <CategoryList counts={counts} className="lg:col-start-2 lg:row-span-2 lg:row-start-1" />

        <div className="min-w-0 space-y-6 empty:hidden md:space-y-8 lg:col-start-1">
          {state.creditCards.length > 0 && (
            <div id="home-bills" className="scroll-mt-20">
              <BillList bills={cardBills} show={show} onToggleShow={toggleShow} limit={4} onMarkPaid={billing.onMarkPaid} onAddBill={billing.onAddBill}>
                <ReminderPrompt />
              </BillList>
            </div>
          )}
          <DueRemindersCard />
        </div>

        {recent.length > 0 && <RecentList items={recent} className="min-w-0 self-start lg:col-start-1" />}
      </div>

      {billing.overlay}
    </div>
  );
}
