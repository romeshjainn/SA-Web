# Frontend architecture — current source tree for implementers

Status: Phase 6–9 technical inventory (brief 04 §T) · 2026-12-04 · Owner: Technical Architect
Read with: `store-contract.md` (data), `dependencies.md` (packages). Target IA, routes and URL rules live in `ux/information-architecture.md` §5 and are not
restated here. All `file:line` refs read on 2026-12-04. **V** = verified in code, **U** = not verified.

## 1. Stack and build facts

| Item | Value | Ref |
|---|---|---|
| Framework | Next.js 16.4.6, App Router, Turbopack (Tailwind via `@tailwindcss/turbopack` loader) | `package.json`; `next.config.ts:21-28` |
| **Cache Components** | `cacheComponents: true`, `partialPrefetching: true`, `staleTimes { dynamic: 300, static: 300 }` | `next.config.ts:15-17` |
| Consequence | Runtime data (`searchParams`, `params`, cookies) must sit under a Suspense boundary or the dev overlay reports **blocking-route** (`node_modules/next/dist/docs/01-app/01-getting-started/08-caching.md:138,191`). Existing pages `await searchParams` at top level and rely on the sibling `loading.tsx`. New routes: add a `loading.tsx` or wrap in `<Suspense>`, then confirm with `npm run build`. `investments-wallets/page.tsx` awaits `searchParams` with no `loading.tsx` of its own: **U** how it passes | `app/(app)/*/page.tsx` |
| Page / layout typing | Global `PageProps<'/route'>`, `LayoutProps<'/route'>`; `params` and `searchParams` are Promises | `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/page.md:125-140` |
| `error.tsx` / `global-error.tsx` | Receive `{ error, retry }`; `retry` is stable since 16.3.0 (re-fetches and re-renders), `reset` still exists | `.../03-file-conventions/error.md:117-157,331`; `app/(app)/error.tsx:9-12` |
| React | 19.3.1 (`use`, `useEffectEvent` in use: `lib/native/back-navigation.ts:1,68`) | `package.json` |
| TypeScript | 6.0.3, `strict`, alias `@/*` → repo root | `tsconfig.json` |
| Lint | ESLint 9 flat config, `eslint-config-next` core-web-vitals + typescript | `eslint.config.mjs` |
| React Compiler | Not enabled in `next.config.ts` (no `reactCompiler` key) | `next.config.ts:13-32` |

## 2. Routes (current, verified)

`(app)` = authenticated shell; `(dashboard)` is a route group for `/`. Every `(app)` page renders one client "View" from `components/` and passes parsed query params.

