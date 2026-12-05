"use client";

import {
  createContext,
  use,
  useId,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { cx } from "../utils/cx";

interface TabsContextValue {
  baseId: string;
  value: string;
  select: (value: string) => void;
}

const TabsContext = createContext<TabsContextValue | null>(null);

function useTabs(component: string): TabsContextValue {
  const ctx = use(TabsContext);
  if (!ctx) throw new Error(`<${component}> must be used inside <Tabs>.`);
  return ctx;
}

/** Turn an arbitrary value into a safe id fragment. */
function idFragment(value: string) {
  return value.replace(/[^a-zA-Z0-9_-]/g, "_");
}

export interface TabsProps {
  value?: string;
  defaultValue: string;
  onValueChange?: (value: string) => void;
  className?: string;
  children: ReactNode;
}

/**
 * Tabs with manual activation (APG): arrow keys / Home / End move focus with a roving tabindex,
 * Enter or Space selects. Controlled (`value`) or uncontrolled (`defaultValue`).
 */
export function TabsRoot({ value, defaultValue, onValueChange, className, children }: TabsProps) {
  const baseId = useId();
  const [inner, setInner] = useState(defaultValue);
  const current = value ?? inner;
  const ctx: TabsContextValue = {
    baseId,
    value: current,
    select: (next) => {
      if (value === undefined) setInner(next);
      onValueChange?.(next);
    },
  };
  return (
    <TabsContext value={ctx}>
      <div className={className}>{children}</div>
    </TabsContext>
  );
}

export interface TabsListProps extends ComponentProps<"div"> {
  /** Accessible name for the tab list (required unless aria-labelledby is given). */
  "aria-label"?: string;
}

export function TabsList({ className, onKeyDown, ...rest }: TabsListProps) {
  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    const tabs = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]:not(:disabled)'));
    const index = tabs.findIndex((t) => t === document.activeElement);
    if (index === -1 || tabs.length === 0) return;
    let next: number | null = null;
    if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = tabs.length - 1;
    if (next === null) return;
    event.preventDefault();
    for (const [i, tab] of tabs.entries()) tab.tabIndex = i === next ? 0 : -1;
    tabs[next]?.focus();
  }
  return (
    <div
      role="tablist"
      aria-orientation="horizontal"
      onKeyDown={handleKeyDown}
      className={cx("scrollbar-none flex max-w-full gap-1 overflow-x-auto overflow-y-hidden border-b border-border", className)}
      {...rest}
    />
  );
}

export interface TabProps extends Omit<ComponentProps<"button">, "value"> {
  value: string;
}

export function Tab({ value, className, onClick, ...rest }: TabProps) {
  const ctx = useTabs("Tabs.Tab");
  const selected = ctx.value === value;
  const id = `${ctx.baseId}-tab-${idFragment(value)}`;
  return (
    <button
      type="button"
      role="tab"
      id={id}
      aria-selected={selected}
      aria-controls={`${ctx.baseId}-panel-${idFragment(value)}`}
      tabIndex={selected ? 0 : -1}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) ctx.select(value);
      }}
      className={cx(
        "relative -mb-px inline-flex min-h-touch shrink-0 items-center border-b-2 px-3 text-sm font-medium whitespace-nowrap touch-manipulation",
        "transition-colors duration-[var(--pv-dur-fast)] ease-pv disabled:opacity-50",
        selected ? "border-accent text-text" : "border-transparent text-muted hover:text-text",
        className,
      )}
      {...rest}
    />
  );
}

export interface TabPanelProps extends ComponentProps<"div"> {
  value: string;
}

export function TabPanel({ value, className, ...rest }: TabPanelProps) {
  const ctx = useTabs("Tabs.Panel");
  const selected = ctx.value === value;
  return (
    <div
      role="tabpanel"
      id={`${ctx.baseId}-panel-${idFragment(value)}`}
      aria-labelledby={`${ctx.baseId}-tab-${idFragment(value)}`}
      tabIndex={0}
      hidden={!selected}
      className={cx("pt-4", className)}
      {...rest}
    />
  );
}

type TabsCompound = typeof TabsRoot & { List: typeof TabsList; Tab: typeof Tab; Panel: typeof TabPanel };

/** Compound Tabs. From Server Components use the named parts (`TabsList`, `Tab`, `TabPanel`). */
export const Tabs: TabsCompound = Object.assign(TabsRoot, { List: TabsList, Tab, Panel: TabPanel });
