import type { ReactNode } from "react";
import { Skeleton } from "@/design-system/primitives";
import { LoadingState } from "@/design-system/states";

export type D5ViewState = "ready" | "empty" | "loading" | "error" | "offline" | "locked";

const STATES: readonly D5ViewState[] = ["empty", "loading", "error", "offline", "locked"];

/** Reads the `?state=` review param (design-first: lets the owner see every state). */
export function readViewState(value: string | string[] | undefined): D5ViewState {
  const v = Array.isArray(value) ? value[0] : value;
  return STATES.find((s) => s === v) ?? "ready";
}

export function D5Page({ children }: { children: ReactNode }) {
  return <div className="mx-auto w-full max-w-5xl px-4 pb-28 pt-6 sm:px-6 md:pt-10">{children}</div>;
}

export function D5PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-text">{title}</h1>
        {description ? <p className="mt-1 max-w-prose text-sm text-subtle">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}

/** Skeleton shaped like a headline figure plus a list. */
export function D5ListSkeleton({ label = "Loading…", rows = 6 }: { label?: string; rows?: number }) {
  return (
    <LoadingState label={label} className="mt-10">
      <div className="flex flex-col gap-3">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-4 w-48" />
      </div>
      <div className="mt-10 flex flex-col divide-y divide-border border-y border-border">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex items-center gap-3 py-4">
            <Skeleton shape="circle" className="size-9" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-3.5 w-2/5" />
              <Skeleton className="h-3 w-1/4" />
            </div>
            <Skeleton className="h-4 w-20" />
          </div>
        ))}
      </div>
    </LoadingState>
  );
}
