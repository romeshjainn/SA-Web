/**
 * Canonical UI states (spec §32, AGENTS.md rule 16). Every major operation maps to one of these
 * and the design system renders each consistently (Phase 02 state components).
 */
export type UiStatus =
  | "idle"
  | "loading"
  | "empty"
  | "error"
  | "success"
  | "saving"
  | "saved"
  | "offline"
  | "pending_sync"
  | "sync_failed"
  | "partial_failure"
  | "conflict"
  | "validation_error"
  | "unauthorized"
  | "session_expired";

export type UiState<T> =
  | { status: "idle" | "loading" | "empty" | "saving" | "saved" | "offline" | "pending_sync" }
  | { status: "success"; data: T }
  | { status: "error" | "sync_failed" | "unauthorized" | "session_expired"; message: string; retry?: () => void }
  | { status: "partial_failure"; data: T; failed: number; message: string }
  | { status: "conflict"; message: string }
  | { status: "validation_error"; issues: { path: string; message: string }[] };
