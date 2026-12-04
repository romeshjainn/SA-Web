# Dependencies — what exists and what the redesign may use

Status: Phase 6–9 technical inventory (brief 04 §T) · 2026-12-04 · Owner: Technical Architect
Declared ranges from `package.json`; installed versions read from `node_modules/<pkg>/package.json` on 2026-12-04. Usage counts = files under `app/`,
`components/`, `lib/` that import the package (static `from "…"`; dynamic `import()` noted separately).

## Rule
**No new dependency, version change or `package.json` edit without owner approval** (README "Out of scope": `package.json` dependencies, ask first).
`npx shadcn@latest add <name>` can add packages or overwrite files in `components/ui/` (orchestrator-owned): check what it would install first and treat any
new package as an owner question. `clsx` (2.1.1) is present only as a transitive dependency; do not import it — use `cn`.

## 1. Runtime dependencies

| Package | Declared | Installed | Used for today | Files | Redesign |
|---|---|---|---|---|---|
| `next` | ^16.4.6 | 16.4.6 | Framework (App Router, Cache Components, `next/font`) | — | Use (read `node_modules/next/dist/docs/` first) |
| `react` / `react-dom` | ^19.3.1 | 19.3.1 / 19.3.1 | UI | — | Use |
| `radix-ui` | ^1.8.1 | 1.8.1 | Monopackage behind all shadcn primitives + `file-viewer-dialog.tsx` | 20 | **Use** for all overlays, menus, toggles, tabs |
| `vaul` | ^1.1.2 | 1.1.2 | Bottom drawers (`components/ui/drawer.tsx`) used by `DetailOverlay`, forms | 1 | **Use** for phone sheets |
| `cmdk` | ^1.1.1 | 1.1.1 | `components/ui/command.tsx` → `command-search.tsx` (palette) | 1 | **Use** if it fits the APG combobox/grid model in `ux/` (palette spec owns that decision) |
| `sonner` | ^2.0.8 | 2.0.8 | All toasts (`components/ui/sonner.tsx`, store errors, undo) | 56 | **Use**. `duration: Infinity` disables auto-close; timer pauses on hover/interaction/hidden page (`node_modules/sonner/dist/index.mjs:644,667-668`); `toast.dismiss(id)` (`index.d.ts:145`) |
| `motion` | ^14.14.0 | 14.14.0 | Only `useReducedMotion` from `motion/react` in `common/selectable-strip.tsx:5` | 1 | Available for functional motion; CSS (`tw-animate-css`, `globals.css` utilities) covers most needs today |
| `tw-animate-css` | ^1.4.0 | 1.4.0 | `animate-in`, `fade-in-0` etc. (imported in `globals.css:2`) | css | Use |
| `next-themes` | ^0.4.6 | 0.4.6 | Light/dark/system via `class` on `<html>` | 5 | Use |
| `lucide-react` | ^1.82.0 | 1.82.0 | Icons (also `LucideIcon` type in `lib/types.ts:1`, `lib/nav.ts`) | 195 | **Use** (only icon set) |
| `class-variance-authority` | ^0.7.1 | 0.7.1 | Variants | 13 | Use |
| `cn` | ^0.5.2 | 0.5.2 | Class merging ("drop-in replacement for clsx + tailwind-merge", its `package.json`); re-exported by `lib/utils.ts:1` | 28 | Use via `@/lib/utils` |
| `shadcn` | ^4.23.1 | 4.23.1 | Provides `shadcn/tailwind.css` (imported in `globals.css:3`); CLI | css | Use (see Rule) |
| `react-day-picker` | ^10.0.2 | 10.0.2 | `components/ui/calendar.tsx` → `DatePicker` and forms | 1 | Use for date picking |
| `pdfjs-dist` | ^6.5.438 | 6.5.438 | PDF preview (`components/files/pdf-pages.tsx`; assets via `scripts/copy-ocr-assets.mjs`) | 1 | Keep (file preview) |
| `onnxruntime-web` | 1.31.1 (pinned) | 1.31.1 | Card-scan OCR worker (`lib/card-scan/scan.worker.ts`) | 1 | Keep, untouched |
| `@capacitor/core`, `@capacitor/app`, `@capacitor/local-notifications` | ^9.0.0, ^9.0.2, ^9.0.0 | 9.0.0, 9.0.2, 9.0.0 | Native bridge via dynamic `import()` only: back button, OTA, reminders, share inbox, SMS (`android-back-handler.tsx:20`, `important-date-notifications.tsx:13`, `lib/{ota,reminders,share-inbox,sms}/native.ts`) | 0 static | Keep; no new plugins without approval |
| `@capacitor/android` | ^9.0.0 | 9.0.0 | Android platform | — | Out of scope |
| `@supabase/supabase-js`, `@supabase/ssr` | ^2.119.2, ^0.12.7 | 2.119.2, 0.12.7 | Auth, sync, storage (protected `lib/`, account/settings wiring) | 13, 3 | Do not use from new UI code; reuse existing wiring components |
| `idb` | ^8.0.4 | 8.0.4 | IndexedDB in protected `lib/` | 5 | Not for UI |
| `hash-wasm` | ^4.13.0 | 4.13.0 | Argon2 (`lib/crypto`) | 2 | Not for UI |
| `zod` | ^4.6.7 | 4.6.7 | Server/backup/sharing schemas (protected) | 9 | Not needed for UI forms (validators live in `lib/*`) |
| `server-only` | ^0.0.1 | 0.0.1 | `import "server-only"` guards (side-effect import) | 14 | n/a |

