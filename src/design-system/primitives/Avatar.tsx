import type { ComponentProps } from "react";
import { cx } from "../utils/cx";

/** Category tint pairs (soft fill + readable ink); no status colours, so a name never reads as an error. */
const TINTS = [
  "bg-tint-1-soft text-tint-1-ink",
  "bg-tint-2-soft text-tint-2-ink",
  "bg-tint-3-soft text-tint-3-ink",
  "bg-tint-4-soft text-tint-4-ink",
  "bg-tint-5-soft text-tint-5-ink",
  "bg-tint-6-soft text-tint-6-ink",
] as const;

const SIZES = { sm: "size-8 text-xs", md: "size-10 text-sm", lg: "size-12 text-base" } as const;
const SHAPES = { circle: "rounded-pill", square: "rounded-md" } as const;
const PX = { sm: 32, md: 40, lg: 48 } as const;

/** Up to two initials from a name: "Asha Rao" → "AR", "vault" → "V". */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return (first + last).toUpperCase() || "?";
}

/** Deterministic (FNV-1a) tint index so a name always gets the same colour. */
export function tintIndex(name: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < name.length; i += 1) {
    hash ^= name.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0) % TINTS.length;
}

export interface MonogramProps extends Omit<ComponentProps<"span">, "children"> {
  /** Full name; initials are derived, the full name is the accessible label. */
  name: string;
  size?: keyof typeof SIZES;
  /** Circle for people, square for services and accounts. */
  shape?: keyof typeof SHAPES;
  /** Hide from assistive technology when the name is already shown next to it. */
  decorative?: boolean;
}

/** Initials on a softly tinted tile; the tint is stable per name. */
export function Monogram({ name, size = "md", shape = "circle", decorative = false, className, ...rest }: MonogramProps) {
  return (
    <span
      {...(decorative ? { "aria-hidden": true } : { role: "img", "aria-label": name })}
      className={cx(
        "inline-flex shrink-0 items-center justify-center font-semibold select-none",
        SHAPES[shape],
        SIZES[size],
        TINTS[tintIndex(name)],
        className,
      )}
      {...rest}
    >
      {initials(name)}
    </span>
  );
}

export interface AvatarProps extends MonogramProps {
  /** Optional same-origin/blob image URL; falls back to the Monogram. */
  src?: string;
}

/** Avatar: an image when `src` is given (local/blob only under the CSP), otherwise a Monogram. */
export function Avatar({ src, name, size = "md", shape = "circle", decorative = false, className }: AvatarProps) {
  if (!src) return <Monogram name={name} size={size} shape={shape} decorative={decorative} className={className} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- small local/blob avatar; next/image adds no value here.
    <img
      src={src}
      alt={decorative ? "" : name}
      width={PX[size]}
      height={PX[size]}
      className={cx("shrink-0 object-cover", SHAPES[shape], SIZES[size], className)}
    />
  );
}