| URL | File | Renders | Query params read today | `loading.tsx` |
|---|---|---|---|---|
| `/` | `app/(app)/(dashboard)/page.tsx` | `DashboardView` | — | yes |
| `/documents` | `app/(app)/documents/page.tsx:6-8` | `DocumentsView` | `id`, `new=1` | yes |
| `/passwords` | `app/(app)/passwords/page.tsx:6-8` | `PasswordsView` | `id`, `new=1` | yes |
| `/notes` | `app/(app)/notes/page.tsx:6-8` | `NotesView` | `id`, `new=1` | yes |
| `/notes/dates` | `app/(app)/notes/dates/page.tsx:6-8` | `ImportantDatesView` | `id`, `new=1\|bill` | yes |
| `/vehicle` | `app/(app)/vehicle/page.tsx:6-12` | `VehicleGarage` | `id`, `new=1` | yes |
| `/shared` | `app/(app)/shared/page.tsx:6-8` | `SharedView` | `id` | yes |
| `/money` | `app/(app)/money/page.tsx:6-8` | `MoneyOverviewView` | `new=1` | yes |
| `/money/update` | `app/(app)/money/update/page.tsx` | `QuickUpdateView` | — | yes |
| `/bank-accounts` | `app/(app)/bank-accounts/page.tsx:6-8` | `BankAccountsView` | `id`, `new=1` | yes |
| `/debit-cards` | `app/(app)/debit-cards/page.tsx:6-14` | `DebitCardsView` | `id`, `new=1`, `account` | yes |
| `/credit-cards` | `app/(app)/credit-cards/page.tsx:6-8` | `CreditCardsView` | `id`, `new=1` | yes |
| `/emails-mobile` | `app/(app)/emails-mobile/page.tsx:6-8` | `ContactsView` | `id`, `new=1` | yes |
| `/investments-wallets` | `app/(app)/investments-wallets/page.tsx:3-6` | server `redirect` → `/money[?new=1]` | `new` | no |
| `/settings` | `app/(app)/settings/page.tsx` | first section, desktop only (`hidden lg:block`) | — | no |
| `/settings/[section]` | `app/(app)/settings/[section]/page.tsx:8-17` | `SettingsDetail`; `generateStaticParams` from `settingsSections`; unknown → `notFound()` | — | yes |
| `/login` | `app/(auth)/login/page.tsx` | `LoginForm` in `Suspense` | — | — |
| `/s/[token]` | `app/s/[token]/page.tsx` | public share viewer (`_components/`), no vault store | `params.token` | Suspense |
| `/s/zz-cc-harness`, `/s/zz-docs-harness` | `app/s/zz-*/page.tsx:5` | dev-only harness (`notFound()` unless development) | — | — |
| `/share-target` (POST) | handled by the service worker, not an app route | `app/manifest.ts:19-24`; `public/sw.js:696` | — | — |

Settings section ids: `profile, security, vault (label "Privacy"), reminders, appearance, data, offline, about` (`components/settings/settings-sections.ts:6-15`).
Out of scope (do not touch): `app/api/**`, `app/ota/manifest.json/route.ts`, `app/(auth)/_lib/**`, `app/(auth)/actions.ts`, `app/(app)/settings/actions.ts`, `app/(app)/settings/_lib/**`, `proxy.ts` (README scope).

**Route registry coupling (must keep working):** `lib/relations.ts:83-90` calls `navItemByHref()` for all eight linkable routes and throws if one is missing (`lib/nav.ts:105-108`); `hrefForItem` builds `/<route>?id=` (`lib/relations.ts:348-350`); `lib/ota/shell-urls.ts:4-6` warms the offline shell from `allNavItems` + `/money/update`, `/notes/dates`, `/settings`, `/settings/<id>`. `lib/nav.ts` is orchestrator-owned; the split proposal is in `ux/information-architecture.md` §5.4.

## 3. Layouts, providers and boundaries

| Level | File | Provides / mounts (order) |
|---|---|---|
| Root | `app/layout.tsx:41-57` | `<html lang="en" suppressHydrationWarning>` with Geist / Geist Mono CSS vars → `ThemeProvider(attribute="class", defaultTheme="system", enableSystem, disableTransitionOnChange)` → `ThemeColorSync`, `AndroidBackHandler`, children, `Toaster(position="bottom-right", mobileOffset bottom = var(--toast-mobile-bottom))`. Metadata title template `%s · Vault`, viewport `viewportFit: "cover"` (`:19-39`) |
| `(app)` | `app/(app)/layout.tsx:15-47` | `PwaController`, `OtaController` → **`VaultGate`** (session provider + lock screens) → **`VaultProvider`** (store) → `OfflineCopySync`, `ReminderSync`, `ShareInboxSync`, `ImportantDateNotifications` (headless) → skip link → `AppSidebar` · `TopBar` · `<main id="main-content">` → `SmsSyncProvider` → **`VaultContent`** (store-phase gate) → page · `BottomTabBar` |
| `(app)` template | `app/(app)/template.tsx:1-3` | Per-navigation `motion-safe:animate-in fade-in-0 duration-200` wrapper |
| `(app)` error / 404 | `app/(app)/error.tsx`, `app/(app)/not-found.tsx` | `error.tsx` calls `markBootFailed()` (OTA rollback signal, `:25-27`) — keep that call |
| Settings | `app/(app)/settings/layout.tsx:3-11` | `SettingsList` aside + detail column (two columns at `lg`) |
| `(auth)` | `app/(auth)/layout.tsx:14-35` | `PwaController warm={false}`, `OtaController signedIn={false}`, brand, `InstallAppButton`; `robots: noindex`, `referrer: no-referrer` |
| `/s` | `app/s/layout.tsx:11-30` | Public share shell; no store, no session |
| Global error | `app/global-error.tsx` | Own `<html>`; reads `localStorage.theme` to set `.dark` (`:18-28,42`); calls `markBootFailed()` |

