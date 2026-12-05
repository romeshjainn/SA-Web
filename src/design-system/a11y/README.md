# design-system/a11y

Accessibility building blocks shared by every feature. Implements the `Announcer` contract from `@/core/a11y/types`.

## Public API (`@/design-system/a11y`)

| Export | Purpose |
|---|---|
| `AnnouncerProvider`, `useAnnounce()`, `useAnnouncer()` | Two persistent, visually hidden live regions (polite → `role="status"`, assertive → `role="alert"`). `announce(msg, politeness?)` clears the region and sets the text after `ANNOUNCE_DELAY_MS` (50 ms), so an identical message is announced again. Writes the DOM directly; no re-render. |
| `LiveRegion` | Declarative live region for local status text (`visible` to keep it on screen). |
| `FocusTrap`, `useFocusTrap(ref, { active, autoFocus, restoreFocus })` | Tab/Shift+Tab cycling for **non-dialog** contexts. Modal dialogs use native `<dialog>.showModal()`. |
| `useRovingTabIndex({ count, orientation, columns, wrap, initialIndex, onNavigate })` | One tab stop for composites. `horizontal` (Left/Right), `vertical` (Up/Down), `grid` (Left/Right ±1, Up/Down ±columns, no vertical wrap). Home/End. Spread `getItemProps(i)` on each item. |
| `SkipLink` | "Skip to content" → `#main`; visible only on focus. Render first in the layout. |
| `VisuallyHidden` | `sr-only` span. Re-exported from `@/design-system/primitives` (single implementation). |
| `useMediaQuery(query, serverValue = false)`, `useReducedMotion()` | `useSyncExternalStore` over `matchMedia`; SSR-safe. |
| `useHotkey(combo, handler, { enabled, allowInInputs, platform })` | Combos like `mod+k`, `shift+?`, `escape`. `mod` = Cmd on Apple platforms, Ctrl elsewhere. Plain keys are ignored while typing in text fields; modifier combos still fire. Handler is always the latest (`useEffectEvent`). |
| `useIdleTimer(ms, onIdle, { enabled })` | Fires once after `ms` without pointer/key/wheel/touch activity; re-checks elapsed time when the tab becomes visible (background timers are throttled). Returns `reset()`. For auto-lock. |
| `usePrivacyBlur()` | `true` while the page is hidden or the window is blurred. Blur revealed secrets on app-switch. One shared set of listeners. |
| `getTabbable(root)` | Tabbable descendants in DOM order. |

## Security notes

- Never announce secret values: announce the action ("Password copied"), not the content.
- `usePrivacyBlur` only hides pixels; auto-lock must still clear decrypted data from memory.
