import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronDownIcon, ChevronLeftIcon } from "@/design-system/icons";
import { cx } from "@/design-system/utils/cx";

/** "About this" disclosure: longer explanations stay one tap away instead of on the page. */
export function AboutThis({ children, label = "About this", className }: { children: ReactNode; label?: string; className?: string }) {
  return (
    <details className={cx("group", className)}>
      <summary className="inline-flex min-h-touch cursor-pointer list-none items-center gap-1 rounded-md text-sm text-muted hover:text-text [&::-webkit-details-marker]:hidden">
        {label}
        <ChevronDownIcon size={16} className="transition-transform duration-[var(--pv-dur-fast)] group-open:rotate-180" />
      </summary>
      <div className="max-w-prose pb-2 text-sm text-pretty text-muted">{children}</div>
    </details>
  );
}

/** Page header for a settings sub-page; on phones it carries a back link. Long descriptions sit behind "About this". */
export function SettingsHeader({ title, description }: { title: string; description?: ReactNode }) {
  return (
    <header className="mb-6">
      <Link
        href="/settings"
        className="-ml-2 mb-2 inline-flex min-h-touch items-center gap-1 rounded-md px-2 text-sm text-muted hover:text-text lg:hidden"
      >
        <ChevronLeftIcon size={18} />
        Settings
      </Link>
      <h1 className="font-display text-3xl font-semibold tracking-tight text-balance text-text">{title}</h1>
      {description ? <AboutThis className="mt-1">{description}</AboutThis> : null}
    </header>
  );
}

/** A titled group of settings separated from the previous one by a hairline rule. */
export function SettingsSection({
  id,
  title,
  description,
  action,
  tone = "default",
  children,
}: {
  id?: string;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  tone?: "default" | "danger";
  children?: ReactNode;
}) {
  const headingId = id ? `${id}-title` : undefined;
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={cx(
        "scroll-mt-6 border-t py-7 first-of-type:border-t-0 first-of-type:pt-0",
        tone === "danger" ? "border-danger" : "border-border",
      )}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <div className="min-w-0 flex-1">
          <h2 id={headingId} className={cx("text-lg font-semibold", tone === "danger" ? "text-danger" : "text-text")}>
            {title}
          </h2>
          {description ? <p className="mt-0.5 max-w-prose text-sm text-pretty text-subtle">{description}</p> : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      {children}
    </section>
  );
}

/** Ledger of facts: hairline-ruled label/value pairs with tabular numerals. */
export function FactList({ items }: { items: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="divide-y divide-border border-y border-border text-sm">
      {items.map((item) => (
        <div key={item.label} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-3">
          <dt className="text-muted">{item.label}</dt>
          <dd className="tabular text-right text-text">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Review-only `?state=` search param used to preview list states. */
export type ViewState = "default" | "empty" | "loading" | "error";
export function readViewState(value: string | string[] | undefined): ViewState {
  const v = Array.isArray(value) ? value[0] : value;
  return v === "empty" || v === "loading" || v === "error" ? v : "default";
}
export type SearchParams = Promise<Record<string, string | string[] | undefined>>;