Gates inside the shell:
- `VaultGate` (`components/lock/vault-gate.tsx:32-136`): renders children only when `status === "unlocked"` and no recovery key is pending (`:83-85`); otherwise `LockShell` with `LockScreen` / `RecoveryUnlock` / `SetupMasterPassword` / `RecoveryKeyStep` / `VaultLoading` / `VaultUnavailable`, plus `SessionWatchdog`. Registers an Android back handler while gated (`:77-81`).
- `VaultContent` (`components/layout/vault-content.tsx:101-109`): session ended → `SessionEndedState`; `ready` → page; `error` → `VaultLoadFailed`; `loading` → route skeleton.
- **`loading.tsx` files are dual-use:** they are the route Suspense fallback *and* are imported by `VaultContent` as store-loading skeletons via prefix match (`vault-content.tsx:12-38,63-67`). Changing a route's skeleton or adding a route means updating `ROUTE_SKELETONS`.
- Things mounted **outside** `VaultGate` survive a lock: theme, toasts, Android back handler. Toasts with store callbacks (undo) outlive the store (`store-contract.md` §5.2).

## 4. Feature component folders

"View" = the entry rendered by a page. **Logic-bearing** files contain behaviour (transport, sync, native, protected wiring) that must be preserved even if their markup is redone.

