import { cx } from "@/design-system/utils/cx";
import { STRENGTH_LABEL, DESIGN_TODAY, type Strength } from "@/design-data/passwords";

const TINTS = [
  "bg-accent-soft text-accent",
  "bg-success-soft text-success",
  "bg-warning-soft text-warning",
  "bg-sunken text-text",
] as const;

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return Math.abs(h);
}

/** Favicon-free letter tile: a squared initial in the display face, tinted by name. */
export function LetterTile({ name, size = "md" }: { name: string; size?: "md" | "lg" }) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        "inline-flex shrink-0 items-center justify-center rounded-md font-display font-semibold",
        size === "lg" ? "size-12 text-xl" : "size-10 text-base",
        TINTS[hash(name) % TINTS.length],
      )}
    >
      {name.trim().charAt(0).toUpperCase()}
    </span>
  );
}

const STRENGTH_STEPS: Record<Strength, number> = { weak: 1, fair: 2, strong: 3, "very-strong": 4 };
const STRENGTH_TONE: Record<Strength, string> = {
  weak: "bg-danger",
  fair: "bg-warning",
  strong: "bg-success",
  "very-strong": "bg-success",
};

/** Four-segment strength meter; the text label carries the meaning. */
export function StrengthMeter({ strength, detail }: { strength: Strength; detail?: string }) {
  const steps = STRENGTH_STEPS[strength];
  return (
    <div className="flex items-center gap-3">
      <div className="flex w-24 gap-1" aria-hidden="true">
        {[1, 2, 3, 4].map((i) => (
          <span key={i} className={cx("h-1.5 flex-1 rounded-pill", i <= steps ? STRENGTH_TONE[strength] : "bg-border")} />
        ))}
      </div>
      <span className="text-sm text-muted">
        <span className="font-medium text-text">{STRENGTH_LABEL[strength]}</span>
        {detail ? `, ${detail}` : null}
      </span>
    </div>
  );
}

const DATE = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" });

export function formatDate(iso: string): string {
  return DATE.format(new Date(iso));
}

export function ageInDays(iso: string): number {
  return Math.floor((Date.parse(DESIGN_TODAY) - Date.parse(iso.slice(0, 10))) / 86_400_000);
}

export function relativeAge(iso: string): string {
  const d = ageInDays(iso);
  if (d < 1) return "today";
  if (d < 30) return `${d} days ago`;
  if (d < 365) return `${Math.round(d / 30)} months ago`;
  const y = Math.floor(d / 365);
  return y === 1 ? "over a year ago" : `${y} years ago`;
}
