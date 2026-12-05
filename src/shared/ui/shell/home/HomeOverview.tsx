"use client";

import Link from "next/link";
import { useState } from "react";
import { COMING_UP, NET_WORTH, NUDGES, RECENTLY_VIEWED_IDS } from "@/design-data/home";
import { ITEM_TYPES, VAULT_ITEMS, type VaultItem } from "@/design-data/search";
import { ArrowUpRightIcon, ChevronRightIcon, EyeIcon, EyeOffIcon, ShieldIcon, XIcon } from "@/design-system/icons";
import { AllocationBar, IconButton, MoneyText, formatMoney } from "@/design-system/primitives";
import { cx } from "@/design-system/utils/cx";
import { NavIcon } from "../nav-icons";

const INR0 = { maximumFractionDigits: 0 } as const;
const TILE_TINTS = [
  "bg-tint-1-soft text-tint-1-ink",
  "bg-tint-2-soft text-tint-2-ink",
  "bg-tint-3-soft text-tint-3-ink",
  "bg-tint-4-soft text-tint-4-ink",
  "bg-tint-5-soft text-tint-5-ink",
  "bg-tint-6-soft text-tint-6-ink",
] as const;

const typeIndex = (item: VaultItem) => Math.max(0, ITEM_TYPES.findIndex((t) => t.id === item.type));

/** Single-series trend line: no axes, one image with a plain summary. */
function Sparkline({ values, label }: { values: number[]; label: string }) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const last = values.length - 1;
  const pts = values.map((v, i) => `${((i / last) * 100).toFixed(2)},${(30 - ((v - min) / span) * 26).toFixed(2)}`);
  const end = pts[last]?.split(",") ?? ["100", "4"];
  return (
    <svg viewBox="-2 0 104 34" preserveAspectRatio="none" role="img" aria-label={label} className="h-16 w-full overflow-visible">
      <polygon points={`0,34 ${pts.join(" ")} 100,34`} className="fill-accent-soft" />
      <polyline
        points={pts.join(" ")}
        fill="none"
        className="stroke-accent"
        strokeWidth={2}
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      <circle cx={end[0]} cy={end[1]} r={3} className="fill-accent stroke-surface" strokeWidth={2} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function NetWorth() {
  const [hidden, setHidden] = useState(false);
  const assets = NET_WORTH.breakdown.filter((b) => b.amount > 0).map((b) => ({ id: b.label, label: b.label, value: b.amount }));
  return (
    <section aria-labelledby="home-networth" className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_16rem] lg:items-end">
      <div>
        <div className="flex items-center gap-1">
          <h2 id="home-networth" className="text-sm text-muted">
            Net worth
          </h2>
          <IconButton
            label={hidden ? "Show amounts" : "Hide amounts"}
            aria-pressed={hidden}
            icon={hidden ? <EyeIcon size={16} /> : <EyeOffIcon size={16} />}
            onClick={() => setHidden((h) => !h)}
            className="text-subtle"
          />
        </div>
        <p className="font-display text-display font-semibold text-text tabular">
          {hidden ? <span className="tracking-widest">₹ ••••••</span> : <MoneyText amount={NET_WORTH.total} format={INR0} />}
        </p>
        <p className="mt-3 flex items-center gap-1.5 text-sm text-success tabular">
          <ArrowUpRightIcon size={16} />
          {hidden ? "••••" : <MoneyText amount={NET_WORTH.changeAmount} tone="neutral" format={INR0} />}
          <span className="text-muted">({NET_WORTH.changePercent}%) this month</span>
        </p>
      </div>

      <div>
        <Sparkline
          values={NET_WORTH.trend.map((t) => t.value)}
          label={`Net worth over the last 12 months, rising from ${NET_WORTH.trend[0]?.label} to ${NET_WORTH.trend.at(-1)?.label}.`}
        />
        <p className="mt-1 flex justify-between text-xs text-subtle">
          <span>{NET_WORTH.trend[0]?.label}</span>
          <span>{NET_WORTH.trend.at(-1)?.label}</span>
        </p>
      </div>

      <div className="lg:col-span-2">
        <AllocationBar items={assets} format={(v) => formatMoney(v, "INR", "en-IN", INR0)} label="What you own" hideValues={hidden} maxParts={3} />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-6 border-t border-border pt-3 text-sm">
          <span className="text-muted">
            You owe{" "}
            <span className="text-text tabular">{hidden ? "••••" : <MoneyText amount={NET_WORTH.liabilities} format={INR0} />}</span> on cards and
            loans
          </span>
          <Link href="/money" className="flex min-h-touch items-center gap-1 text-text hover:text-accent">
            Money
            <ChevronRightIcon size={16} />
          </Link>
        </div>
      </div>
    </section>
  );
}