| Folder | View / main entries | Contents | Logic-bearing files (preserve behaviour) |
|---|---|---|---|
| `dashboard/` | `dashboard-view.tsx` | home sections, KPIs, recent list, due reminders, reminder prompt | — |
| `documents/` | `documents-view.tsx` | card/list/groups, detail sheet, form, preview, toolbar, selection bar, tags, links field, dropzone, share sheet | `share-document-sheet.tsx` (share creation path, store-contract G-6) |
| `passwords/` | `passwords-view.tsx` | rows, groups, pinned strip, detail, form, generator, strength/health, site mark | — |
| `notes/` | `notes-view.tsx` | list, card, detail, editor, form, checklist, filters, tabs, quick capture, link preview | `share-inbox-sync.tsx` (Android share-in import, headless), `note-conflict-banner.tsx` |
| `important-dates/` | `important-dates-view.tsx` | reminder rows/sections/detail/form/attachments | `important-date-notifications.tsx` (Capacitor LocalNotifications, headless) |
| `reminders/` | — | `reminder-sync.tsx` (headless, schedules native reminders; reads `maskByDefault`) | yes |
| `vehicles/` | `vehicle-garage.tsx` | slider, card, overview, number plate, illustration, documents, forms, licence sheet, needs-attention | — |
| `shared/` | `shared-view.tsx` | share rows, stats, status badge, expiry meter, detail sheet, revoke dialog | `use-share-server.ts`, `share-sync.ts`, `share-attachments.ts`, `share-form.ts` (validation) |
| `money/` | `money-overview-view.tsx`, `quick-update-view.tsx` | sections, rows, amount, balance input/history, move money, item form | `use-update-balance.ts`, `use-money-editor.tsx`, `use-show-amounts.ts`, `sms-sync-provider.tsx` + `sms-sync-status.tsx` (`lib/sms`, protected) |
| `bank-accounts/` | `bank-accounts-view.tsx` | card, carousel, details, form | — |
| `debit-cards/` | `debit-cards-view.tsx` | details, form | — |
| `credit-cards/` | `credit-cards-view.tsx` | carousel, details, form sheet, bill card/form/list, utilisation | `use-bill-actions.tsx` |
| `cards/` | shared by debit/credit | payment card face, bank/network marks, card fields, actions (share/copy), scanner | `use-card-scan.ts`, `card-scanner*.tsx` (`lib/card-scan`, onnxruntime worker) |
| `contacts/` | `contacts-view.tsx` | rows, groups, detail, form, chips, segmented control | — |
| `relations/` | `related-items-section.tsx`, `link-items-picker.tsx` | related items UI | `use-relations.ts` |
| `files/` | `file-viewer.tsx`, `file-viewer-dialog.tsx`, `upload-row.tsx`, `transfer-bar.tsx` | preview frame, PDF pages (`pdfjs-dist`), thumbnails | `use-upload-queue.ts`, `use-replace-file.ts`, `use-download-files.ts`, `use-attachment-actions.ts`, `use-file-preview.ts`, `use-files-context.ts`, `attachment-ref.ts`, `download-action.ts`, `save-file.ts` |
| `settings/` | `settings-list.tsx`, `settings-detail.tsx` | sections: profile, security, privacy prefs, reminders, theme, data/backup, offline, about | `backup-service.ts`, `offline-status.ts`, `use-sync-engine.ts`, `erase-data-button.tsx`, `*-master-password*`, `regenerate-recovery-key-dialog.tsx`, `sample-data-button.tsx` |
| `account/` | `sessions-panel.tsx`, `devices-list.tsx`, `security-activity.tsx`, `delete-account-dialog.tsx` | sessions / devices / security events | `sessions-api.ts`, `device-registry.ts`, `use-account.ts`, `use-security-overview.ts`, `wipe-device-data.ts` |
| `auth/` | `login-form.tsx`, `setup-password-form.tsx` | auth card, inputs, messages | `session-watchdog.tsx`, `use-sign-out.ts`, `end-client-session.ts` |
| `lock/` | `vault-gate.tsx`, `lock-screen.tsx` | lock shell, recovery, setup, loading, unavailable, lock notice | all (session wiring) |
| `offline/` · `ota/` | `install-app-button.tsx`, `session-ended.tsx`, `offline-files-row.tsx` | PWA install / offline copy | `pwa-controller.tsx`, `offline-copy-sync.tsx`, `ota-controller.tsx` |
| `personal/` | `personal-suggestions.tsx` | prefill chips from `usePersonalDetails()` | — |
| `layout/` (orchestrator-owned) | `app-sidebar`, `top-bar`, `bottom-tab-bar`, `mobile-nav`, `sidebar-nav`, `command-search`, `quick-add-menu`, `top-bar-add`, `page-title`, `privacy-toggle`, `theme-toggle`, `account-button`, `sync-status`, `vault-sync-indicator`, `vault-content`, `brand-mark` | shell | `vault-search.ts` (search index, UI-layer), `android-back-handler.tsx`, `theme-color-sync.tsx`, `theme-provider.tsx` |

## 5. Shared building blocks worth reusing (`components/common/`, orchestrator-owned)

