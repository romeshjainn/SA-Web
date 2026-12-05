import { Group, Section } from "./layout-parts";

const TYPE_SCALE = [
  { token: "text-3xl", cls: "text-3xl" },
  { token: "text-2xl", cls: "text-2xl" },
  { token: "text-xl", cls: "text-xl" },
  { token: "text-lg", cls: "text-lg" },
  { token: "text-base", cls: "text-base" },
  { token: "text-sm", cls: "text-sm" },
  { token: "text-xs", cls: "text-xs" },
] as const;

const SURFACES = [
  { name: "surface", cls: "bg-surface" },
  { name: "raised", cls: "bg-raised" },
  { name: "sunken", cls: "bg-sunken" },
  { name: "overlay", cls: "bg-overlay" },
] as const;

const INK = [
  { name: "text", cls: "bg-text" },
  { name: "muted", cls: "bg-muted" },
  { name: "subtle", cls: "bg-subtle" },
  { name: "border", cls: "bg-border" },
  { name: "border-strong", cls: "bg-border-strong" },
  { name: "focus", cls: "bg-focus" },
] as const;

const ACCENT = [
  { name: "accent", cls: "bg-accent" },
  { name: "accent-hover", cls: "bg-accent-hover" },
  { name: "accent-soft", cls: "bg-accent-soft" },
  { name: "accent-contrast", cls: "bg-accent-contrast" },
] as const;

const SEMANTIC = [
  { name: "success", cls: "bg-success" },
  { name: "success-soft", cls: "bg-success-soft" },
  { name: "warning", cls: "bg-warning" },
  { name: "warning-soft", cls: "bg-warning-soft" },
  { name: "danger", cls: "bg-danger" },
  { name: "danger-soft", cls: "bg-danger-soft" },
] as const;

const SPACING = [
  { token: "1 · 4px", cls: "w-1" },
  { token: "2 · 8px", cls: "w-2" },
  { token: "3 · 12px", cls: "w-3" },
  { token: "4 · 16px", cls: "w-4" },
  { token: "6 · 24px", cls: "w-6" },
  { token: "8 · 32px", cls: "w-8" },
  { token: "12 · 48px", cls: "w-12" },
  { token: "16 · 64px", cls: "w-16" },
  { token: "touch · 44px", cls: "w-touch" },
] as const;

const RADII = [
  { token: "rounded-sm", cls: "rounded-sm" },
  { token: "rounded-md", cls: "rounded-md" },
  { token: "rounded-lg", cls: "rounded-lg" },
  { token: "rounded-pill", cls: "rounded-pill" },
] as const;

function Swatches({ items }: { items: readonly { name: string; cls: string }[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {items.map((s) => (
        <li key={s.name} className="flex min-w-0 flex-col gap-2">
          <span aria-hidden="true" className={`h-14 rounded-md border border-border ${s.cls}`} />
          <span className="truncate font-mono text-xs text-muted">--pv-{s.name}</span>
        </li>
      ))}
    </ul>
  );
}

export function TypographySection() {
  return (
    <Section id="typography" title="Typography" intro="Three faces per direction: display for headings and large figures, sans for the interface, mono for secrets and identifiers.">
      <Group title="Display">
        <p className="font-display text-3xl font-semibold tracking-tight text-text">Quiet, precise, private.</p>
        <p className="mt-2 font-display text-2xl text-muted tabular">₹12,34,567.00</p>
      </Group>
      <Group title="Sans">
        <p className="max-w-prose text-base text-text">
          Your passport expires in 42 days. Renewal takes about three weeks, so start this month. Everything here stays
          encrypted until you choose to reveal it.
        </p>
      </Group>
      <Group title="Mono" note="Glyphs that are easy to confuse must stay distinct.">
        <p className="font-mono text-xl break-all text-text">0O o 1lI| 5S 8B 2Z rn m</p>
        <p className="mt-2 font-mono text-base break-all text-muted">Kx7-0Ol1-Il9q-aZ2s</p>
      </Group>
      <Group title="Scale" note="Fluid between 360px and 1440px.">
        <ul className="flex flex-col gap-3">
          {TYPE_SCALE.map((t) => (
            <li key={t.token} className="flex min-w-0 items-baseline gap-4">
              <span className="w-20 shrink-0 font-mono text-xs text-subtle">{t.token}</span>
              <span className={`${t.cls} min-w-0 truncate text-text`}>Renewal reminder</span>
            </li>
          ))}
        </ul>
      </Group>
    </Section>
  );
}

export function ColourSection() {
  return (
    <Section id="colour" title="Colour" intro="Semantic tokens in the current theme and direction. Light and dark are authored separately, never inverted.">
      <Group title="Surfaces">
        <Swatches items={SURFACES} />
      </Group>
      <Group title="Ink and lines">
        <Swatches items={INK} />
      </Group>
      <Group title="Accent">
        <Swatches items={ACCENT} />
      </Group>
      <Group title="Status">
        <Swatches items={SEMANTIC} />
      </Group>
    </Section>
  );
}

export function SpaceSection() {
  return (
    <Section id="space" title="Space, radii, shadow">
      <Group title="Spacing" note="Tailwind's 4px step; touch targets are 44px.">
        <ul className="flex flex-col gap-2">
          {SPACING.map((s) => (
            <li key={s.token} className="flex items-center gap-4">
              <span className="w-24 shrink-0 font-mono text-xs text-subtle">{s.token}</span>
              <span aria-hidden="true" className={`h-3 rounded-sm bg-accent ${s.cls}`} />
            </li>
          ))}
        </ul>
      </Group>
      <Group title="Radii">
        <ul className="flex flex-wrap gap-4">
          {RADII.map((r) => (
            <li key={r.token} className="flex flex-col items-center gap-2">
              <span aria-hidden="true" className={`size-16 border border-border-strong bg-raised ${r.cls}`} />
              <span className="font-mono text-xs text-subtle">{r.token}</span>
            </li>
          ))}
        </ul>
      </Group>
      <Group title="Shadows" note="Used sparingly: raised controls and floating layers only.">
        <ul className="flex flex-wrap gap-6">
          {(["shadow-1", "shadow-2"] as const).map((s) => (
            <li key={s} className="flex flex-col items-center gap-2">
              <span aria-hidden="true" className={`h-16 w-28 rounded-md bg-raised ${s}`} />
              <span className="font-mono text-xs text-subtle">{s}</span>
            </li>
          ))}
        </ul>
      </Group>
    </Section>
  );
}
