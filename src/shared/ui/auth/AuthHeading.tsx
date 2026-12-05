import type { ReactNode, Ref } from "react";
import { cx } from "@/design-system/utils/cx";

export interface AuthHeadingProps {
  title: string;
  /** Optional glyph shown in a soft accent tile above the title. */
  icon?: ReactNode;
  children?: ReactNode;
  headingRef?: Ref<HTMLHeadingElement>;
  className?: string;
}

/** Centred title + one short line, used at the top of every auth screen. */
export function AuthHeading({ title, icon, children, headingRef, className }: AuthHeadingProps) {
  return (
    <header className={cx("mb-8 flex flex-col items-center text-center", className)}>
      {icon ? (
        <span aria-hidden="true" className="mb-5 grid size-14 place-items-center rounded-pill bg-accent-soft text-accent">
          {icon}
        </span>
      ) : null}
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="font-display text-3xl leading-tight font-semibold tracking-tight text-balance text-text outline-none"
      >
        {title}
      </h1>
      {children ? <div className="mt-2 max-w-sm text-base text-pretty text-muted">{children}</div> : null}
    </header>
  );
}