| Component | What it does | Ref |
|---|---|---|
| `DetailOverlay` | Desktop (≥768px) right `Sheet`, phone bottom `Drawer`; slots `header`, `footer` | `common/detail-overlay.tsx:17-49` |
| `FormOverlay` + `useUnsavedChanges` / `useReportUnsaved` | Form sheet/drawer with discard-changes guard (`DISCARD_DESCRIPTION`) | `common/form-overlay.tsx:10-45` |
| `PickerOverlay` | Responsive picker container | `common/picker-overlay.tsx:15` |
| `ConfirmDeleteDialog` | AlertDialog with title/description/confirm label | `common/confirm-delete-dialog.tsx:14-24` |
| `MaskedValue` | Masks with `maskNumber` when `sensitive && preferences.maskByDefault`, reveal + copy (cva sizes) | `common/masked-value.tsx:12-40` |
| `CopyField`, `SecretInput` | Labelled copy row; password-style input with optional copy | `common/copy-field.tsx:17`; `common/secret-input.tsx:19` |
| `FormField`, `inputClass`, `triggerClass`, `fieldControlProps` | Field wrapper and 44px-on-phone sizing (`h-11 md:h-9`) | `common/form-field.tsx:4-35` |
| `FormattedInput`, `MoneyInput`, `CardNumberInput`, `DatePicker`, `TimePicker` | Formatted inputs | `common/*.tsx` |
| `CustomFieldsEditor`, `DetailAccordion(+Section)`, `SelectableStrip`, `EmptyState` | Custom fields, collapsible detail sections, carousel tab strip (uses `motion` `useReducedMotion`), empty state | `common/*.tsx` |
| `SyncStatus`, `syncIndicatorState`, `formatLastSync` | Sync indicator logic | `layout/sync-status.tsx:13-97` |

## 6. Hooks inventory

| Hook | Ref | Notes |
|---|---|---|
| `useVault`, `useVaultSync`, `useItemMeta`, `useTrackAccess`, `useOptionalSyncEngine`, `usePersonalDetails`, `useVaultSession` | `store-contract.md` §1 | data contract |
| `useIsDesktop` / `useMediaQuery` | `lib/use-media-query.ts:5-19` | `useIsDesktop` = `(min-width: 768px)`; server snapshot `false` (renders phone variant first) |
| `useCopy`, `copyText` | `lib/use-copy.ts:105-141` | toast + 30 s clipboard clear |
| `useToday`, `useSettled` | `lib/use-today.ts:17`; `lib/use-settled.ts:5` | — |
| `useBackHandler(active, handler)` | `lib/native/back-navigation.ts:67-77` | Register a screen-level Android back handler returning `"handled" \| "exit"`; open Radix dialogs/menus are closed first via synthetic Escape (`:52,90-100`). Used by `documents-view.tsx`, `vault-gate.tsx` |
| `useOnlineStatus` | `lib/pwa/use-online-status.ts:22` | — |
| `useQuery` (encrypted query cache) | `lib/query/use-query.tsx:25` | used by account panels only |
| `useNow` | `components/shared/use-share-server.ts:21`; `components/important-dates/use-now.ts` | — |

## 7. Styling conventions