function ComingUpList() {
  return (
    <section aria-labelledby="home-coming-up">
      <h2 id="home-coming-up" className="flex min-h-touch items-center font-display text-xl font-semibold text-text">
        Coming up
      </h2>
      <ol className="mt-3 flex flex-col gap-2">
        {COMING_UP.slice(0, 4).map((r) => {
          const [day, month] = r.date.split(" ");
          return (
            <li key={r.id}>
              <Link href={r.href} className="flex min-h-16 items-center gap-4 rounded-md py-1.5 pr-2 hover:bg-sunken">
                <span
                  className={cx(
                    "flex w-14 shrink-0 flex-col items-center rounded-md py-1.5",
                    r.urgent ? "bg-warning-soft text-warning" : "bg-sunken text-text",
                  )}
                >
                  <span className="font-display text-xl leading-none font-semibold tabular">{day}</span>
                  <span className="mt-0.5 text-xs">{month}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-base text-text">{r.title}</span>
                  <span className="block truncate text-sm text-muted">{r.relative}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Recent() {
  const recent = RECENTLY_VIEWED_IDS.map((id) => VAULT_ITEMS.find((i) => i.id === id)).filter((i): i is VaultItem => !!i);
  if (recent.length === 0) return null;
  return (
    <section aria-labelledby="home-recent">
      <h2 id="home-recent" className="flex min-h-touch items-center font-display text-xl font-semibold text-text">
        Recent
      </h2>
      <ul className="mt-3 flex flex-col gap-2">
        {recent.slice(0, 4).map((item) => (
          <li key={item.id}>
            <Link href={item.href} className="flex min-h-16 items-center gap-4 rounded-md py-1.5 pr-2 hover:bg-sunken">
              <span className={cx("flex size-14 shrink-0 items-center justify-center rounded-md", TILE_TINTS[typeIndex(item) % TILE_TINTS.length])}>
                <NavIcon name={ITEM_TYPES[typeIndex(item)]?.icon} label={item.title} size={22} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-base text-text">{item.title}</span>
                <span className="block truncate text-sm text-muted">{item.subtitle}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function SecurityNudge() {
  const [index, setIndex] = useState(0);
  const nudge = NUDGES[index];
  if (!nudge) return null;
  return (
    <aside aria-label="Security" className="flex min-h-touch items-center gap-3 rounded-md bg-warning-soft py-1 pr-1 pl-4">
      <ShieldIcon size={18} className="shrink-0 text-warning" />
      <Link href={nudge.href} className="min-w-0 flex-1 truncate py-2 text-sm text-text hover:underline">
        {nudge.title}
      </Link>
      <IconButton label="Dismiss for now" icon={<XIcon size={16} />} onClick={() => setIndex((i) => i + 1)} />
    </aside>
  );
}

/** The home overview (design pass: synthetic data, local state only). */
export function HomeOverview() {
  return (
    <div className="mt-8 flex flex-col gap-12 pb-28">
      <SecurityNudge />
      <NetWorth />
      <div className="grid gap-12 md:grid-cols-2 md:gap-10">
        <ComingUpList />
        <Recent />
      </div>
    </div>
  );
}
