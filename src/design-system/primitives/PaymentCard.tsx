import type { CSSProperties, ReactNode } from "react";
import { cx } from "../utils/cx";

export type CardNetwork = "visa" | "mastercard" | "amex" | "rupay" | "discover" | "unknown";
export type PaymentCardTone = "network" | "ink" | "paper";

/*
 * DOCUMENTED EXCEPTION to "semantic tokens only" (docs/design/BRIEF.md: card-network visuals are the
 * main saturated colour on screen). Each palette is local to this component, exposed as CSS custom
 * properties (--card-bg/--card-fg/--card-muted/--card-mark/--card-chip) and used via var(). Solid
 * fills only — no gradients. fg on bg ≥ 7:1, muted on bg ≥ 4.5:1. Cards look the same in both themes;
 * a hairline border separates them from either surface.
 */
interface Palette {
  bg: string;
  fg: string;
  muted: string;
  mark: string;
  chip: string;
}

const NETWORK_PALETTES: Record<CardNetwork, Palette> = {
  visa: { bg: "#1b2a5e", fg: "#f6f3ec", muted: "#c3c8dc", mark: "#f3c35a", chip: "#d9c48f" },
  mastercard: { bg: "#2c2826", fg: "#f6f1ea", muted: "#cdc4ba", mark: "#f0904a", chip: "#d6c08e" },
  amex: { bg: "#1d5a6c", fg: "#f4f8f8", muted: "#c6dadf", mark: "#f4f8f8", chip: "#d7c48f" },
  rupay: { bg: "#174d40", fg: "#f3f5ef", muted: "#bfd3c9", mark: "#f2b04a", chip: "#d8c38c" },
  discover: { bg: "#f2ece2", fg: "#1f1c18", muted: "#5b544a", mark: "#9c4316", chip: "#b9a36a" },
  unknown: { bg: "#3a3936", fg: "#f2f0ec", muted: "#c9c5bd", mark: "#f2f0ec", chip: "#cdbb8a" },
};

const TONE_PALETTES: Record<Exclude<PaymentCardTone, "network">, Palette> = {
  ink: { bg: "#18191b", fg: "#f1eee8", muted: "#bab5ac", mark: "#f1eee8", chip: "#c9b88a" },
  paper: { bg: "#f7f4ee", fg: "#1f1d1a", muted: "#5b564d", mark: "#1f1d1a", chip: "#b8a46e" },
};

const NETWORK_NAMES: Record<CardNetwork, string> = {
  visa: "Visa",
  mastercard: "Mastercard",
  amex: "American Express",
  rupay: "RuPay",
  discover: "Discover",
  unknown: "Card",
};

/** Original typographic network marks (no copies of trademarked logos). */
function NetworkMark({ network }: { network: CardNetwork }): ReactNode {
  const common = "font-sans leading-none text-[color:var(--card-mark)]";
  switch (network) {
    case "visa":
      return <span className={cx(common, "text-[7cqw] font-bold tracking-wide italic")}>VISA</span>;
    case "mastercard":
      return <span className={cx(common, "text-[5cqw] font-semibold tracking-tight")}>mastercard</span>;
    case "amex":
      return (
        <span className={cx(common, "rounded-sm border-[0.4cqw] border-current px-[1.2cqw] py-[0.6cqw] text-[4.2cqw] font-bold tracking-[0.12em]")}>
          AMEX
        </span>
      );
    case "rupay":
      return <span className={cx(common, "text-[6cqw] font-bold italic")}>RuPay</span>;
    case "discover":
      return <span className={cx(common, "text-[4.6cqw] font-semibold tracking-[0.14em]")}>DISCOVER</span>;
    default:
      return <span className={cx(common, "text-[4.2cqw] font-medium tracking-[0.16em] uppercase")}>Card</span>;
  }
}

export interface PaymentCardProps {
  network: CardNetwork;
  last4: string;
  holder: string;
  /** "MM/YY". */
  expiry: string;
  bankName: string;
  /** "network" (default) uses the network's palette; "ink"/"paper" are neutral alternatives. */
  tone?: PaymentCardTone;
  className?: string;
}

/**
 * Front of a payment card at the ISO/IEC 7810 ID-1 ratio (85.6 × 53.98), fluid width.
 * Only the masked number "•••• 4242" is ever shown. Exposed to AT as one image with a summary.
 */
export function PaymentCard({ network, last4, holder, expiry, bankName, tone = "network", className }: PaymentCardProps) {
  const p = tone === "network" ? NETWORK_PALETTES[network] : TONE_PALETTES[tone];
  const vars = {
    "--card-bg": p.bg,
    "--card-fg": p.fg,
    "--card-muted": p.muted,
    "--card-mark": p.mark,
    "--card-chip": p.chip,
  } as CSSProperties;
  const name = NETWORK_NAMES[network];
  const summary = `${bankName} ${name} card ending in ${last4}, ${holder}, expires ${expiry}`;

  return (
    <div
      role="img"
      aria-label={summary}
      style={vars}
      data-network={network}
      className={cx(
        "@container relative aspect-[85.6/53.98] w-full max-w-[380px] overflow-hidden rounded-[12px]",
        "border border-[color:color-mix(in_srgb,var(--card-fg)_14%,transparent)]",
        "bg-[var(--card-bg)] text-[color:var(--card-fg)] select-none",
        className,
      )}
    >
      <div aria-hidden="true" className="absolute inset-0 flex flex-col justify-between p-[6cqw]">
        <div className="flex items-start justify-between gap-[3cqw]">
          <span className="truncate font-sans text-[4.2cqw] font-medium tracking-wide">{bankName}</span>
          <NetworkMark network={network} />
        </div>
        <div className="flex flex-col gap-[3cqw]">
          <span className="block h-[9cqw] w-[12cqw] rounded-[1.6cqw] bg-[var(--card-chip)] opacity-90" />
          <span className="font-mono text-[6cqw] tracking-[0.14em] tabular">•••• {last4}</span>
        </div>
        <div className="flex items-end justify-between gap-[4cqw]">
          <span className="min-w-0 truncate font-sans text-[3.6cqw] tracking-[0.08em] uppercase">{holder}</span>
          <span className="flex shrink-0 flex-col items-end">
            <span className="text-[2.6cqw] tracking-[0.1em] text-[color:var(--card-muted)] uppercase">Valid thru</span>
            <span className="font-mono text-[3.8cqw] tabular">{expiry}</span>
          </span>
        </div>
      </div>
    </div>
  );
}