| Topic | Fact | Ref |
|---|---|---|
| Entry | `app/globals.css` imports `tailwindcss`, `tw-animate-css`, `shadcn/tailwind.css`. No `tailwind.config.*` | `app/globals.css:1-3`; `components.json` (`tailwind.config: ""`) |
| Dark mode | `@custom-variant dark (&:is(.dark *))`; next-themes sets `class="dark"` on `<html>`; storage key `theme` (default) | `globals.css:5`; `app/layout.tsx:49`; `app/global-error.tsx:21` |
| Tokens | `:root` and `.dark` define oklch CSS vars; `@theme inline` maps them to utilities | `globals.css:7-57,70-121,123-315` |
| Core colour tokens | `background, foreground, card, popover, primary, secondary, muted, subtle, accent, destructive, success, warning, info, urgent, hero-from/to/foreground, border, input, ring, chart-1..5, sidebar-*` | `globals.css:8-49,126-151` |
| Domain tokens | `cat-{identity,vehicle,bank,card,password,contact,document,note,bill,medical,insurance}`, `doc-*`, `id-*` (ID-card faces), `bank-*`, `face-*` (card faces) | `globals.css:70-118` |
| Radius | `--radius: 0.625rem`; `radius-sm…4xl` derived | `globals.css:50-56,124` |
| Shadows | `shadow-card`, `shadow-popover` | `globals.css:119-120,152-153` |
| Type / easing | `text-metric` (1.75rem/600); `ease-out-quart`, `ease-in-out-quart` | `globals.css:59-68` |
| Fonts | Geist / Geist Mono via `next/font/google`; `--font-sans`, `--font-mono`, `--font-heading` | `app/layout.tsx:9-17`; `globals.css:10-12` |
| Base layer | focus ring `outline: 2px solid var(--ring)`, `touch-action: manipulation`, standalone overscroll off, safe-area body padding, toast offset when bottom tab bar present | `globals.css:317-377` |
| Custom utilities | `list-in` (staggered entry), `press` (scale 0.98), `card-scroll` (scroll-driven) | `globals.css:379-418` |
| Reduced motion | Global `prefers-reduced-motion: reduce` kills animation/transition durations; components also use `motion-safe:` | `globals.css:420-429` |
| `cn` | `lib/utils.ts` re-exports `cn` from the **`cn` package** (clsx + tailwind-merge replacement), not `clsx`/`tailwind-merge`. `components/ui/*` import `cn` from `"cn"` directly; feature code uses `@/lib/utils` | `lib/utils.ts:1`; `components/ui/button.tsx:3` |
| cva | Used in 13 files (primitives + `masked-value`, `bill-card`, `bank-mark`, `site-mark`, `upload-row`, `settings-group`…) | grep `class-variance-authority` |
| shadcn | style `radix-nova`, RSC, lucide, base `neutral`, CSS vars; primitives import from the `radix-ui` monopackage | `components.json`; `components/ui/*.tsx:5` |
| Breakpoints in use | phone < `md` (768) bottom tab bar; `md` top-bar nav sheet; `lg` (1024) sidebar | `components/layout/bottom-tab-bar.tsx:70`; `top-bar.tsx:17`; `app-sidebar.tsx:69` |
| Hard-coded colours to know | theme-color meta `#f7f9fc` / `#0b0d12` (`app/layout.tsx:35-38`; `theme-color-sync.tsx:6`); manifest `#0b0d12` (`app/manifest.ts:15-16`); Capacitor `backgroundColor #0b0d12` (`capacitor.config.ts:18`, out of scope) | — |

`components/ui/` primitives present (usage count in `components/` + `app/`): accordion 10, alert-dialog 2, avatar 2, badge 10, button 131, calendar 1, **card 0**, command 1, dialog 4, drawer 6, dropdown-menu 13, input 35, input-group 1, label 7, popover 1, progress 1, select 15, **separator 0**, sheet 2, skeleton 27, slider 1, sonner 1, switch 16, **tabs 0**, textarea 6, toggle 1, toggle-group 5, tooltip 3. `Button` variants: `default, outline, secondary, ghost, destructive, link`; sizes `default, xs, sm, lg, icon, icon-xs, icon-sm, icon-lg`, with `max-md:min-h-11` on default/sm/lg/icon (`components/ui/button.tsx:6-41`).

## 8. Capacitor / PWA touch points relevant to UI

The Android app loads the hosted web app (`server.url`, `capacitor.config.ts:11-14`). No static `@capacitor/*` imports: plugins are loaded with dynamic `import()` behind platform checks.

