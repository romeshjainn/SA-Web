# design-system/states

One consistent rendering for every `UiStatus` (`@/core/state/ui-state`, spec §32, AGENTS.md rule 16) and `SyncStatus` (`@/core/sync/types`).

## Public API (`@/design-system/states`)

`StateView` plus the individual components below. `StateView` takes `state: UiState<T>`, `children: (data: T) => ReactNode` and optional `views` — per-status overrides typed to that status's state (e.g. `views={{ empty: () => <EmptyState … />, conflict: (s) => <ConflictNotice message={s.message} onReview={…} /> }}`).

## Status → component → copy

| UiStatus | Default component | Default copy | Role |
|---|---|---|---|
| `idle` | nothing | — | — |
| `loading` | `LoadingState` | "Loading…" (or skeleton slot) | `status`, `aria-busy` |
| `empty` | `EmptyState` | "Nothing here yet" · "Items you add will appear here." (override per screen) | — |
| `success` | `children(data)` | — | — |
| `saving` | `SaveIndicator` | "Saving…" | `status` |
| `saved` | `SaveIndicator` | "Saved" + check icon | `status` |
| `offline` | `OfflineBanner` | "You're offline" · "Changes are saved on this device and will sync when you're back online." | `status` |
| `pending_sync` | `SyncStatusPill` (pending) | "Syncing…" / "3 waiting to sync" | `status` |
| `error` | `ErrorState` | "Something went wrong" · safe message · **Try again** | `alert` |
| `sync_failed` | `ErrorState` | "Couldn't sync" · safe message · **Try again** | `alert` |
| `partial_failure` | `PartialFailureNotice` + `children(data)` | "3 items couldn't sync" · "Everything else is saved…" · **Review** | `status` |
| `conflict` | `ConflictNotice` | "Changed on another device" · "We kept both versions, so nothing is lost…" · **Review** | `status` |
| `validation_error` | `ValidationSummary` | "Check 2 fields" + links to each field | `alert`, focused |
| `unauthorized` | `UnauthorizedState` | "You don't have access to this" · "If that seems wrong, check you're signed in to the right account." | `alert` |
| `session_expired` | `SessionExpiredState` | "Your session ended." · "Sign in again to continue." · **Sign in again** (`state.retry`) | `alert` |
| (vault locked) | `LockedState` | "Locked." · "Your vault is encrypted on this device." · **Unlock** | — |

| SyncStatus | `SyncStatusPill` label | Tone |
|---|---|---|
| `online` | Synced | success |
| `offline` | Offline / Offline · N waiting | neutral |
| `pending` | N waiting to sync / Syncing… | accent |
| `failed` | Sync failed | danger |
| `conflict` | Needs review | warning |
| `partial` | Partly synced | warning |

`SuccessState` (title, description, next-step action) is for explicit confirmation screens.

## Design notes

- Copy is plain sentence case, British/Indian-neutral, specific and reassuring (BRIEF.md). No emoji: decorative inline SVG icons (`aria-hidden`).
- One primary action per state, passed as a callback (`onRetry`, `onUnlock`, `onSignIn`, `onReview`) or an `action` slot.
- `level` sets the heading level (default 2). Spinners stop under `prefers-reduced-motion`.
- Touch targets 44px; focus-visible ring uses `--pv-focus`; token classes only.

## Security notes

- `ErrorState`/`ConflictNotice`/`PartialFailureNotice` render the `message` you pass: use safe user messages (e.g. `AppError` user text), never raw exceptions, ids or field values.
- `SessionExpiredState`/`UnauthorizedState` reveal no account details or whether a resource exists.
- `ValidationSummary` messages must not echo the invalid input.

## Internals

`StateShell.tsx` holds the private layout parts (`StateShell`, `Notice`). Actions use `Button` from `@/design-system/primitives`, spinners use `SpinnerGlyph`, and glyphs come from `@/design-system/icons`.
