/*
 * Synthetic sample data for the auth screens (design-first, ADR-0006). Nothing here is real:
 * the email is at example.com and the recovery keys are made up for layout only.
 */

export const SAMPLE_EMAIL = "asha@example.com";

/** 52 characters, shown as 13 groups of 4 in mono. Ambiguous glyphs (0/O, 1/l/I) are avoided. */
export const SAMPLE_RECOVERY_KEY: readonly string[] = [
  "K7QM", "3XWP", "9HTR", "VB4N", "Z2CD", "F8JY", "M6KS",
  "P3QA", "W9EX", "T5GH", "R2VN", "Y7BC", "D4UF",
];

/** The fresh key issued at the end of account recovery. */
export const SAMPLE_NEW_RECOVERY_KEY: readonly string[] = [
  "H4NB", "8TQX", "C3WM", "K9RD", "V2PY", "J6FS", "X5ZE",
  "G7UA", "N3HC", "Q8KT", "B2YW", "E6MV", "S4RP",
];

export type AuthErrorState = "wrong-password" | "rate-limited";

export function readAuthState(value: string | string[] | undefined): AuthErrorState | null {
  const v = Array.isArray(value) ? value[0] : value;
  return v === "wrong-password" || v === "rate-limited" ? v : null;
}

/** Shown in the rate-limited state. Static: the design does not count down. */
export const RATE_LIMIT_RETRY = "4 min 30 s";
export const ATTEMPTS_LEFT = 2;

export interface StrengthLevel {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
  hint: string;
}

/**
 * Fake strength scoring for the design: length only. The real build uses a proper estimator.
 */
export function scorePassword(value: string): StrengthLevel {
  const n = value.length;
  if (n === 0) return { score: 0, label: "", hint: "Use at least 12 characters. A short sentence works well." };
  if (n < 8) return { score: 1, label: "Weak", hint: "Too short. Keep going." };
  if (n < 12) return { score: 2, label: "Fair", hint: "Getting there. Aim for 12 or more characters." };
  if (n < 16) return { score: 3, label: "Good", hint: "Good. A few more words make it stronger." };
  return { score: 4, label: "Strong", hint: "Strong. Make sure you can remember it." };
}