| Concern | Mechanism | Ref |
|---|---|---|
| Native detection | `isNativeAndroid()` | `lib/sms/native.ts`; `lib/reminders/native.ts:23-27` |
| Hardware back | `AndroidBackHandler` (root) → `handleBack`: close top fullscreen/overlay → screen handler (`useBackHandler`) → history traverse (Navigation API) → home; double-press exit at root paths `/` and `/login` within 2 s with toast "Press back again to exit" | `components/layout/android-back-handler.tsx:11-43`; `lib/native/back-navigation.ts:46-133` |
| Safe areas | `viewportFit: "cover"` + `env(safe-area-inset-*)` in `globals.css:333,336`, top bar, bottom tab bar, overlays, lock shell, auth and `/s` layouts (20 occurrences) | `app/layout.tsx:34`; `components/layout/top-bar.tsx:14`; `bottom-tab-bar.tsx:70` |
| Haptics | `haptic("tap"\|"success"\|"warning")` = `navigator.vibrate` (no Capacitor plugin); used in 14 components | `lib/haptics.ts:1-6` |
| Share sheet | Web Share API `navigator.share` with fallback: bank details, card details, share-link URL | `bank-accounts-view.tsx:87-88`; `cards/card-actions.tsx:30-31`; `documents/share-document-sheet.tsx:109,164` |
| Share-in | Manifest `share_target` POST `/share-target` (service worker) and Android `ShareInbox` plugin → `ShareInboxSync` creates notes | `app/manifest.ts:19-24`; `lib/share-inbox/native.ts:14`; `components/notes/share-inbox-sync.tsx` |
| File preview | `FileViewer` / `FileViewerDialog` (Radix Dialog), PDF via `pdfjs-dist` (assets copied by `scripts/copy-ocr-assets.mjs`), fullscreen closed by back | `components/files/*`; `lib/native/back-navigation.ts:91-93` |
| Notifications | `@capacitor/local-notifications` (dynamic import) | `components/important-dates/important-date-notifications.tsx:13`; `lib/reminders/native.ts:19` |
| OTA / PWA | `OtaController`, `PwaController`; error boundaries call `markBootFailed()` | `app/(app)/layout.tsx:18-19`; `app/(app)/error.tsx:25-27` |
| Manifest | `name/short_name "Vault"`, `orientation: "portrait-primary"` (removal is ruling D-9, `ux/interaction-rules.md`), `display: standalone` | `app/manifest.ts:8-16` |

## 9. Tests and scripts

| Item | Fact | Ref |
|---|---|---|
| Runner | Vitest 5.1.2, `include: tests/**/*.test.ts(x)`, default env `node`, timeouts 60 s, `@` alias | `vitest.config.ts` |
| UI tests | 36 `*.test.tsx` of 148 test files; use `// @vitest-environment jsdom` + `react-dom/client` `createRoot` + `act`; **no Testing Library**; mock `next/navigation`, `sonner`, `@/lib/supabase/client`, `@/lib/vault/session-provider` | `tests/store/empty-views.test.tsx:1-16`; `tests/ui-review/ui-completeness.test.tsx:1-30` |
| Store test harness | `VaultStoreProvider` with `createFakeEngine` / `createFakeServices` | `tests/store/fake-engine.ts`; `tests/store/empty-views.test.tsx:6,18` |
| Source-scan guard | Fails on `vault.link`, `@/lib/mock/`, fixed `NOW/TODAY` clocks, `mockBranch`, fake scan, toast-only download, `TODO/FIXME` in `components/`, `app/(app)/`, `lib/`; requires `<VaultSyncIndicator />` in `components/layout/top-bar.tsx` and `<PwaController />` in `app/(app)/layout.tsx` | `tests/ui-review/ui-completeness.test.tsx:164-193` |
| Areas | account, auth, backup, common, credentials, crypto, dashboard, db, documents, files, files-ui, finance, important-dates, notes, ota, pwa, query, relations, reminders, security, settings, shared, sharing, sms, store, sync, ui-review, validation, vault, vehicles | `tests/` |
| Rule | Domain/logic tests stay unchanged; UI tests that assert markup may be updated (README scope) | `docs/redesign/README.md` |
| E2E | No Playwright in the repo; browser checks use the isolated Python venv listed in `TEAM.md` | `docs/redesign/TEAM.md:11` |
| Scripts | `dev` / `build` (pre-step copies OCR + pdf.js assets), `start`, `lint` (`eslint`), `test` (`vitest run`), `typecheck` (`tsc --noEmit`), `android:sync`, `android:open` | `package.json` scripts |

## 10. Not verified
- Build behaviour of new routes under Cache Components (no build was run).
- How `investments-wallets` satisfies the Suspense requirement without a `loading.tsx`.
- Runtime UI (no dev server started); everything above is from source.
