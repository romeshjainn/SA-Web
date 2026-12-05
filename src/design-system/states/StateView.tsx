import type { ReactNode } from "react";
import type { UiState, UiStatus } from "@/core/state/ui-state";
import { ConflictNotice } from "./ConflictNotice";
import { EmptyState } from "./EmptyState";
import { ErrorState } from "./ErrorState";
import { LoadingState } from "./LoadingState";
import { OfflineBanner } from "./OfflineBanner";
import { PartialFailureNotice } from "./PartialFailureNotice";
import { SaveIndicator } from "./SaveIndicator";
import { SyncStatusPill } from "./SyncStatusPill";
import { ValidationSummary } from "./ValidationSummary";
import { SessionExpiredState, UnauthorizedState } from "./AccessStates";

/** The member of `UiState<T>` whose `status` includes `S`. */
export type UiStateOf<T, S extends UiStatus> =
  UiState<T> extends infer U ? (U extends { status: infer K } ? (S extends K ? U & { status: S } : never) : never) : never;

/** Per-status overrides. Anything not overridden gets the design-system default below. */
export type StateViews<T> = { [S in UiStatus]?: (state: UiStateOf<T, S>) => ReactNode };

export interface StateViewProps<T> {
  state: UiState<T>;
  /** Renders the data for "success" (and alongside the notice for "partial_failure"). */
  children: (data: T) => ReactNode;
  views?: StateViews<T>;
}

/**
 * One switch from `UiState` to UI so every screen handles every status the same way.
 * Typical use: `<StateView state={s} views={{ empty: () => <EmptyState … /> }}>{(d) => …}</StateView>`.
 */
export function StateView<T>({ state, children, views }: StateViewProps<T>) {
  const override = views?.[state.status] as ((s: UiState<T>) => ReactNode) | undefined;
  if (override) return <>{override(state)}</>;

  switch (state.status) {
    case "idle":
      return null;
    case "loading":
      return <LoadingState />;
    case "empty":
      return <EmptyState title="Nothing here yet" description="Items you add will appear here." />;
    case "success":
      return <>{children(state.data)}</>;
    case "saving":
      return <SaveIndicator status="saving" />;
    case "saved":
      return <SaveIndicator status="saved" />;
    case "offline":
      return <OfflineBanner />;
    case "pending_sync":
      return <SyncStatusPill status="pending" />;
    case "error":
      return <ErrorState message={state.message} onRetry={state.retry} />;
    case "sync_failed":
      return <ErrorState title="Couldn't sync" message={state.message} onRetry={state.retry} />;
    case "unauthorized":
      return <UnauthorizedState />;
    case "session_expired":
      return <SessionExpiredState onSignIn={state.retry} />;
    case "partial_failure":
      return (
        <>
          <PartialFailureNotice failed={state.failed} message={state.message} />
          {children(state.data)}
        </>
      );
    case "conflict":
      return <ConflictNotice message={state.message} />;
    case "validation_error":
      return <ValidationSummary issues={state.issues} />;
    default: {
      const unreachable: never = state;
      return unreachable;
    }
  }
}
