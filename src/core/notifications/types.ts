/**
 * In-app and browser notifications. Notification text must never contain vault secrets
 * (Phase 15 privacy rule): titles are generic unless the user opts in.
 */
export type ToastTone = "neutral" | "success" | "warning" | "danger";

export interface ToastInput {
  title: string;
  description?: string;
  tone?: ToastTone;
  action?: { label: string; run: () => void };
  /** ms; default 5000, 0 = sticky. */
  duration?: number;
}

export interface Notifier {
  toast(input: ToastInput): string;
  dismiss(id: string): void;
}
