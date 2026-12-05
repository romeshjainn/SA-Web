"use client";

import { useEffect, useId, useRef, type MouseEvent } from "react";
import { cx } from "@/design-system/utils/cx";
import { AlertIcon } from "@/design-system/icons";

export interface ValidationIssue {
  path: string;
  message: string;
}

export interface ValidationSummaryProps {
  issues: readonly ValidationIssue[];
  /** Maps an issue path to the field's element id. Default: the path itself. */
  getFieldId?: (path: string) => string;
  /** Move focus to the summary when it appears or its issues change. Default true. */
  focusOnShow?: boolean;
  className?: string;
}

const identity = (path: string) => path;

/**
 * Error summary at the top of a form: focusable, announced, and each issue links to its field
 * and focuses it. Messages must not echo the invalid value.
 */
export function ValidationSummary({
  issues,
  getFieldId = identity,
  focusOnShow = true,
  className,
}: ValidationSummaryProps) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const signature = issues.map((issue) => `${issue.path}:${issue.message}`).join("|");

  useEffect(() => {
    if (focusOnShow && signature) ref.current?.focus();
  }, [focusOnShow, signature]);

  if (issues.length === 0) return null;

  function onLinkClick(event: MouseEvent<HTMLAnchorElement>, id: string) {
    const field = document.getElementById(id);
    if (!field) return;
    event.preventDefault();
    field.focus();
    field.scrollIntoView?.({ block: "center" });
  }

  const count = issues.length;
  return (
    <div
      ref={ref}
      role="alert"
      tabIndex={-1}
      aria-labelledby={titleId}
      className={cx(
        "rounded-md border border-danger bg-danger-soft px-4 py-3 text-text",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
        className,
      )}
    >
      <p id={titleId} className="flex items-center gap-2 text-sm font-medium text-danger">
        <AlertIcon size={18} />
        {count === 1 ? "Check 1 field" : `Check ${count} fields`}
      </p>
      <ul className="mt-2 space-y-1 pl-7 text-sm">
        {issues.map((issue) => {
          const id = getFieldId(issue.path);
          return (
            <li key={issue.path}>
              <a
                href={`#${id}`}
                onClick={(event) => onLinkClick(event, id)}
                className="inline-block py-1 text-text underline underline-offset-2 hover:text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                {issue.message}
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
