import type { ReactNode } from "react";
import { cx } from "@/design-system/utils/cx";

/* Private layout building blocks shared by the state components (not part of the public API). */

export type HeadingLevel = 2 | 3 | 4;
export type Tone = "neutral" | "accent" | "success" | "warning" | "danger";

const toneClass: Record<Tone, string> = {
  neutral: "bg-sunken text-muted",
  accent: "bg-accent-soft text-accent",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
};

export interface StateShellProps {
  icon?: ReactNode;
  tone?: Tone;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  level?: HeadingLevel;
  role?: "status" | "alert";
  className?: string;
  children?: ReactNode;
}

/** Centred full-panel layout: icon badge, heading, one line of copy, one action. */
export function StateShell({
  icon,
  tone = "neutral",
  title,
  description,
  action,
  level = 2,
  role,
  className,
  children,
}: StateShellProps) {
  const Heading = `h${level}` as const;
  return (
    <section
      role={role}
      className={cx("mx-auto flex max-w-sm flex-col items-center px-4 py-12 text-center sm:py-16", className)}
    >
      {icon ? (
        <span className={cx("mb-4 inline-flex size-12 items-center justify-center rounded-pill", toneClass[tone])}>
          {icon}
        </span>
      ) : null}
      <Heading className="font-display text-xl text-balance break-words text-text">{title}</Heading>
      {description ? <p className="mt-2 text-sm text-pretty break-words text-muted">{description}</p> : null}
      {children}
      {action ? <div className="mt-6">{action}</div> : null}
    </section>
  );
}

export interface NoticeProps {
  icon: ReactNode;
  tone: Tone;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  role?: "status" | "alert";
  className?: string;
}

/** Inline, full-width notice row (banners above content). */
export function Notice({ icon, tone, title, description, action, role = "status", className }: NoticeProps) {
  return (
    <div
      role={role}
      className={cx(
        "flex flex-wrap items-center gap-x-3 gap-y-2 rounded-md border border-border bg-raised px-4 py-3",
        className,
      )}
    >
      <span className={cx("inline-flex size-8 shrink-0 items-center justify-center rounded-pill", toneClass[tone])}>
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium break-words text-text">{title}</p>
        {description ? <p className="text-sm break-words text-muted">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
