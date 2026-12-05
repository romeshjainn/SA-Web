"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { IconButton, PaymentCard, SecretText, type CardNetwork } from "@/design-system/primitives";
import { CopyIcon, EyeIcon, EyeOffIcon } from "@/design-system/icons";
import { useToast } from "@/design-system/overlays";
import { cx } from "@/design-system/utils/cx";
import { DESIGN_TODAY, type CardNetworkName, type CreditCard, type VaultCard } from "@/design-data/cards";

export const NETWORK_LABEL: Record<CardNetworkName, string> = {
  visa: "Visa",
  mastercard: "Mastercard",
  amex: "American Express",
  rupay: "RuPay",
  discover: "Discover",
  maestro: "Maestro",
  unknown: "Other",
};

/** PaymentCard has no Maestro mark yet; it renders as the neutral "Card" mark. */
export function visualNetwork(n: CardNetworkName): CardNetwork {
  return n === "maestro" ? "unknown" : n;
}

export function last4(card: Pick<VaultCard, "number">) {
  return card.number.slice(-4);
}

export function groupNumber(num: string) {
  if (num.length === 15) return `${num.slice(0, 4)} ${num.slice(4, 10)} ${num.slice(10)}`;
  return num.replace(/(.{4})/g, "$1 ").trim();
}

/** Fake BIN detection for the design: first digits only. */
export function detectNetwork(digits: string): CardNetworkName | null {
  if (/^3[47]/.test(digits)) return "amex";
  if (/^4/.test(digits)) return "visa";
  if (/^(5[1-5]|2[2-7])/.test(digits)) return "mastercard";
  if (/^(60|65|81|82|508)/.test(digits)) return digits.startsWith("6011") ? "discover" : "rupay";
  if (/^(50|56|57|58|67)/.test(digits)) return "maestro";
  return null;
}

export function luhnOk(digits: string) {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return digits.length >= 12 && sum % 10 === 0;
}

const DAY = 86_400_000;
export function daysFromToday(iso: string) {
  return Math.round((Date.parse(iso) - Date.parse(DESIGN_TODAY)) / DAY);
}

export function formatDate(iso: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }) {
  return new Intl.DateTimeFormat("en-IN", { ...opts, timeZone: "UTC" }).format(new Date(iso));
}

export function relativeDays(iso: string) {
  const d = daysFromToday(iso);
  if (d === 0) return "today";
  if (d === 1) return "tomorrow";
  if (d === -1) return "yesterday";
  return d > 0 ? `in ${d} days` : `${-d} days ago`;
}

export function utilisation(card: CreditCard) {
  return card.creditLimit > 0 ? card.outstanding / card.creditLimit : 0;
}

export function CardVisual({ card, className }: { card: VaultCard; className?: string }) {
  return (
    <PaymentCard
      network={visualNetwork(card.network)}
      last4={last4(card)}
      holder={card.holder}
      expiry={card.expiry}
      bankName={card.bankName}
      tone={card.tone}
      className={className}
    />
  );
}

/*
 * Back face. DOCUMENTED EXCEPTION (same as PaymentCard): card visuals carry their own palette.
 * Values mirror PaymentCard's palettes until the shared renderer gains a back face (Phase 08).
 */
const BACK_BG: Record<string, [string, string]> = {
  visa: ["#1b2a5e", "#f6f3ec"],
  mastercard: ["#2c2826", "#f6f1ea"],
  amex: ["#1d5a6c", "#f4f8f8"],
  rupay: ["#174d40", "#f3f5ef"],
  discover: ["#f2ece2", "#1f1c18"],
  unknown: ["#3a3936", "#f2f0ec"],
  ink: ["#18191b", "#f1eee8"],
  paper: ["#f7f4ee", "#1f1d1a"],
};

export function CardBack({ card, cvvRevealed }: { card: VaultCard; cvvRevealed: boolean }) {
  const key = card.tone === "network" ? visualNetwork(card.network) : card.tone;
  const [bg, fg] = BACK_BG[key] ?? ["#3a3936", "#f2f0ec"];
  return (
    <div
      role="img"
      aria-label={`Back of ${card.bankName} card. ${card.cvv ? (cvvRevealed ? "CVV shown" : "CVV hidden") : "CVV not stored"}`}
      style={{ "--card-bg": bg, "--card-fg": fg } as CSSProperties}
      className="@container relative aspect-[85.6/53.98] w-full max-w-[380px] overflow-hidden rounded-[12px] border border-[color:color-mix(in_srgb,var(--card-fg)_14%,transparent)] bg-[var(--card-bg)] text-[color:var(--card-fg)] select-none"
    >
      <div aria-hidden="true" className="absolute inset-0 flex flex-col">
        <span className="mt-[8cqw] block h-[11cqw] w-full bg-[color:color-mix(in_srgb,var(--card-fg)_82%,black)]" />
        <div className="mt-[5cqw] flex items-center gap-[3cqw] px-[6cqw]">
          <span className="h-[9cqw] flex-1 rounded-[1cqw] bg-[color:color-mix(in_srgb,var(--card-fg)_88%,transparent)]" />
          <span className="flex h-[9cqw] min-w-[16cqw] items-center justify-center rounded-[1cqw] bg-[color:color-mix(in_srgb,var(--card-fg)_96%,transparent)] px-[2cqw] font-mono text-[4.4cqw] text-[color:var(--card-bg)] tabular">
            {card.cvv ? (cvvRevealed ? card.cvv : "•••") : "—"}
          </span>
        </div>
        <p className="mt-auto px-[6cqw] pb-[5cqw] text-[2.8cqw] leading-snug opacity-80">
          Lost this card? Call {card.bankName} on {card.helpline}. This card remains the property of the issuer.
        </p>
      </div>
    </div>
  );
}

