"use client";

import Link from "next/link";
import { CalendarClock, ChevronRight, CircleCheck, FileWarning, ReceiptText, type LucideIcon } from "lucide-react";
import type { SecurityScore } from "@/lib/security-score";
import { plural } from "@/lib/format";
import { ScoreRing } from "@/components/dashboard/score-ring";

export type HomeSummary = { bills: number; dates: number; renewals: number; expired: number };

type HomeHeroProps = { firstName: string; empty: boolean; summary: HomeSummary; security: SecurityScore };

const chipClass =
  "press flex min-h-11 items-center gap-2 rounded-full bg-hero-foreground/15 px-3.5 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-hero-foreground";

export function HomeHero({ firstName, empty, summary, security }: HomeHeroProps) {
  const { bills, dates, renewals, expired } = summary;
  const soon = renewals - expired;
  const chips: { text: string; href: string; icon: LucideIcon }[] = [];
  if (bills > 0) chips.push({ text: `${plural(bills, "bill")} due this week`, href: "#home-bills", icon: ReceiptText });
  if (dates > 0) chips.push({ text: `${plural(dates, "date")} this week`, href: "#home-dates", icon: CalendarClock });
  if (expired > 0) chips.push({ text: `${expired} expired`, href: "#home-renewals", icon: FileWarning });
  if (soon > 0) chips.push({ text: `${soon} expiring soon`, href: "#home-renewals", icon: FileWarning });
  const tip = security.tips[0];

  return (
    <section aria-label="Summary" className="rounded-2xl bg-linear-to-br from-hero-from to-hero-to p-4 text-hero-foreground shadow-card md:p-6">
      <h2 className="text-xl font-semibold tracking-tight md:text-2xl">Welcome back{firstName ? `, ${firstName}` : ""}</h2>
      {empty ? (
        <p className="mt-1 text-sm">Your vault is empty. Tap Add to save your first item.</p>
      ) : chips.length === 0 ? (
        <p className="mt-2 flex items-center gap-2 text-sm">
          <CircleCheck className="size-4 shrink-0" aria-hidden />
          Nothing is due this week.
        </p>
      ) : (
        <ul className="mt-3 flex flex-wrap gap-2">
          {chips.map(({ text, href, icon: Icon }) => (
            <li key={text}>
              <a href={href} className={chipClass}>
                <Icon className="size-4" aria-hidden />
                {text}
              </a>
            </li>
          ))}
        </ul>
      )}
      {!empty && (
        <div className="mt-4 flex items-center gap-4 border-t border-hero-foreground/20 pt-4">
          <ScoreRing score={security.score} />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">
              Security score: {security.label}
              <span className="sr-only"> ({security.score} out of 100)</span>
            </p>
            {tip ? (
              <Link
                href={tip.href}
                className="flex min-h-11 items-center gap-1 rounded-md text-sm underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-hero-foreground"
              >
                {tip.text}
                <ChevronRight className="size-4 shrink-0" aria-hidden />
              </Link>
            ) : (
              <p className="mt-0.5 text-sm">No problems found.</p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
