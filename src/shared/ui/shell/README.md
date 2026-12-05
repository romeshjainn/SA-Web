# shared/ui/shell

Responsive app shell (Phase 02, Stream C). It's mounted by `src/app/(shell)/layout.tsx`, and every app page renders inside it.

## Layout

| Width | Navigation | Search |
|---|---|---|
| ≥ 1024px | 240px sidebar with the mark, the primary group (Home plus `primaryNav` routes), a "More" group (other routes) and the theme toggle at the bottom | Top-bar trigger "Search  Ctrl K" |
| 768–1023px | 80px rail: an icon with a caption that's always visible (no hover-only labels), and a vertical theme toggle | Top-bar trigger |
| < 768px | Bottom bar: Home · Search · quick-action button · up to 2 `primaryNav` modules · More. It's 64px tall plus `env(safe-area-inset-bottom)`. "More" opens a sheet with the remaining destinations and the theme toggle. | The "Search" item in the bottom bar |

- While the bottom bar is present, the root layout sets `--pv-bottom-offset: 4rem` with a pure-CSS `:has([data-pv-bottom-nav])` rule, so toasts sit above it. The value is 0 at 768px and up.
- The active destination gets `aria-current="page"`. It matches the route itself and its sub-pages; `/` matches only `/`.
- One command palette is mounted for the whole shell. It opens with Ctrl/⌘+K or a search trigger. Its data comes from registry routes (plus Home), quick actions, and a source that sends the query to every module's `searchProvider`, grouped by module name. A provider that fails is skipped.
- Only one overlay is open at a time: opening the palette closes any sheet, so modals never stack.

## Public API (`@/shared/ui/shell`)

- `AppShell`: the shell itself.
- `useShell()`: returns `{ openPalette, openQuickActions }` for pages.
- `HomeSearch` and `QuickActionList`: the client islands used by the home page.
- `SearchTrigger`, `LogoMark`.
- `ErrorFallback`: the shared body of the route error boundaries.
- `buildNavModel`, `isActivePath`, `HOME` and `MAX_MOBILE_MODULES`: the pure navigation model.
- `createProviderSource`: builds the palette search source.

## Registry

`use-registry.ts` calls `ensureModulesRegistered()` from `@/features/registry`, which is the composition root (CR-07). It reads the registry through `useSyncExternalStore`. The registry returns frozen arrays that stay referentially stable between registrations, so the server snapshot and the client snapshot agree.

Modules can set `icon` on a route or quick action to one of `home key card bank file car chart bell note settings shield star user calendar` (see `nav-icons.tsx`). Without a known icon, a letter tile made from the label is shown instead.

## Error boundaries (CR-10)

`ErrorFallback` renders the design-system `ErrorState` with generic copy and a "Try again" button that calls Next's `retry()`. It never renders the error's message, stack or digest. It logs `{ boundary, digest }` and nothing else through the redacting logger.

## Security notes

The shell holds no vault data. Search providers run client-side, and their results go only to the palette. Nothing here touches storage except the theme toggle, which stores a non-sensitive preference.

## Tests

- `tests/shell/*.test.ts(x)` (Jest and jest-axe): the nav model, the composition root, the shell's interactions and the error boundaries.
- `e2e/shell.spec.ts`: the viewport matrix from 320 to 1920px in both themes, touch targets, sheets, the palette and focus return, theme persistence without a flash, reduced motion, and axe.