/** Front/back with a flip. Motion uses --pv-dur-slow, which is 0 under reduced motion. */
export function FlipCard({ card, flipped, cvvRevealed }: { card: VaultCard; flipped: boolean; cvvRevealed: boolean }) {
  return (
    <div className="w-full max-w-[380px] [perspective:1200px]">
      <div
        className={cx(
          "relative grid transition-transform duration-[var(--pv-dur-slow)] ease-pv [transform-style:preserve-3d]",
          flipped && "[transform:rotateY(180deg)]",
        )}
      >
        <div className="col-start-1 row-start-1 [backface-visibility:hidden]" aria-hidden={flipped}>
          <CardVisual card={card} />
        </div>
        <div className="col-start-1 row-start-1 [backface-visibility:hidden] [transform:rotateY(180deg)]" aria-hidden={!flipped}>
          <CardBack card={card} cvvRevealed={cvvRevealed} />
        </div>
      </div>
    </div>
  );
}

/** One labelled value row in a hairline list. */
export function Row({ label, children, action }: { label: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex min-h-14 items-center gap-3 py-2">
      <dt className="w-32 shrink-0 text-sm text-muted">{label}</dt>
      <dd className="min-w-0 flex-1 text-text">{children}</dd>
      {action ? <div className="flex shrink-0 items-center">{action}</div> : null}
    </div>
  );
}

export function CopyButton({ label, value }: { label: string; value: string }) {
  const { toast } = useToast();
  return (
    <IconButton
      label={`Copy ${label.toLowerCase()}`}
      icon={<CopyIcon size={18} />}
      onClick={() => {
        void value;
        toast({ title: `${label} copied`, description: "Clipboard clears in 30 seconds.", tone: "success" });
      }}
    />
  );
}

/**
 * Masked secret row: reveal (asks for confirmation once via `requestReveal`), auto-hide after 30s, copy.
 */
export function SecretRow({
  label,
  value,
  tail = 0,
  display,
  revealed,
  onRevealedChange,
}: {
  label: string;
  value: string;
  tail?: number;
  display?: string;
  revealed: boolean;
  onRevealedChange: (next: boolean) => void;
}) {
  useEffect(() => {
    if (!revealed) return;
    const t = setTimeout(() => onRevealedChange(false), 30_000);
    return () => clearTimeout(t);
  }, [revealed, onRevealedChange]);
  return (
    <Row
      label={label}
      action={
        <>
          <IconButton
            label={`Show ${label.toLowerCase()}`}
            aria-pressed={revealed}
            icon={revealed ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
            onClick={() => onRevealedChange(!revealed)}
          />
          <CopyButton label={label} value={value} />
        </>
      }
    >
      <SecretText value={display ?? value} revealed={revealed} visibleTail={tail} label={label} className="text-base" />
    </Row>
  );
}

/** Utilisation meter: share of limit used, with the 30% guide mark. Text carries the value. */
export function UtilisationMeter({ ratio, compact = false }: { ratio: number; compact?: boolean }) {
  const pct = Math.round(ratio * 100);
  const tone = ratio > 0.7 ? "bg-danger" : ratio > 0.3 ? "bg-warning" : "bg-accent";
  const word = ratio > 0.7 ? "High" : ratio > 0.3 ? "Moderate" : "Low";
  return (
    <div className="w-full">
      {!compact ? (
        <div className="mb-1.5 flex items-baseline justify-between text-sm">
          <span className="text-muted">Utilisation</span>
          <span className="text-text tabular">
            {pct}% <span className="text-muted">· {word}</span>
          </span>
        </div>
      ) : null}
      <div
        role="meter"
        aria-label="Credit utilisation"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-valuetext={`${pct}%, ${word.toLowerCase()}`}
        className="relative h-2 w-full overflow-hidden rounded-pill bg-sunken"
      >
        <span className={cx("absolute inset-y-0 left-0 rounded-pill", tone)} style={{ width: `${Math.min(100, pct)}%` }} />
        <span aria-hidden="true" className="absolute inset-y-0 left-[30%] w-px bg-border-strong" />
      </div>
      {compact ? <span className="mt-1 block text-xs text-muted tabular">{pct}% used</span> : null}
    </div>
  );
}
