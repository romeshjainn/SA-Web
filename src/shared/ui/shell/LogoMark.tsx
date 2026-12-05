import { cx } from "@/design-system/utils/cx";

/**
 * The Personal Vault mark (same geometry as public/icons/icon.svg: a ring and a keyhole on a
 * rounded square), drawn inline with theme tokens so it inverts correctly in dark mode.
 * Decorative: the adjacent wordmark or link label carries the name.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 512 512" aria-hidden="true" focusable="false" className={cx("size-8 shrink-0", className)}>
      <rect width="512" height="512" rx="112" className="fill-text" />
      <circle cx="256" cy="256" r="136" fill="none" strokeWidth="14" className="stroke-surface" />
      <circle cx="256" cy="232" r="40" className="fill-surface" />
      <path d="M238 252 L274 252 L284 320 Q285 328 277 328 L235 328 Q227 328 228 320 Z" className="fill-surface" />
    </svg>
  );
}
