import type { ReactNode } from "react";
import { cx } from "@/design-system/utils/cx";

/** Table of contents for the style page (id → label). */
export const SECTIONS = [
  { id: "typography", label: "Typography" },
  { id: "colour", label: "Colour" },
  { id: "space", label: "Space, radii, shadow" },
  { id: "actions", label: "Actions" },
  { id: "forms", label: "Forms" },
  { id: "display", label: "Display" },
  { id: "data", label: "Tables and charts" },
  { id: "money", label: "Money and secrets" },
  { id: "cards", label: "Payment cards" },
  { id: "overlays", label: "Overlays" },
  { id: "states", label: "States" },
  { id: "pwa", label: "Install" },
] as const;

export type SectionId = (typeof SECTIONS)[number]["id"];

export function Section({ id, title, intro, children }: { id: SectionId; title: string; intro?: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-28 border-t border-border pt-10 pb-14">
      <h2 id={`${id}-title`} className="font-display text-2xl font-semibold tracking-tight text-text">
        {title}
      </h2>
      {intro ? <p className="mt-2 max-w-prose text-sm text-muted">{intro}</p> : null}
      <div className="mt-8 flex flex-col gap-10">{children}</div>
    </section>
  );
}

export function Group({ title, note, children, className }: { title: string; note?: string; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <h3 className="text-sm font-semibold text-text">{title}</h3>
      {note ? <p className="mt-1 text-sm text-muted">{note}</p> : null}
      <div className="mt-4">{children}</div>
    </div>
  );
}

/** A captioned specimen: the live component above, its state name below. */
export function Specimen({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <figure className={cx("flex min-w-0 flex-col gap-2", className)}>
      <div className="flex min-h-touch flex-wrap items-center gap-3">{children}</div>
      <figcaption className="font-mono text-xs text-subtle">{label}</figcaption>
    </figure>
  );
}