## 2. Dev dependencies

| Package | Declared | Installed | Used for |
|---|---|---|---|
| `typescript` | ^6.0.3 | 6.0.3 | `npm run typecheck` |
| `tailwindcss`, `@tailwindcss/turbopack` | ^4.3.5, ^4.3.5 | 4.3.5, 4.3.5 | Tailwind v4 (CSS-first) via Turbopack loader (`next.config.ts:22-27`) |
| `vitest`, `vite`, `jsdom` | ^5.1.2, ^8.4.0, ^29.1.1 | 5.1.2, 8.4.0, 29.1.1 | Tests (`vitest.config.ts`) |
| `fake-indexeddb`, `@electric-sql/pglite` | ^6.2.8, ^0.6.1 | 6.2.8, 0.6.1 | Sync / DB tests |
| `eslint`, `eslint-config-next` | ^9, 16.4.6 | 9.39.5, 16.4.6 | Lint |
| `@types/node`, `@types/react`, `@types/react-dom` | ^24.19.4, ^19.3.3, ^19 | 24.19.4, 19.3.3, 19.3.0 | Types |
| `@capacitor/cli` | ^9.0.0 | 9.0.0 | Android sync/open scripts |

Not installed: `@testing-library/*`, `@playwright/test` / `playwright`, `tailwind-merge`, any chart, virtualisation, form or state library.

## 3. Owner questions (only if a later spec needs them)

None is required by the UX package as written; each is listed so the need is decided, not assumed.

| # | Possible need | Why a spec might want it | Without it |
|---|---|---|---|
| OQ-1 | Chart library | Money overview trends from `balanceHistory` (≤20 points, `lib/balances.ts:5`) | Hand-built SVG/CSS bars with tokens `chart-1..5` (`app/globals.css:155-159`); preferred at this data size |
| OQ-2 | List virtualisation | Very long lists (passwords, notes, search results) | Not needed at single-user scale (**U**: no real-data volume measured) |
| OQ-3 | `@playwright/test` as a project dev dependency | Repeatable screenshot / e2e checks in CI | Keep the isolated Python Playwright venv (`TEAM.md:11`) |
| OQ-4 | `@testing-library/react` | Easier markup assertions in updated UI tests | Keep the existing `createRoot` + `act` pattern used by all 36 UI tests |
| OQ-5 | Extra fonts | A visual direction choosing a non-Geist face | `next/font/google` ships with `next`; no new package, but a font change is a design-system decision (G3/G4) |
| OQ-6 | Additional shadcn components via CLI | New primitives (e.g. `scroll-area`, `radio-group`, `checkbox`) | Each must be checked for added packages; `radix-ui` monopackage likely already covers Radix-based ones (**U** until run with `--dry-run`/diff) |
