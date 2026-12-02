const PATTERNS = { tap: 10, success: [12, 40, 18], warning: [30, 40, 30] };

export function haptic(kind: keyof typeof PATTERNS = "tap") {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
  navigator.vibrate(PATTERNS[kind]);
}
