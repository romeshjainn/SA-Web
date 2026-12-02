"use client";

import { Plus, Vault } from "lucide-react";
import { useItemMeta, useVault } from "@/lib/vault-store";
import { useVaultSession } from "@/lib/vault/session-provider";
import { getCounts, getExpiringItems, getRecentItems, totalItems } from "@/lib/selectors";
import { getBills, isOpenBill } from "@/lib/card-bills";
import { upcomingReminders } from "@/lib/important-dates";
import { securityScore } from "@/lib/security-score";
import { useToday } from "@/lib/use-today";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/common/empty-state";
import { QuickAddMenu } from "@/components/layout/quick-add-menu";
import { AttentionList } from "@/components/dashboard/attention-list";
import { CategoryGrid } from "@/components/dashboard/category-grid";
import { DUE_WINDOW_DAYS, DueRemindersCard } from "@/components/dashboard/due-reminders-card";
import { HomeHero } from "@/components/dashboard/home-hero";
import { MoneySummaryCard } from "@/components/dashboard/money-summary-card";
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
  const [show, toggleShow] = useShowAmounts();
  const billing = useBillActions();
  const cardBills = getBills(state.creditCards, useToday()).filter(
    (bill) => isOpenBill(bill) && bill.daysLeft !== undefined && bill.daysLeft <= DUE_WINDOW_DAYS
  );
  const reminders = upcomingReminders(state.reminders, now, DUE_WINDOW_DAYS);
  const reminderBills = reminders.filter((reminder) => reminder.bill).length;
  const expiring = getExpiringItems(state);
  const expired = expiring.filter((item) => item.status.tone === "expired").length;
  const empty = totalItems(state) === 0;
  const recent = getRecentItems(state, meta);

  return (
    <div className="space-y-6 md:space-y-8">
      <HomeHero
        firstName={state.profile.name.split(/\s+/)[0]}
        empty={empty}
        summary={{ bills: cardBills.length + reminderBills, dates: reminders.length - reminderBills, renewals: expiring.length, expired }}
        security={securityScore({
          credentials: state.credentials,
          hasRecoveryKey: session.hasRecoveryKey,
          autoLockMinutes: session.autoLockMinutes,
          stayUnlocked: session.stayUnlocked,
        })}
      />

      {empty ? (
        <EmptyState icon={Vault} title="Nothing stored yet" description="Add your first document, card or password to see it here.">
          <QuickAddMenu align="center">
            <Button className="h-11 gap-1.5 px-4 md:h-9">
              <Plus aria-hidden />
              Add item
            </Button>
          </QuickAddMenu>
        </EmptyState>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2 lg:items-start lg:gap-4">
          <div id="home-bills" className="min-w-0 scroll-mt-20 space-y-4">
            <DueRemindersCard />
            <BillList cards={state.creditCards} show={show} limit={3} openOnly onMarkPaid={billing.onMarkPaid} onAddBill={billing.onAddBill}>
              <ReminderPrompt />
            </BillList>
          </div>
          <div className="min-w-0 space-y-6 lg:space-y-4">
            <AttentionList id="home-renewals" items={expiring} limit={4} className="scroll-mt-20" />
            <MoneySummaryCard show={show} onToggle={toggleShow} />
          </div>
        </div>
      )}

      <CategoryGrid counts={getCounts(state)} />

      {recent.length > 0 && <RecentList items={recent} />}

      {billing.overlay}
    </div>
  );
}
