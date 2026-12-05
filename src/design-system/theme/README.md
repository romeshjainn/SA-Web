# design-system/theme

Runtime theme handling. The no-flash bootstrap (`theme-script.ts`, rendered with the CSP nonce in the root layout) sets the first paint; everything here keeps it correct afterwards.

## Public API (`@/design-system/theme`)

| Export | Kind | Notes |
|---|---|---|
| `ThemeProvider` | client component | Wrap the app once. Applies `html[data-theme]` + `style.colorScheme`. |
| `useTheme()` | hook | `{ preference: "system" \| "light" \| "dark", resolved: "light" \| "dark", setPreference }`. Throws outside the provider. |
| `ThemeToggle` | client component | System / Light / Dark segmented control, `role="radiogroup"`; `iconOnly` for tight spaces. |
| `DirectionSwitcher` | client component | Dev-only a/b/c design-direction switcher (`pv-direction`, `html[data-direction]`). Renders `null` in production unless `force`. |
| `resolveTheme`, `THEME_STORAGE_KEY`, `DIRECTION_STORAGE_KEY`, `themeBootstrapScript`, types | re-exports | |

## Behaviour

- Preference is stored in `localStorage["pv-theme"]`; every access is in `try/catch` (blocked storage still switches the theme for the session). Invalid values fall back to `system`.
- State is read with `useSyncExternalStore`. The server snapshot is `system`/light, so hydration matches; the DOM effect reads live values, so it never undoes the bootstrap script's theme.
- While on `system`, `prefers-color-scheme` changes are followed live.
- Other tabs stay in sync through the `storage` event; the same tab uses a private `pv-preference-change` event.

## Keyboard (ThemeToggle / DirectionSwitcher)

One tab stop (the checked option). Arrow keys move **and select** (wrapping); Home/End go to the first/last option.

## States

Default (muted text), hover (text colour), checked (raised surface + shadow-1), focus-visible (2px `--pv-focus` outline). Touch targets are 44px.

## Security notes

`pv-theme` and `pv-direction` are non-sensitive UI preferences. Nothing else is written to storage.

## Temporary

Icons (`SunIcon`, `MoonIcon`, `MonitorIcon`) come from `@/design-system/icons`.
