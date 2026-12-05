import type { ReactNode } from "react";
import { AlertIcon, ClockIcon, InfoIcon } from "@/design-system/icons";
import { cx } from "@/design-system/utils/cx";

export interface AuthNoticeProps {
  tone: "danger" | "warning" | "info";
  title: string;
  children?: ReactNode;
  className?: string;
}

const tones = {
  danger: { box: "border-danger/40 bg-danger-soft", icon: "text-danger", Icon: AlertIcon },
  warning: { box: "border-warning/40 bg-warning-soft", icon: "text-warning", Icon: ClockIcon },
  info: { box: "border-border bg-sunken", icon: "text-muted", Icon: InfoIcon },
} as const;

/** Inline, non-modal notice for auth outcomes. Announced politely. */
export function AuthNotice({ tone, title, children, className }: AuthNoticeProps) {
  const t = tones[tone];
  return (
    <div
      role={tone === "info" ? "note" : "alert"}
      className={cx("flex gap-3 rounded-md border px-4 py-3 text-sm", t.box, className)}
    >
      <t.Icon size={18} className={cx("mt-0.5 shrink-0", t.icon)} />
      <div>
        <p className="font-medium text-text">{title}</p>
        {children ? <div className="mt-1 leading-relaxed text-muted">{children}</div> : null}
      </div>
    </div>
  );
}
