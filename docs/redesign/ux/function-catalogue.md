# Function Catalogue — RomOS (WP1)

Work package: WP1, brief `docs/redesign/briefs/02-ux-architecture.md` · Written 2026-12-04 · Branch `redesign/romos`
Author: supporting UX researcher. Sources: `discovery/inventory-a.md`, `inventory-b.md`, `inventory-c.md`, `jtbd.md` (owner frequency
estimates), `functional-bugs.md`, `requirements-privacy.md`, `requirements-destructive-actions.md`, `decisions-g1.md`, plus direct code reading
where the inventories were vague (every such check is cited with a file path).
Purpose: the owner requires that **no existing function is silently removed**. WP4 `preservation-map.md` must map every ID below to a place
in the new architecture, or list it as an explicit, justified removal or merge. This file **describes only**; it proposes no designs.

## How to read this catalogue

**One row = one distinct user-facing function or system behaviour the user experiences.** A function reachable from several places is listed
**once**, marked **DUP**, with every entry point in the "Entry point(s)" column. Cross-area duplicates sit in the area that owns the object and are
referenced elsewhere by ID ("see CRD-10").

**Platforms**
| Code | Meaning |
|---|---|
| All | Phone (<768), tablet (768–1023) and desktop (≥1024), in the browser, the installed PWA and the Android (Capacitor) shell |
| Ph | Phone viewport only (<768) · **Tab** tablet only · **md+** ≥768 · **lg+** ≥1024 · **Dk** desktop keyboard/mouse |
| AN | Android native shell only (Capacitor) |
| Web | Browser/PWA only (not the Android shell) · **PWA** installed web app specifically |
| Rcp | Public share viewer `/s/[token]` (recipient, no account) |

**Owner frequency tier** (from `jtbd.md`, "Owner frequency estimates (G1)")
| Code | Tier | Owner jobs |
|---|---|---|
| VF | Very frequent | J1 find and copy passwords |
| F | Frequent | J2 card details · J3 documents, document numbers, personal info · J10 search · J14 notes · J6 check bank balances |
| W | Weekly | J7 update bank balances · J4/J5 bills and payment dates |
| W/M | Weekly–monthly | J5 credit card dues |
| O | Occasional | manage bank accounts · J8 add documents · J15 vehicles · review investments · update personal records |
| R | Rare | J16 erase/leave (owner: "extremely rare") |
| S | System | automatic behaviour, no user trigger (or triggered only by state) |
| n/a | — | recipient-side (not the owner) |

A trailing **\*** means the tier is **researcher-assigned**: the job is in the owner's "not ranked" list (J9 share, J11 privacy, J12
recovery/backup, J13 fix security, J16) or the function is a management/support action not named by the owner. These need owner confirmation.

**Defect / requirement column**: `B#` = `functional-bugs.md`; `R-PRIV` (+ class S1–S4 or §) = `requirements-privacy.md`; `R-DEST T1/T2/T3` =
the tier the action falls into under `requirements-destructive-actions.md`; `G1-#` = `decisions-g1.md`; `U#`/`P#` = heuristic problems in
inventory A/C (`U`) and B (`P`) — prefixed `A-`, `B-`, `C-` to say which inventory.

**Source column**: paths relative to repo root; `components/` is abbreviated to `c/`, `lib/` stays `lib/`. Inventory line references were
reused unless marked **(verified)**, meaning I re-read the code for this catalogue.

---

## Counts

| Area | Prefix | Functions |
|---|---|---|
| App shell, navigation, global system behaviour | SHELL | 54 |
| Home | HOME | 12 |
| Lock, unlock, login, session | LK | 30 |
| Settings (excluding profile) | ST | 41 |
| Passwords | PW | 39 |
| Emails & mobile numbers | CT | 13 |
| Profile and personal details | PR | 9 |
| Shared links (owner + recipient) | SH | 24 |
| Documents | DOC | 37 |
| Files (upload, preview, download) | FILE | 17 |
| Notes | NOTE | 25 |
| Bills & Dates (reminders) | REM | 21 |
| Vehicles | VEH | 24 |
| Relations / linking | REL | 7 |
| Money overview, quick update, SMS | MON | 20 |
| Bank accounts | BANK | 19 |
| Debit cards | DEB | 14 |
| Credit cards and card bills | CRD | 21 |
| Card scanner | SCAN | 9 |
| **Total** | | **436** |

Rows marked **DUP** (one function, several entry points): 52. They are listed once; the entry count is not added to the total.

---

## SHELL — App shell, navigation and global system behaviour (54)

| ID | Function | Object | Entry point(s) | Platforms | Tier | Defect / R note | Source |
|---|---|---|---|---|---|---|---|
| SHELL-01 | Top-bar page title (h1 = nav label of current route; fallback "Vault") | Shell | Every in-app page | All | S | A-U19/C-U21 branding "Vault"→RomOS; C-U22 `/money/update` shows "Money" | `c/layout/page-title.tsx:7-14` |
| SHELL-02 | Bottom tab bar: Home, Documents, Cards, Passwords, More (56px). "Cards" opens credit cards and is active on credit and debit routes | Navigation | Fixed at bottom | Ph | F | C-U2 Money/bank/debit not tabs | `c/layout/bottom-tab-bar.tsx:11-16,72-84` |
| SHELL-03 | Navigation sheet (left): full grouped nav with counts, closes on navigate, "Install app" button when available | Navigation | Phone "More" tab; tablet top-bar menu button | Ph, Tab | F | A-U13 Emails/Shared/Settings buried | `c/layout/mobile-nav.tsx:28-34`; `c/layout/top-bar.tsx:16-20` |
| SHELL-04 | Desktop sidebar: groups Start / Documents & notes / Money & cards / Sign-in & contacts + footer Settings; per-item counts (none for Home, Money; Shared = live shares); active item `aria-current` + bar; `/notes` not active on `/notes/dates` | Navigation | Always visible | lg+ | F | — | `c/layout/app-sidebar.tsx`; `c/layout/sidebar-nav.tsx:28-97`; `lib/nav.ts:32-63,90-93`; `lib/selectors.ts:65-78` |
| SHELL-05 | Collapse/expand sidebar to 64px rail; brand mark expands when collapsed; rail tooltips show label + count; state in `localStorage["vault-sidebar-collapsed"]`, synced across tabs; 200ms width transition (off under reduced motion) | Navigation | Sidebar header button, brand mark | lg+ | O* | — | `c/layout/app-sidebar.tsx:12-37,58-72` |
| SHELL-06 | ⌘B / Ctrl+B toggles the sidebar (also fires below lg; tooltip shows "⌘B" on all platforms) | Navigation | Keyboard | Dk | O* | C-U23 | `c/layout/app-sidebar.tsx:47-56` **(verified)** |
| SHELL-07 | Brand link to Home | Navigation | Sidebar header; nav sheet header | lg+, Ph, Tab | F | — | `c/layout/app-sidebar.tsx:96-105` |
| SHELL-08 | **DUP** Section-aware add: on a module page, add opens that module's add form (`<module>?new=1`); on Home/Shared (and Settings for top-bar) it opens the Quick add menu instead | Any item | Phone FAB (56px, bottom-right above tab bar; hidden on `/settings*`, `/money/update`); top-bar "Add" (md+; on `/money/update` reads "Add wallet or investment") | Ph (FAB), md+ (top bar) | O | A-U5/B-P10 inline add hidden on phone in 6+ modules; C-U22 | `c/layout/bottom-tab-bar.tsx:47-66`; `c/layout/top-bar-add.tsx:10-33`; `lib/nav.ts:98-117` |
| SHELL-09 | Quick add menu "Add to Vault": main 6 (Password, Document, Bill→`/notes/dates?new=bill`, Note, Credit card, Date) + more 5 (Debit card, Bank account, Vehicle, Wallet or investment, Email or mobile number). Phone: drawer with tile grid, haptic on open; md+: dropdown | Any item | FAB/top-bar Add on Home & Shared; Home empty state "Add item" | All | O | C-U6 no quick add for a card bill; "Bill" creates a reminder | `c/layout/quick-add-menu.tsx:38-106`; `lib/nav.ts:65-81` |
| SHELL-10 | Open command search | Search | Top-bar field "Search your vault ⌘K" (md: 16rem, lg: 20rem); top-bar search icon (phone) | All | F | — | `c/layout/command-search.tsx:82-100` **(verified)** |
| SHELL-11 | ⌘K / Ctrl+K toggles search; hint shows "⌘K" or "Ctrl K" by platform | Search | Keyboard | Dk | F | — | `c/layout/command-search.tsx:51-60` **(verified)** |
| SHELL-12 | Search with empty query shows **Recent** (5 most recently opened/updated items with relative time), **Add** (every module's add action) and **Go to** (every nav item) | Search | Search dialog | All | F | — | `c/layout/command-search.tsx:75-77,125-171` **(verified)** |
| SHELL-13 | Search with a query: results grouped by collection, best score, ≤10 per group; all tokens must match; accent-insensitive; numbers matched with spaces/dashes ignored; subtitle shows where it matched; **private fields show only "Matches <field>" while privacy is on**; Add/Go to filtered by label | Search | Search dialog | All | F | R-PRIV §1 (already compliant; must stay) | `c/layout/vault-search.ts:52-65,202-288`; `command-search.tsx:74` |
| SHELL-14 | Search coverage: indexes documents, vehicles, bank accounts, debit, credit, credentials, contacts, notes (+ related items' titles). **Not indexed:** reminders, holdings (wallets/cash/investments), file names, amounts, full card/account numbers (last four only), card statements; vehicle papers by title only | Search | — | All | F | B-P9, B-P14, C-U8 | `c/layout/vault-search.ts:80-180`; `lib/relations.ts:59-68` |
| SHELL-15 | Select a search result → navigate to `<module>?id=<id>` (module selects/opens it) | Search | Search dialog | All | F | — | `lib/relations.ts:348-350` |
| SHELL-16 | Search no-results message ("Try a name, tag, bank, last four digits or a word from a note.") + screen-reader live count; 16px input on phones (no iOS zoom); dialog at top on phone, 25% height md+ | Search | Search dialog | All | F | — | `c/layout/command-search.tsx:107-124` **(verified)** |
| SHELL-17 | **DUP** Privacy mode toggle (flips synced `preferences.maskByDefault`); toast "Sensitive values shown/hidden"; label "Privacy on/off" on lg | Preferences | Top-bar eye icon; Settings › Privacy switch (see ST-19) | All | F* (J11 constant, unranked) | R-PRIV §3.1/§3.9 (toggle wording; passwords never follow it, A-U1) | `c/layout/privacy-toggle.tsx:8-31`; `c/settings/vault-preferences.tsx:14-19` |
| SHELL-18 | **DUP** Theme toggle light ↔ dark (resolves "system" first) | Preferences | Top-bar icon; Settings › Appearance (ST-23, adds System) | All | O* | C-U30 occupies prime phone space | `c/layout/theme-toggle.tsx:7-21` |
| SHELL-19 | Sync status indicator: synced ("Up to date" / "…and available offline"), syncing (spinner), N pending, offline ("Offline · N pending"), failed (red), session (red shield); tooltip detail + "Last synced N min ago" refreshed every 30s; label text on lg; live region for failed/offline/session; hidden until store ready | Sync status | Top bar | All | S | — | `c/layout/sync-status.tsx:201-334`; `c/layout/vault-sync-indicator.tsx:162` |
| SHELL-20 | Sync indicator tap actions: offline → toast "You're offline"; failed → retry sync (toast "Sync didn't finish" if retry fails); session → sign in again | Sync status | Top-bar indicator | All | S | — | `c/layout/sync-status.tsx`; `c/layout/vault-sync-indicator.tsx:57-63` **(verified)** |
| SHELL-21 | Account avatar menu (name + "Personal vault" on lg): Settings, Lock vault, Sign out ("Signing out…" spinner, no confirm) | Session | Top-bar avatar | All | O* | R-DEST §2 (sign out has no confirm, A-U22); C-U31 | `c/layout/account-button.tsx:36-82` |
| SHELL-22 | Conflict notice toast "An item was edited on two devices" / "N items…", says which edit was kept | Sync | Automatic | All | S | — | `c/layout/vault-sync-indicator.tsx:9-25,46-56` **(verified)** |
| SHELL-23 | Undecryptable items toast "N items couldn't be decrypted… They stay hidden and untouched" | Sync | Automatic | All | S | — | `c/layout/vault-sync-indicator.tsx:35-43` **(verified)** |
| SHELL-24 | Store write-failure toast "A change couldn't be saved on this device, so it was undone. Try again." | Store | Automatic | All | S | — | `lib/vault-store-core.ts:149`; `lib/vault-store.tsx:230` |
| SHELL-25 | Copy feedback (every copy action): toast "Copied <label> · Clipboard clears in 30s"; clipboard cleared after 30s only if unchanged; skipped when page was hidden/blurred and read permission missing; waits for focus; failure toast "Couldn't copy <label>"; button icon becomes a check for 1.5s | Clipboard | All copy buttons | All | VF | **B5**; R-PRIV §3.5 (honest toast); A-U2 | `lib/use-copy.ts:6,38-141` |
| SHELL-26 | Undo toasts after reversible actions (delete, archive, unlink, balance edit, bill actions, mark done, share-in import); Sonner 4s lifetime; store allows 10s for deletes with files/shares, then "Too late to undo…" | Store | Toast action "Undo" | All | S | **B17**; R-DEST T1 (lifetime ≥ store window) | `lib/vault-store-core.ts:150,294,685-719`; Sonner `TOAST_LIFETIME` |
| SHELL-27 | Toast placement: bottom-right; on phones sits above the tab bar (`--toast-mobile-bottom`) | Shell | — | All | S | — | `app/layout.tsx:53`; `app/globals.css:335-336` |
| SHELL-28 | Haptic feedback (`navigator.vibrate`): password copy, saves (credential, contact, document, reminder, vehicle, bank, cards, money item), mark paid/done, money moved, share link created, Quick add open. None in Notes, on deletes, balance edits | Feedback | Automatic | Ph/AN (where supported) | S | B-P19, C-U26 inconsistent | `lib/haptics.ts`; grep `haptic(` (17 call sites) **(verified)** |
| SHELL-29 | Android back button: closes fullscreen viewer → top open dialog/alertdialog/menu/listbox (dispatches Escape) → module back handlers (document selection, lock gate) → history back skipping same-path entries → Home | Navigation | Hardware/gesture back | AN | S | R-DEST §3 (back closes confirm without acting) | `lib/native/back-navigation.ts:3-90`; `c/layout/android-back-handler.tsx` |
| SHELL-30 | Double back to exit at `/` or `/login`: toast "Press back again to exit", second press within 2s exits | Navigation | Back at root | AN | S | — | `lib/native/back-navigation.ts:47-90`; `c/layout/android-back-handler.tsx:23-26` |
| SHELL-31 | Overlay model: detail = right sheet md+ / bottom drawer phone; form = centred dialog md+ / drawer phone; settings dialogs = dialog / drawer. Switch at 768px (`useIsDesktop`; SSR fallback = phone) | Overlays | All detail/form/settings overlays | All | S | — | `c/common/detail-overlay.tsx:17-49`; `c/common/form-overlay.tsx:97-211`; `c/settings/settings-overlay.tsx:48-98`; `lib/use-media-query.ts:17` |
| SHELL-32 | Swipe down to dismiss bottom drawers; **blocked while a form has unsaved changes** | Overlays | Drawer drag | Ph | S | — | `c/common/form-overlay.tsx:142` (`dismissible={!guarded}`) |
| SHELL-33 | Unsaved-changes guard on every form: closing via Cancel, Escape, outside tap or Android back with changes opens "Discard unsaved changes?" (Keep editing / Discard changes); `beforeunload` guard while dirty | Forms | All `FormOverlay` forms | All | S | R-DEST §3 (neutral styling; currently destructive `ConfirmDeleteDialog`, A-U11) | `c/common/form-overlay.tsx:28-113` |
| SHELL-34 | Enter in a text field moves focus to the next field instead of submitting (phone drawer forms only) | Forms | All `FormOverlay` forms | Ph | S | — | `c/common/form-overlay.tsx:84-96,133-148` |
| SHELL-35 | "Skip to content" link | Shell | Tab from page top | All (keyboard) | S | — | `app/(app)/layout.tsx:28-33` |
| SHELL-36 | Route loading skeletons: per-route `loading.tsx` plus store-phase skeletons chosen by URL prefix in `VaultContent` (unknown routes → Home skeleton) | Loading | Every route | All | S | **B12** `/money/update` shows Money skeleton | `c/layout/vault-content.tsx:25-67`; `app/(app)/**/loading.tsx` |
| SHELL-37 | Vault load failed state: "You're offline" (network) or "Couldn't load your vault" + "Try again" with spinner | Vault state | `<main>` | All | S | — | `c/layout/vault-content.tsx:69-99` |
| SHELL-38 | Session ended / expired state in `<main>`: revoked → "Your session ended… Offline data on this device was removed"; expired → "…Changes you made here are kept and sync after you sign in"; "Sign in again" (clears local data, signs out locally, → `/login?signedOut=1`; toast on failure) | Session | `<main>`; sync indicator session state | All | S | — | `c/offline/session-ended.tsx:12-54` **(verified)** |
| SHELL-39 | Route error page "Something went wrong — This section couldn't load. Your encrypted data is unaffected…" + digest + "Try again" + "Go to dashboard"; marks OTA boot failed | Error | Any route error | All | S | — | `app/(app)/error.tsx:22-56` |
| SHELL-40 | Not-found page "Page not found" + "Go to dashboard" | Error | Unknown route; unknown settings section | All | S | — | `app/(app)/not-found.tsx:5-19` |
| SHELL-41 | Global error page "Vault hit an unexpected error" (dark theme from localStorage) + "Try again" + "Reload" | Error | Root failure | All | S | — | `app/global-error.tsx:38-79` |
| SHELL-42 | Page enter fade 200ms (motion-safe); global reduced-motion override disables animations; `list-in` stagger; `press` scale | Motion | Every page | All | S | — | `app/(app)/template.tsx:1-3`; `app/globals.css:378-428` |
| SHELL-43 | Browser `theme-color` meta follows the active theme | Shell | Automatic | All (browser chrome) | S | — | `c/layout/theme-color-sync.tsx:6-22` |
| SHELL-44 | Standalone PWA: overscroll disabled, nav text selection disabled | Shell | Installed app | PWA/AN | S | — | `app/globals.css:348-356` |
| SHELL-45 | PWA "Update available — Reload to use the latest version. You'll unlock your vault again." persistent toast with Reload | App update | Automatic | Web/PWA (not AN) | S | — | `c/offline/pwa-controller.tsx:41-45,71-79` **(verified)** |
| SHELL-46 | Android OTA "Update ready — It installs the next time you open Vault." toast with Restart; checks on visibility/online after boot confirmation | App update | Automatic | AN | S | — | `c/ota/ota-controller.tsx:25-43,196-204` **(verified)** |
| SHELL-47 | Service worker registration (production) and offline shell URL warming (incl. `/money/update`) | Offline | Automatic | Web/PWA | S | — | `c/offline/pwa-controller.tsx`; `lib/ota/shell-urls.ts:5` |
| SHELL-48 | **DUP** Install app (browser install prompt); toasts "Installing Vault" / "Couldn't start the install — Use your browser's menu" | App | Nav sheet; Settings › Offline "Install Vault" (ST-29); auth layout ghost button (LK-24) | Web | R* | — | `c/offline/install-app-button.tsx:12-31` **(verified)** |
| SHELL-49 | PWA share target: manifest POST `/share-target` → service worker redirects to `/notes#share&…` (see NOTE-25) | Share-in | OS share sheet | PWA | F* | iOS has no share_target (inferred) | `app/manifest.ts:19-24`; `public/sw.js:696-717` **(verified)** |
| SHELL-50 | Metadata: tab title template "%s · Vault"; manifest name/short name "Vault", portrait, dark background | Branding | Browser tab, OS launcher | All | S | A-U19, B-P21, C-U21 (RomOS required) | `app/layout.tsx:19-29`; `app/manifest.ts:8-16` |
| SHELL-51 | Item access tracking: opening an item's detail (or selecting it in a carousel) calls `markAccessed` (throttled 60s); feeds Recent in search (SHELL-12) and Home (HOME-11) | Store | Automatic on open | All | S | — | `useTrackAccess` in 9 views (grep) **(verified)**; `lib/vault-store.tsx:357-363`; `lib/vault-store-core.ts:727` |
| SHELL-52 | Main content padding clears tab bar + FAB + safe area on phones; top bar sticky with safe-area top padding and translucent blur | Shell | Layout | Ph/AN | S | — | `app/(app)/layout.tsx:38`; `c/layout/top-bar.tsx:12-38` |
| SHELL-53 | Headless background syncers mounted inside the unlocked vault: `OfflineCopySync`, `ReminderSync`, `ShareInboxSync`, `ImportantDateNotifications`, `SmsSyncProvider` (see ST-41, CRD-19, NOTE-25, REM-20, MON-18) | System | Automatic | All / AN | S | — | `app/(app)/layout.tsx:12-48` |
| SHELL-54 | Cross-tab sync of device-local preferences: lock settings and offline flag react to `storage` events from other tabs | System | Automatic | Web | S | — | `lib/vault/preferences.ts:94`; `lib/sync/offline-flag.ts:39` **(verified)** |

## HOME — Home dashboard (12)

| ID | Function | Object | Entry point(s) | Platforms | Tier | Defect / R note | Source |
|---|---|---|---|---|---|---|---|
| HOME-01 | KPI "Bills due": count = open card bills (any date) + non-card bill reminders due within 7 days; note "N overdue" / "N due soon" / "None urgent" / "All clear"; links to `/#home-bills` or `/#home-dates` | Card bill, Reminder | Home KPI strip | All | W | C-U6 two bill systems; C-U15 windows differ | `c/dashboard/dashboard-view.tsx:134-170`; `c/dashboard/home-kpis.tsx` |
| HOME-02 | KPI "Security score" (100 − penalties for at-risk/old passwords, no recovery key, auto-lock Never, stay-unlocked) + label; links to first tip (`/passwords` or `/settings/security`) | Security score | Home KPI strip | All | O* (J13) | A-U6 can't deep-link to "Needs attention"; score ignores backups (J12) | `lib/security-score.ts`; `dashboard-view.tsx:62` |
| HOME-03 | KPI "Balance" = `max(0, floor(net/total×100))%` with "After dues" / "Dues are more" / "Add balances"; links to `/money`; **never masked** | Money summary | Home KPI strip | All | F | C-U1; R-PRIV S3 (derived figures must follow privacy) | `dashboard-view.tsx:145-169`; `lib/money.ts:157-159` |
| HOME-04 | Credit card bills grid: first 4 then "Show all N" / "Show fewer"; "No card bills to pay"; only shown if ≥1 credit card | Card bill | Home | All | W/M | — | `c/credit-cards/bill-list.tsx:19-69`; `dashboard-view.tsx:198-204` |
| HOME-05 | Bill card content: bank monogram, nickname (whole card links to `/credit-cards?id=`), `•• 1234`, pill (N days left / Due today / overdue / Check autopay / No due date; warning border <3 days), amount or "No amount yet", due/autopay line, "Previous bill not paid" | Card bill | Home | All | W/M | C-U15 | `c/credit-cards/bill-card.tsx:106-172`; `lib/card-bills.ts:415-429` |
| HOME-06 | Home bills amount eye toggle (only when a bill has a recorded statement; local, resets) | Card bill | Home bills header | All | W/M | R-PRIV §3.1 (no per-page toggles) | `c/credit-cards/bill-list.tsx:35-37` **(verified)** |
| HOME-07 | Card payment reminder prompt "Get reminded before bills are due — Turn on" (shown when permission is "prompt" and card reminders enabled); toasts "Payment reminders are on" / "Reminders are off…" | Preferences | Under card bills | AN | W/M | — | `c/dashboard/reminder-prompt.tsx:9-31` |
| HOME-08 | "Bills & dates" card: up to 3 reminders overdue or due in 7 days, rows link to the reminder, "Show all N" → Bills & Dates | Reminder | Home | All | W | B4 expiring documents/vehicle papers never shown on Home | `c/dashboard/due-reminders-card.tsx:228-268` |
| HOME-09 | Recent activity: 6 most recent items (added/updated/opened) across linkable collections, relative time + full-timestamp tooltip (holdings excluded) | Any item | Home | All | F* | — | `c/dashboard/recent-list.tsx`; `lib/selectors.ts:169-197` |
| HOME-10 | Categories launcher: phone/tablet 4/6-column tile grid of the 11 module items; desktop grouped list with counts in a right column | Navigation | Home | All | F | C-U29 duplicates nav | `c/dashboard/category-list.tsx:17-63` |
| HOME-11 | Empty vault state "Nothing stored yet — Add your first document, card or password…" + "Add item" (Quick add) + categories | Shell | Home with no items | All | S | — | `dashboard-view.tsx:174-188` |
| HOME-12 | Layout order: phone KPIs → categories → card bills → bills & dates → recent; desktop two columns with categories on the right | Shell | Home | All | S | — | `dashboard-view.tsx:194-209` |

Card bill actions shown on Home (Mark paid, Add bill) are CRD-10 and CRD-12.

## LK — Lock, unlock, login and session (30)

| ID | Function | Object | Entry point(s) | Platforms | Tier | Defect / R note | Source |
|---|---|---|---|---|---|---|---|
| LK-01 | Vault gate chooses the screen by session status: unlocked → app (or pending recovery-key step); needs-setup → setup; locked → lock or recovery; loadError → unavailable; else loading | Vault session | Wraps every `(app)` route | All | S | — | `c/lock/vault-gate.tsx`; `app/(app)/layout.tsx:21` |
| LK-02 | Unlock with master password (field autofocused, eye toggle; "Unlock" / "Unlocking…") | Vault session | Lock screen | All | VF* (precedes J1 after auto-lock) | A-U23 autoFocus on mobile | `c/lock/lock-screen.tsx:94` |
| LK-03 | Wrong password clears the field and shows the error inline | Vault session | Lock screen | All | VF* | — | `c/lock/lock-screen.tsx` |
| LK-04 | Rate-limit countdown "Try again in Ns" on the unlock / reset buttons | Vault session | Lock screen; recovery unlock | All | S | No explanation of why (A-T6) | `c/lock/use-retry-countdown.ts` |
| LK-05 | Lock notices: password changed / changed elsewhere / keys changed elsewhere; subtitle says "new master password" after a change | Vault session | Lock screen | All | S | — | `c/lock/lock-notice.tsx` |
| LK-06 | Offline chip "Offline. You can still unlock." when keys are cached | Vault session | Lock screen | All | S | — | `c/lock/lock-screen.tsx` |
| LK-07 | Login/master password mismatch note on the lock screen | Vault session | Lock screen | All | S | — | `c/lock/lock-screen.tsx`; `c/lock/use-password-handoff.ts:126` **(verified)** |
| LK-08 | "Forgot master password?" → recovery unlock screen | Vault session | Lock screen link | All | R* (J12) | — | `c/lock/lock-screen.tsx` |
| LK-09 | Reset master password with recovery key: key (mono, uppercase) + new password + confirm → "Reset and unlock" (countdown) → new recovery key shown; no-key state "No recovery key" + "Back to unlock" | Recovery key | Recovery unlock screen | All | R* | — | `c/lock/recovery-unlock.tsx` |
| LK-10 | Create master password on first run: password + confirm + strength → "Create vault" → recovery key step | Vault session | Setup screen | All | R | — | `c/lock/setup-master-password.tsx` |
| LK-11 | Recovery key step: key in numbered groups (screen-reader text), Copy, Download `vault-recovery-key.txt` (toast "Recovery key downloaded"), clipboard warning, "I've saved it" → confirm group N (O→0, I/L→1 tolerated) with "Show key again"; cannot be skipped | Recovery key | After setup, recovery reset, Settings create/regenerate key | All | R* | R-PRIV S1 (recovery key); A-U19 filename branding | `c/lock/recovery-key-step.tsx` |
| LK-12 | A recovery key generated just before an auto-lock is held and shown again after unlock | Recovery key | Automatic | All | S | — | `c/lock/vault-gate.tsx:40-59`; `c/lock/recovery-key-hold.ts` |
| LK-13 | Vault loading screen "Opening your vault…" (skeleton) | Vault session | Gate | All | S | — | `c/lock/vault-loading.tsx` |
| LK-14 | Vault unavailable: offline / network / corrupt → "Try again" + Sign out; signed_out → "Sign in" link | Vault session | Gate | All | S | — | `c/lock/vault-unavailable.tsx` |
| LK-15 | Lock shell: brand + footer "Your master password never leaves this device…" around every gate screen | Shell | Gate screens | All | S | A-U19 branding | `c/lock/lock-shell.tsx:10` |
| LK-16 | Android back on gate screens: recovery → password screen; otherwise exits | Navigation | Back button | AN | S | — | `c/lock/vault-gate.tsx:77-81` |
| LK-17 | Login with master password only (no username/email field, no forgot link); hint "First time? Use your temporary password." | Account | `/login` | All | O* | Dev-only prefilled constant exists (`login-form.tsx:36`, value not repeated) | `app/(auth)/login/page.tsx`; `c/auth/login-form.tsx` |
| LK-18 | Login notice banners from `?signedOut=1|all`, `?reset=1`, `?session=ended` | Account | `/login` | All | S | — | `lib/auth/messages.ts:20-49` |
| LK-19 | `?next=` (sanitized) returns to the original page after login | Account | `/login?next=` (set by watchdog/session end) | All | S | — | `app/(auth)/login/page.tsx`; `c/auth/session-watchdog.tsx` |
| LK-20 | First sign-in password setup (server "setup" state): choose password + confirm, must differ from temporary, "Back to sign in" | Account | `/login` | All | R | — | `c/auth/setup-password-form.tsx` |
| LK-21 | Password handoff: the password typed at login unlocks the vault automatically (no second prompt); on first run it creates the vault | Vault session | After login | All | S | Runtime unconfirmed (A-§11.2) | `c/lock/use-password-handoff.ts:111-136` **(verified)**; `vault-gate.tsx:61-68` |
| LK-22 | Sign-in password alignment after unlock: if login and master password differ, the app combines them; toasts "You now have one password — From now on, sign in with your master password." or "Your sign-in password is still separate… will try… next time"; may sign out other sessions | Account | Automatic after unlock | All | S | **Missed by inventories** | `c/lock/use-password-handoff.ts:23-104` **(verified)** |
| LK-23 | **DUP** Sign out on this device (no confirm; refused offline with toast "Couldn't sign out") | Session | Account menu; Settings › Security › This device; lock screen "Finished here? Sign out"; vault-unavailable screen; session-ended "Sign in again" (SHELL-38) | All | O* | R-DEST §2 (A-U22) | `c/layout/account-button.tsx:57-79`; `c/auth/sign-out-button.tsx`; `c/auth/use-sign-out.ts:23-27`; `c/lock/lock-screen.tsx` |
| LK-24 | Auth layout: brand, "Install app" ghost button (SHELL-48), encryption footer | Shell | `/login` | All | S | Branding | `app/(auth)/layout.tsx:25` |
| LK-25 | Auto-lock after inactivity (pointer, keyboard, wheel, touch reset the timer; check on focus) | Vault session | Automatic (ST-07) | All | S | — | `lib/vault/auto-lock.ts:16,55-80` |
| LK-26 | Lock when the app is hidden, after a grace delay | Vault session | Automatic (ST-08) | All | S | "Immediately" breaks copy→switch→paste (A-T1) | `lib/vault/auto-lock.ts:57-63` |
| LK-27 | **DUP** Lock vault now; lock is broadcast to every open tab of the same user | Vault session | Account menu "Lock vault"; Settings › Security "Lock now" | All | O* | — | `c/layout/account-button.tsx`; `c/settings/master-password-section.tsx:141`; `lib/vault/session-controller.ts:39-50,139-140` **(verified)** |
| LK-28 | Session watchdog: checks the session every 5 min, on focus and visibility (≥30s gap); revoked/missing → wipe + redirect to login with `next` | Session | Automatic | All | S | — | `c/auth/session-watchdog.tsx` |
| LK-29 | Cross-tab sign-out signal (other tabs follow a sign-out) | Session | Automatic | Web | S | Inferred from channel use | `lib/auth/session-signal.ts:19-21` **(verified: BroadcastChannel)** |
| LK-30 | Biometric unlock: **none** in UI | — | — | — | — | Not a function; recorded so it is not assumed to exist (A-U, T6) | `c/lock/*` (grep) |

Note: LK-30 is a recorded absence, counted to keep the table honest but not a function to preserve.

## ST — Settings (41)

| ID | Function | Object | Entry point(s) | Platforms | Tier | Defect / R note | Source |
|---|---|---|---|---|---|---|---|
| ST-01 | **DUP** Open Settings | Settings | Account menu "Settings"; sidebar footer; nav sheet footer; search "Go to" | All | O* | C-U31 three places | `c/layout/account-button.tsx:57-61`; `c/layout/sidebar-nav.tsx:95-97` |
| ST-02 | Settings list with groups Account (Profile, Security) · Preferences (Privacy, Reminders, Appearance) · Data (Data & backup, Offline, About); `/settings/[section]` routes; unknown section → 404; at lg two columns with Profile shown on `/settings` | Settings | `/settings` | All | O* | 3 taps to a section on phone | `c/settings/settings-sections.ts`; `c/settings/settings-list.tsx:20`; `app/(app)/settings/layout.tsx` |
| ST-03 | Section header with "Back to settings" arrow (<lg, replace navigation), icon (lg), title + description | Settings | Every section | All | O* | — | `c/settings/settings-detail.tsx:83-111` |
| ST-04 | Master password status: "Vault is unlocked on this device", offline-keys note, badge "Recovery key set" / "No recovery key"; controls disabled unless unlocked | Vault session | Security | All | R* | — | `c/settings/master-password-section.tsx:40-90` |
| ST-05 | Change master password dialog: current + new + confirm (≥12, strength), same/mismatch/weak validation, live Check → Encrypt → Save progress, not dismissible while pending; success locks device, signs out other devices, realigns sign-in (15s error toast if realignment fails); wrong current password clears + refocuses | Vault session | Security › Change | All | R* | — | `c/settings/change-master-password-dialog.tsx:111-133`; `settings-overlay.tsx:42-46` |
| ST-06 | Create / regenerate recovery key: master password → locked overlay (no close) → LK-11 step → toast "Recovery key saved…" | Recovery key | Security › Create key / Create new key | All | R* (J12) | R-DEST T2 (regenerate) | `c/settings/regenerate-recovery-key-dialog.tsx`; `settings-overlay.tsx:25,57,80` |
| ST-07 | Lock after inactivity select: 1, 5 (default), 15, 30, 60 min, Never (device-local) | Lock prefs | Security › Auto-lock | All | R* | — | `c/settings/master-password-section.tsx:93-105`; `lib/vault/preferences.ts:6-21` |
| ST-08 | Lock when hidden switch (default off) + "When hidden, lock" delay: Immediately, 15s, 30s (default), 1 min, 5 min | Lock prefs | Security › Auto-lock | All | R* | — | `master-password-section.tsx:107-125` |
| ST-09 | Stay unlocked on this device switch (enabled only with Never + hidden off). Choosing "Never" immediately opens "Stay unlocked after a restart?" (destructive-styled "Stay unlocked" / "Ask for my password") | Lock prefs | Security › Auto-lock | All | R* | **B7**; R-DEST §3 neutral styling | `master-password-section.tsx:31-36,127-160` |
| ST-10 | Sessions list ("Where you're signed in"): device icon, name, "This device", active/signed-in times, approx. location, IP; Refresh; states loading / error + Retry / ended + Sign in again / empty; failure toasts with "Try again" | Auth session | Security | All | R* | — | `c/account/sessions-panel.tsx:71-77,165-207`; `c/account/session-row.tsx` |
| ST-11 | Sign out one other session (confirm; toasts "Signed out X" / "That session had already ended") | Auth session | Session row "Sign out" | All | R* | R-DEST T2 | `c/account/sessions-panel.tsx` |
| ST-12 | Sign out other devices / Sign out everywhere (each confirmed) | Auth session | Security sessions group | All | R* | R-DEST T2 (revoke other sessions) | `c/account/sessions-panel.tsx:32-52` |
| ST-13 | Device history: badges This device / Trusted / Signed out, "Offline on"; states skeleton / error + Retry / empty | Device | Security | All | R* | — | `c/account/devices-list.tsx` |
| ST-14 | "Trust this device" switch (current device; label only; toast on failure) | Device | Device history | All | R* | — | `c/account/devices-list.tsx` |
| ST-15 | Remove another device (trash, confirmed; toasts "Removed X" / "Couldn't remove X") | Device | Device history | All | R* | R-DEST T2 | `c/account/devices-list.tsx` |
| ST-16 | Recent security activity: last 20 events, relative time, warning icons; states skeleton / error + Retry / ended / empty | Security event | Security | All | R* | — | `c/account/security-activity.tsx` |
| ST-17 | **DUP** Delete account: master password + type `DELETE`; wipes device, redirects `/login?signedOut=1` | Account | Security › Danger zone; Data & backup › Danger zone | All | R | R-DEST T3 (one place only; counts + backup first) | `c/account/delete-account-dialog.tsx:88-117`; `security-settings.tsx:56-57`; `data-settings.tsx:149` |
| ST-18 | Sign out (This device) — see LK-23 | Session | Security › This device | All | O* | — | `c/settings/security-settings.tsx:50-51` |
| ST-19 | Privacy mode switch "Mask card numbers, passwords and account numbers by default. Same as the eye toggle in the top bar." (synced; default on) — same preference as SHELL-17 | Preferences | Settings › Privacy | All | F* | R-PRIV §3.3 (label must say exactly what it does) | `c/settings/vault-preferences.tsx:14-19`; `lib/vault-store-core.ts:146` |
| ST-20 | Card "Payment reminders" switch; description "Amounts stay out of notifications while privacy mode is on" | Preferences | Settings › Reminders | All (delivered AN) | W/M | Only card bills configurable here | `c/settings/reminder-settings.tsx:56-58` **(verified)** |
| ST-21 | Notification permission row: unsupported ("delivered by the Vault Android app"), granted, denied + "Open settings", default + "Allow"; refreshed on visibility | Preferences | Settings › Reminders | All / AN | W/M | — | `c/settings/reminder-settings.tsx:29-42` |
| ST-22 | "Remind me" day chips (warning if none) + time select ("Android may deliver a little later") | Preferences | Settings › Reminders | AN effective | W/M | — | `c/settings/reminder-settings.tsx:60-95` |
| ST-23 | Theme picker Light / Dark / System radio cards (see SHELL-18) | Preferences | Settings › Appearance | All | O* | — | `c/settings/theme-picker.tsx` |
| ST-24 | Server storage usage vs quota, item and file counts; skeleton; error + Retry | Storage | Data & backup | All | R* | — | `c/settings/data-settings.tsx:28-110` |
| ST-25 | Export backup: master password → sync first → progress (phases, counts) → "{file} saved with N items and M files", failure summary, "Download again"; toasts "Backup downloaded" / "…with gaps" | Backup | Data & backup › Export | All | R* (J12) | R-DEST T3 needs inline link from erase/delete | `c/settings/backup-export-dialog.tsx` |
| ST-26 | Restore backup: `.vaultbackup` picker (≤512 MB) + summary → backup password → "When an item already exists": Keep current / Use backup → "Replace items with the backup?" confirm → progress → report Restored / Skipped / Failed with reasons; toasts | Backup | Data & backup › Restore | All | R* | R-DEST T2 (overwrite); A-U11 | `c/settings/backup-restore-dialog.tsx:214-230` |
| ST-27 | Add sample data (idempotent; "already in your vault"; needs ready phase) | Sample data | Data & backup | All | R* | Uses hard-coded owner name fallback (PR-09) | `c/settings/sample-data-button.tsx:20` |
| ST-28 | Erase vault data: one AlertDialog with counts; keeps profile, contacts, preferences; no undo; toasts "Vault erased" / "Couldn't erase" | Vault | Data & backup › Danger zone | All | R | **B6** (file count excludes vehicle/reminder files); R-DEST T3 (password + `ERASE`, G1-6); A-U10 | `c/settings/erase-data-button.tsx:25-38`; `data-settings.tsx:105`; `lib/vault-store-core.ts:145,825-835` |
| ST-29 | App install row: Install button or "Installed" badge (SHELL-48) | App | Settings › Offline | Web | R* | — | `c/settings/offline-settings.tsx:163-180` |
| ST-30 | Offline readiness status badge: Off / Preparing / Not ready / Files missing / Ready ("Applies only to this browser") | Offline | Settings › Offline | Web/AN | R* | — | `c/settings/offline-status.ts:9-34` |
| ST-31 | "Use Vault offline" switch (disabled while offline when off); toasts on/off/failure | Offline | Settings › Offline | Web/AN | R* | — | `c/settings/offline-settings.tsx:184-210` |
| ST-32 | "App shell" warning when service workers are unsupported | Offline | Settings › Offline | Web | S | — | `offline-settings.tsx:214` |
| ST-33 | **DUP** Sync now with status text (toasts up to date / offline / failed / session ended) | Sync | Settings › Offline › Sync; top-bar indicator when failed (SHELL-20) | All | R* | — | `offline-settings.tsx:218-224` |
| ST-34 | Pending changes count | Sync | Settings › Offline › Sync | All | S | — | `offline-settings.tsx:226` |
| ST-35 | Discard changes that can't sync (confirmed) | Sync | Settings › Offline › Sync | All | R | R-DEST T2 | `offline-settings.tsx:241,321` |
| ST-36 | Offline files row: "N of M files saved" summary, **Download <size>** / **Verify files**, live progress (count, bytes, segmented bar), **Stop**, free-space pre-check error, result toasts (out of space, stopped, integrity failures, success, damaged copies replaced), error + Retry (disabled offline) | File (offline cache) | Settings › Offline › Sync | Web/AN | R* | Inventory A did not read it | `c/offline/offline-files-row.tsx:40-230` **(verified)** |
| ST-37 | Storage on this device: usage estimate + "Keep data on this device" (persistent storage request; toasts "Storage protected" / "Your browser declined") | Offline | Settings › Offline | Web | R* | — | `offline-settings.tsx:259-290` |
| ST-38 | Clear local data (confirm; second "Discard unsynced changes?" if changes pending) | Offline | Settings › Offline › Danger zone | Web/AN | R | R-DEST T2 | `offline-settings.tsx:298-330` |
| ST-39 | Version: app version / installed update, last updated, update status (11 states incl. Offline, rolled back, incompatible) + Check / Reload / Restart | App update | Settings › About | All | R* | — | `c/settings/app-update.tsx:23-100` **(verified)** |
| ST-40 | "Technical details" disclosure: encryption line + credits chips | About | Settings › About | All | R* | Credits duplicated in `lib/settings-sections.ts` | `c/settings/settings-detail.tsx:48-72` |
| ST-41 | Automatic offline copy: when offline access is on and the app shell is saved, downloads every missing encrypted file after each sync (space-checked); re-checks app-saved state every 5s | File (offline cache) | Automatic | Web/AN | S | Inventories mention it only as "headless" | `c/offline/offline-copy-sync.tsx:19-97` **(verified)** |

## PW — Passwords (39)

| ID | Function | Object | Entry point(s) | Platforms | Tier | Defect / R note | Source |
|---|---|---|---|---|---|---|---|
| PW-01 | List header "Your passwords" with "{n} saved · {w} weak · {r} reused · {o} old" | Credential | `/passwords` | All | VF | — | `c/passwords/passwords-view.tsx:333-340` |
| PW-02 | Search logins (name, username, URL, notes, category, custom field labels/values) with clear-X | Credential | Passwords toolbar | All | VF | — | `c/passwords/passwords-toolbar.tsx`; `lib/credentials.ts:111-121` |
| PW-03 | `/` focuses login search (not while typing or in a dialog); hint at lg | Credential | Keyboard | Dk | VF | A-U17 only Passwords/Notes have it | `passwords-toolbar.tsx:29-38` **(verified)** |
| PW-04 | Sort Name / Last used (not persisted) | Credential | Toolbar select | All | VF | — | `passwords-toolbar.tsx:24,81-93` |
| PW-05 | Filter chips: All, "Needs attention" (only if count > 0), one per category with items (Social, Banking, Work, Shopping, Email, Other); scroll on phone, wrap on desktop | Credential | Toolbar | All | VF (J13 part O*) | A-U6 not in URL; chip hidden at 0 | `passwords-toolbar.tsx:40-46`; `lib/credentials.ts:9-16` |
| PW-06 | Pinned strip "Pinned · Tap the key to copy the password": monogram tiles with key quick-copy; name opens detail (horizontal scroll phone; 3/5-col grid desktop) | Credential | List top (when not filtering) | All | VF | — | `c/passwords/pinned-strip.tsx` |
| PW-07 | Same-site grouping: logins on the same registrable domain in an accordion; collapsed by default unfiltered, open when filtering; group row = shortest name, count, pin marker, health, joined usernames | Credential | "All passwords" list | All | VF | A-U3 | `lib/credentials.ts:46-53,89-109`; `c/passwords/credential-group.tsx`; `passwords-view.tsx:207-220` |
| PW-08 | Login row: category-tinted monogram (no favicon), name/username · host; desktop masked dots + health text; lg "last used"; phone compact health icon | Credential | List | All | VF | — | `c/passwords/credential-row.tsx:44-61`; `site-mark.tsx`; `health-indicator.tsx` |
| PW-09 | **DUP** Copy password (no reveal needed); haptic; records `lastUsedAt` (encrypted write + sync) | Credential | Row key button (all sizes); pinned tile key; detail password field | All | VF | SHELL-25/B5; A-U15 write per copy | `c/passwords/quick-copy-button.tsx:30`; `password-field.tsx:47`; `passwords-view.tsx:136-139` |
| PW-10 | **DUP** Copy username | Credential | Row (desktop only, revealed on hover/focus); detail Username field | md+ (row), All (detail) | VF | A-U4 missing on phone rows | `credential-row.tsx:64-74`; `credential-detail.tsx:130` |
| PW-11 | Open login detail | Credential | Tap row; pinned tile name; row menu "View details"; `?id=`; search result | All | VF | — | `credential-row.tsx`; `c/passwords/credential-row-menu.tsx` |
| PW-12 | **DUP** Open website (only if URL is safe; touches `lastUsedAt`); unsafe → "This link can't be opened safely. Edit it to fix." | Credential | Row menu "Open website"; detail Website field external icon | All | VF* | A-T1 (no copy+open combo) | `credential-row-menu.tsx:53`; `credential-detail.tsx:132-147` |
| PW-13 | **DUP** Pin / unpin login; toast "{name} pinned to top / unpinned" | Credential | Row menu (Star icon); detail "More"; form "Pin to top" switch | All | O* | A-U18 star vs pin icon | `passwords-view.tsx:167-170`; `credential-row-menu.tsx:48` |
| PW-14 | **DUP** Edit login | Credential | Row menu "Edit login"; detail footer "Edit login"; health warning "Update saved password" | All | O* | — | `credential-detail.tsx:58-111` |
| PW-15 | **DUP** Delete login: "Delete {name}?… Your account on the site isn't affected." → toast with Undo | Credential | Row menu; detail "More" | All | O* | R-DEST T1 (no confirm + longer undo) | `passwords-view.tsx:172-190,296-303` |
| PW-16 | Empty vault: "No passwords yet" + "Add password" + "Generator" | Credential | `/passwords` empty | All | S | — | `passwords-view.tsx:307-327` |
| PW-17 | No-results: "No logins match “q”" / "Nothing in {filter}"; Needs attention clear message "Every password is strong, unique and changed within the last year."; "Clear search and filters" | Credential | List | All | S | A-U17 | `passwords-view.tsx:376-390` |
| PW-18 | Deep link `?id=` opens detail (held 1.5s if not loaded, then toast "That password isn't in your vault anymore"); URL replaced with `/passwords` on close | Credential | Search, contact "Used in", Home security tile | All | S | — | `passwords-view.tsx:36,70,88-108` |
| PW-19 | Deep link `?new=1` opens add form | Credential | FAB, Quick add, search Add | All | S | — | `passwords-view.tsx` |
| PW-20 | Detail header: large monogram, name, host or category; footer note "Encrypted in your vault" | Credential | Detail | All | VF | — | `credential-detail.tsx:197-200` |
| PW-21 | Health warnings in detail (weak; reused naming up to 3 other logins; old) with explanation and "Update saved password" | Credential | Detail | All | O* (J13) | No password history (A-T4) | `credential-detail.tsx:58-77,114-127` |
| PW-22 | Username field (unmasked CopyField); label "Username · {contact label}" when linked to a contact | Credential | Detail | All | VF | G1-4 emails/phones not sensitive | `credential-detail.tsx:130` |
| PW-23 | Password field: always masked, eye reveal (resets every open), copy, strength meter; **ignores privacy mode** | Credential | Detail | All | VF | R-PRIV S1; G1-3 (stays concealed even with privacy off) | `c/passwords/password-field.tsx:28`; `credential-detail.tsx:131` |
| PW-24 | Recovery accordion: recovery contact value + copy + "View in Emails & mobile" (`/emails-mobile?id=`) | Credential, Contact | Detail | All | O* | — | `credential-detail.tsx:152-195` |
| PW-25 | Custom fields in detail (each copyable, **unmasked**) | Credential | Detail accordion | All | F* | R-PRIV S1/S4 (PINs in custom fields) | `credential-detail.tsx:171` |
| PW-26 | Notes in detail (plain text, **unmasked**) | Credential | Detail accordion | All | F* | R-PRIV S4 | `credential-detail.tsx:178` |
| PW-27 | Details accordion: category, last used, password changed, last updated, added | Credential | Detail | All | O* | — | `credential-detail.tsx:152-195` |
| PW-28 | **DUP** Add login | Credential | Header "Add password" (md+; hidden on phone); FAB `?new=1`; Quick add; search Add; empty state; generator "Save as a password" | All | O* | A-U5 | `passwords-view.tsx:273-282,347` |
| PW-29 | Website field suggests the name and detects category from the domain until the user picks one; hint "Saved as {normalized}"; validated on blur | Credential | Add/edit form | All | O* | Detection only for `CATEGORY_HINTS` domains | `c/passwords/credential-form.tsx:101-113`; `lib/credentials.ts:55-73` |
| PW-30 | Name (required) with live monogram preview | Credential | Form | All | O* | — | `credential-form.tsx:173-434` |
| PW-31 | Username field: book-icon dropdown of saved emails and mobiles; "Use {fact}" personal-detail chips when empty; hint "Linked to your {label} email"; `contactId` set automatically on save | Credential, Contact | Form | All | O* | — | `c/passwords/username-field.tsx`; `credential-form.tsx:85-86,157` |
| PW-32 | Password input: masked, eye, mono, `new-password`; **Paste** (clipboard read; toasts "Your clipboard is empty" / "Couldn't read the clipboard… long-press to paste"); **Generate** toggles inline generator ("Use this password"); live strength meter + feedback | Credential | Form | All | O* | R-PRIV §3.7 (edit field reveal rules) | `credential-form.tsx:119-131` **(verified toasts)** |
| PW-33 | Reuse warning "Same password as X, Y and N more" | Credential | Form | All | O* | No duplicate-login (same site+user) warning (A-T3) | `credential-form.tsx:300-311` |
| PW-34 | "More details" accordion (auto-opens on hidden error): Category select · Recovery email or number (disabled with hint if no contacts; suggestions) · "Pin to top" · Notes ("Security questions, PIN hints…") · Custom fields | Credential | Form | All | O* | — | `credential-form.tsx` |
| PW-35 | Validation order url → name → username → password → notes → custom fields; name/username/password also on blur; first invalid focused | Credential | Form | All | S | — | `credential-form.tsx:133-148`; `lib/credentials.ts:129-158` |
| PW-36 | Save: haptic, toast "{name} added/saved"; `passwordChangedAt` only when password changed; edit opened from detail returns to detail; new item selected but detail not opened | Credential | Form submit | All | O* | A-U14 | `passwords-view.tsx:146-157,177-183`; `credential-form.tsx:168` |
| PW-37 | Password generator dialog/drawer: colourised output, regenerate, copy, strength; length 8–64 (−/+ and slider, default 20); Uppercase/Lowercase/Numbers/Symbols (last one can't be turned off); "Avoid look-alikes"; options persisted in `localStorage` `vault:password-generator` | Generator | Header "Generate"; empty-state "Generator"; inline inside form | All | O* | A-U26 | `c/passwords/generator-dialog.tsx`; `password-generator.tsx:34-55` |
| PW-38 | Generator "Save as a password" closes generator, waits 200ms, opens add form with password prefilled (counts as unsaved) | Generator | Generator primary button | All | O* | — | `passwords-view.tsx:159-165`; `credential-form.tsx:83` |
| PW-39 | Password health engine: strength 0–4, weak ≤1, reused = identical password, old > 365 days; drives counts, chips, row health, detail warnings, security score | Credential | Automatic | All | S | — | `lib/password-health.ts:5,68-156` |

Related items in password detail: REL-01.

## CT — Emails & mobile numbers (13)

| ID | Function | Object | Entry point(s) | Platforms | Tier | Defect / R note | Source |
|---|---|---|---|---|---|---|---|
| CT-01 | List header "{n} emails · {m} mobile numbers"; groups "Emails" / "Mobile numbers", primary first then label | Contact | `/emails-mobile` (nav sheet, sidebar, search) | All | F (J3 personal info) | A-U13 not a phone tab | `c/contacts/contacts-view.tsx:231-323`; `contact-kinds.ts:59-61` |
| CT-02 | Search by address, number or label (and note); phone matches by digits from 3 digits; aria-live result count; no `/` shortcut | Contact | List | All | F | A-U17 | `contacts-view.tsx:91-96,293-297` |
| CT-03 | Segmented filter All / Email / Mobile with counts | Contact | List | All | F | — | `contacts-view.tsx:271-281`; `segmented-control.tsx` |
| CT-04 | Row: kind chip, value (mono, **unmasked**), "Primary" badge, label, usage "Used in N items" / "Not used yet" (usage = relation edges + profile) | Contact | List | All | F | G1-4 / R-PRIV P-2 (not masked) | `c/contacts/contact-row.tsx`; `contacts-view.tsx:80-83` |
| CT-05 | **DUP** Copy email or mobile number (1 tap) | Contact | Row copy button; detail value field; password detail Recovery (PW-24) | All | F | — | `contact-row.tsx:46-47` **(verified)** |
| CT-06 | Contact detail: value, status "Primary/Secondary {kind}", "Shown on your profile" link → `/settings/profile`, "Used in" related section, "More details" (note, added on) | Contact | Tap row; `?id=`; search | All | F | No call/SMS/mail actions (A-U13) | `c/contacts/contact-detail.tsx:54-77` |
| CT-07 | Make primary (disabled "Already primary"); clears other primaries and updates profile email/phone (swaps alt phone); toast "X is now your primary email" | Contact, Profile | Detail "More" (opens upward) | All | O* | **B8** (profile can disagree) | `contacts-view.tsx:125-148` |
| CT-08 | Edit contact (primary/filled footer button); type locked when editing | Contact | Detail footer | All | O* | A-U16 footer styles differ | `contact-detail.tsx:50`; `contact-form.tsx:104-111` |
| CT-09 | **DUP** Add email or mobile (defaults to Email unless Mobile filter active; no URL param for kind) | Contact | Header Add (md+); FAB `?new=1`; Quick add "Email or mobile number"; search Add; empty state "Add email" / "Add mobile number"; per-kind empty state | All | O* | A-U5 | `contacts-view.tsx:117,209-229,241,305-317`; `lib/nav.ts:81` |
| CT-10 | Contact form: Type segmented; value (normalized/formatted on blur); soft duplicate warning "Already saved as “X”…"; label (required, ≤40, "like Personal, Work or Jio"); "Primary {kind}" switch (on for first of kind, hint on what it replaces); "More details" note (≤500); errors only after first submit; haptic + toast on save | Contact | Form | All | O* | — | `c/contacts/contact-form.tsx:44-165`; `contacts-view.tsx:145` |
| CT-11 | Delete contact: dialog lists what uses it, items that will be unlinked, loss-of-primary warning; **disabled while on the profile** ("Change your profile email first"); store strips references; Undo restores changed items | Contact | Detail "More" | All | O* | R-DEST T1 (cascade named in toast) | `contacts-view.tsx:150-176,198-205`; `contact-detail.tsx:54-77`; `lib/vault-store-core.ts:219-230,716-717` |
| CT-12 | Empty states: none yet; per-kind empty; search "No results for “q”" + "Clear search" | Contact | List | All | S | — | `contacts-view.tsx:209-229,285-317` |
| CT-13 | Deep links `?id=` (held 2s, then toast "That email or mobile number isn't in your vault anymore") and `?new=1`; URL replaced after use | Contact | Password Recovery link, Settings › Profile, search | All | S | — | `contacts-view.tsx:28,49-78` |

## PR — Profile and personal details (9)

| ID | Function | Object | Entry point(s) | Platforms | Tier | Defect / R note | Source |
|---|---|---|---|---|---|---|---|
| PR-01 | Profile overview: initials avatar, name or "Add your name", subtitle email or "Personal vault"; "Member since", "Account ID" (`VLT-XXXX-XXXX`) with skeleton | Profile | Settings › Profile (default at lg) | All | O | — | `c/settings/profile-details.tsx:22-90`; `c/account/use-account.ts:26-29` |
| PR-02 | Edit full name inline (pencil → field → Cancel / "Save changes"; Escape cancels; focus returns to pencil) | Profile | Settings › Profile | All | O | — | `c/settings/profile-field-row.tsx:100-119` |
| PR-03 | Edit date of birth inline (DatePicker; not future; within max age) | Profile | Settings › Profile | All | O | R-PRIV S4 | `profile-field-row.tsx` |
| PR-04 | Choose profile Email (required, no "None"), Mobile, Alternate phone (excludes Mobile) from saved contacts; "No emails saved in your vault yet."; "Manage in Emails & Mobile" link | Profile, Contact | Settings › Profile › Contact | All | O | **B8**; A-U21 no "None" | `profile-details.tsx:120-159` |
| PR-05 | Edit City and Country | Profile | Settings › Profile › Address | All | O | A-U20 address/gender/blood group not editable | `profile-details.tsx` |
| PR-06 | Profile save toast "Profile saved · Encrypted and synced to your devices." (no undo) | Profile | Each profile save | All | O | A-U21 | `profile-details.tsx:65-68` |
| PR-07 | Personal-detail suggestion chips "Use {label} {preview} · {source}" while a field is empty; identity numbers and phones previewed as `•••• 1234` | Personal details | Credential username/recovery, custom fields (by label alias), document, bank (holder), credit card (cardholder), vehicle forms | All | O | — | `c/personal/personal-suggestions.tsx`; `lib/personal/details.ts:172-180,319-324` |
| PR-08 | Personal facts derived from profile + contacts + documents whose holder matches the owner (confirmed / unconfirmed / expired labels): name, DOB, gender, blood group, father's name, nationality, birthplace, email, phones, address, city, country, Aadhaar, PAN, passport (+dates/place), DL (+expiry), voter ID | Personal details | Automatic | All | S | — | `lib/personal/details.ts:16-38,211-288`; `lib/vault-store.tsx:297-298` |
| PR-09 | Owner-name fallback: a hard-coded constant used when the profile name is empty (e.g. sample data) | Personal details | Automatic | All | S | Hidden behaviour | `lib/personal/owner.ts`; `c/settings/sample-data-button.tsx:20` |

"Suggested from your documents" in Related items is REL-04.

## SH — Shared links: owner list, creation and public viewer (24)

| ID | Function | Object | Entry point(s) | Platforms | Tier | Defect / R note | Source |
|---|---|---|---|---|---|---|---|
| SH-01 | Shared page header stats "{n} active links · {u} ending soon · {v} views"; nav label "Shared Documents"; sidebar badge = live shares | Share | `/shared` (nav sheet, sidebar, search) | All | O* (J9) | — | `c/shared/share-stats.tsx`; `lib/selectors.ts:69` |
| SH-02 | "Choose documents" → `/documents` (shares can't be created on this page) | Share | Shared header primary button | All | O* | A-U12 | `c/shared/shared-view.tsx:119-124` |
| SH-03 | Tabs Active / History with counts; arrow/Home/End keyboard support; not in URL | Share | Shared page | All | O* | A-U6 | `shared-view.tsx:104-170` **(verified keys)** |
| SH-04 | Search links (recipient, URL, document titles) | Share | Shared page | All | O* | — | `shared-view.tsx:67-77` |
| SH-05 | Share row: document-type icon, title or "N documents", recipient, status badge; tap opens detail | Share | Shared list | All | O* | — | `c/shared/share-row.tsx:26-27` |
| SH-06 | **DUP** Copy share link (clipboard clear applies) | Share | Shared row (active only); share detail link panel; document share sheet result; document share sheet "Active links" | All | O* | SHELL-25 (pasting later may fail, A-T7) | `c/shared/copy-link-button.tsx`; `share-detail-sheet.tsx`; `c/documents/share-document-sheet.tsx` |
| SH-07 | Status badges: "Expires in X" (warning when urgent), "Revoking…", "Revoked/Expired/View limit reached {date}" | Share | Rows, detail | All | O* | — | `c/shared/share-status-badge.tsx`; `share-sync.ts:189-193` |
| SH-08 | Server-check banner "Couldn't check link status. Showing what's saved in your vault." + Retry | Share | Shared page | All | S | — | `shared-view.tsx:127-138` |
| SH-09 | Empty states: Active "Nothing shared right now" + "Go to documents"; History "No past links"; search "No links match “q”" + Clear | Share | Shared page | All | S | A-U17 | `c/shared/shared-empty-state.tsx` |
| SH-10 | Background: server list polling, 30s clock tick, locally revoked links retried every 60s with one-time toast "A revoked link is still active", terminal states written back to the vault | Share | Automatic | All | S | — | `c/shared/use-share-server.ts:11-95` |
| SH-11 | Share detail link panel: display URL (struck through when inactive) + copy, revoke-pending warning, expiry meter (Created / Ends), "This link no longer opens for anyone" | Share | Share detail | All | O* | — | `c/shared/share-detail-sheet.tsx`; `expiry-meter.tsx` |
| SH-12 | Share detail documents list: each links to its document; "Edited after sharing · recipient sees the earlier version"; "N files shared / details only"; all-deleted note "Revoke the link to remove its copy." | Share, Document | Share detail | All | O* | — | `share-detail-sheet.tsx` |
| SH-13 | Share detail accordion: Access (view, download, password Required/Not set, views/max) and Activity timeline (created, viewed, downloaded, wrong password, blocked after end/revoke, revoked, device); footer "Recipients only see a copy…" | Share | Share detail | All | O* | No extend/edit/re-share/delete history (A-§6.2) | `share-detail-sheet.tsx:103-110` |
| SH-14 | **DUP** Revoke share link: "Revoke link for {title}? {recipient} will lose access immediately. The link stays in History." Keep link / Revoke link; close blocked while pending; inline error → "Try again"; toast "Link revoked · moved to History", **no undo** | Share | Share detail footer "Revoke access" / "Try revoking again"; document share sheet "Active links"; document detail Sharing → "Manage links" | All | O* | R-DEST T2 (irreversible, server-side) | `c/shared/revoke-share-dialog.tsx`; `c/documents/documents-view.tsx:311-317` **(verified)** |
| SH-15 | Deep link `/shared?id=` opens that share's detail and selects its tab; URL not cleared; no missing-item handling; nothing in the app links to it | Share | URL only | All | S | A-U25 | `shared-view.tsx:39-59` |
| SH-16 | **DUP** Create share link: included files (checkboxes; not-yet-uploaded disabled), snapshot warning, expiry presets 1h / 24h / 7d / 30d / custom (1h–90d), recipient label (≤80), "Allow download", extra protection password (≥8, strength) and view limit (1–1000); progress encrypting → uploading (close blocked); limits 20 documents / 50 files; needs session and connection; error toast "Couldn't create link" | Share | Document detail footer "Share"; document detail Sharing accordion "Create share link"; Documents selection bar "Share" (bulk) | All | O* (J9) | Offline behaviour unverified | `c/documents/share-document-sheet.tsx`; `c/shared/share-form.ts`; `lib/sharing/constants.ts` |
| SH-17 | Share result: Copy link, native share sheet (toast "Couldn't open the share menu"), warning that the key is in the link, summary, "Create another link"; haptic | Share | After creating | All | O* | — | `share-document-sheet.tsx:109,159-202,380` |
| SH-18 | Public viewer: key read from URL fragment → access request → decrypt bundle → files loaded 3 at a time; skeleton while loading; layout brand + "Encrypted link" chip + in-browser decryption footer; `noindex`, `no-referrer` | Share | `/s/[token]` | Rcp | n/a | Branding "Vault" | `app/s/[token]/_components/share-viewer.tsx:125-177`; `app/s/layout.tsx` |
| SH-19 | Viewer password form "Enter the password" → "Open documents" / "Checking…"; wrong-password and rate-limit errors | Share | Viewer | Rcp | n/a | — | `app/s/[token]/_components/share-password-form.tsx` |
| SH-20 | Viewer problem panels: incomplete link, not found, expired, revoked, view limit reached, too many attempts (retry), can't be unlocked, something went wrong (retry), couldn't connect (retry) | Share | Viewer | Rcp | n/a | — | `app/s/[token]/_components/share-status-panel.tsx` |
| SH-21 | Viewer ready header: title, shared and expiry times, "Download button on/off" badge, snapshot note | Share | Viewer | Rcp | n/a | — | `share-viewer.tsx` |
| SH-22 | Viewer document card: number **masked by default** with reveal + copy; Details, "Issue and validity", "Additional details" | Share, Document | Viewer | Rcp | n/a | R-PRIV S2 | `app/s/[token]/_components/shared-document-card.tsx`; `shared-value.tsx` |
| SH-23 | Viewer files: preview (PDF/image), full screen, thumbnail strip, Download if allowed (re-checks access each time; toasts per denial reason; "Downloading X") | Share, File | Viewer | Rcp | n/a | — | `share-viewer.tsx:69-77,192-216`; `shared-files.tsx` |
| SH-24 | Document detail Sharing accordion shows live link count with "Manage links" / "Create share link" | Share, Document | Document detail | All | O* | — | `c/documents/document-detail-sheet.tsx`; `documents-view.tsx:322` |

## DOC — Documents (37)

| ID | Function | Object | Entry point(s) | Platforms | Tier | Defect / R note | Source |
|---|---|---|---|---|---|---|---|
| DOC-01 | Search documents (title, holder, issuer, type labels, set, tags, values, custom fields; number in compact form; leading `#` = tags only) with clear; **file names not matched** | Document | Documents toolbar | All | F | B-P14 | `c/documents/document-toolbar.tsx:71-82`; `lib/document-types.ts:438-453` |
| DOC-02 | Filter chips All / Favorites / Expired / Due soon / Missing info / one per type, each with count, shown only when count > 0 | Document | Toolbar | All | F | — | `document-toolbar.tsx:32-56` **(verified)** |
| DOC-03 | Sort select (Most urgent [default] / Recently updated / Name / Expiry date) and tag filter select (All tags / tag); only when >1 document | Document | Toolbar | All | F | — | `document-toolbar.tsx:139-159`; `lib/document-types.ts:385` **(verified)** |
| DOC-04 | Groups: "Needs attention" first, then Identity / Education / Health and insurance / Other; only the first expanded by default unless a filter is active | Document | List | All | F | B-P13 | `c/documents/document-groups.tsx`; `documents-view.tsx:133` |
| DOC-05 | Sets shown as a stack; tap expands in place; "Add to set" (new document seeded from the set's last document) and close | Document | List | All | O | — | `c/documents/document-list.tsx`; `document-form.tsx` |
| DOC-06 | Document item: phone thumbnail row with number `•••• last4` when privacy on; md+ ID-card-style face; status precedence expiry badge → "Missing …" → file count; star for favourites | Document | List | All | F | — | `c/documents/document-card.tsx:28-94`; `document-face.tsx`; `document-thumb.tsx` |
| DOC-07 | Per-item eye toggle (44px) "Show/Hide {number label} of {title}" | Document | List item | All | F | R-PRIV §3.4 | `document-card.tsx:76` **(verified)** |
| DOC-08 | Results bar when filtered: count + "Clear"; empty "No documents yet"; no-results with clear | Document | List | All | S | — | `documents-view.tsx` |
| DOC-09 | Selection mode: toolbar Select/Done; floating bar with "N selected" (live), All / Clear, exit; Android back exits selection; no long-press entry | Document | Toolbar "Select documents" | All | O | B-P17 only in Documents | `c/documents/selection-bar.tsx:16-48` **(verified)**; `documents-view.tsx:189` |
| DOC-10 | Bulk delete selected documents → toast "N documents deleted" + Undo; warning toast if some files couldn't be deleted | Document | Selection bar trash | All | O | R-DEST T1/T2 (bulk above threshold) | `documents-view.tsx:298-306` |
| DOC-11 | Deep links `?id=` (unknown → toast "Document not found", URL replaced) and `?new=1` | Document | Search, related items, share detail | All | S | — | `documents-view.tsx` |
| DOC-12 | Favourite / unfavourite document (toast "X added to / removed from favorites", no undo); favourites feed the list star and the Favorites chip | Document | Detail header star (only entry point) | All | O* | B-P18 | `c/documents/document-detail-sheet.tsx:137`; `documents-view.tsx:286-288` **(verified)** |
| DOC-13 | Expiry banner "Renewed it already? Update the new expiry date." + **Update** (opens the full edit form) | Document | Detail | All | O | B-P8 | `document-detail-sheet.tsx:196-200` |
| DOC-14 | Missing-info banner "Add X" (opens edit) | Document | Detail | All | O | — | `document-detail-sheet.tsx` |
| DOC-15 | Document face in detail (always masked, `revealed={false}`) | Document | Detail | All | F | B-P20 number shown twice; R-PRIV §3.4 | `document-detail-sheet.tsx:221` |
| DOC-16 | Document number in large `MaskedValue`: follows privacy; eye reveal + copy | Document | Detail | All | F | R-PRIV S2 | `document-detail-sheet.tsx:226`; `c/common/masked-value.tsx` |
| DOC-17 | Tags shown in detail | Document | Detail | All | F | — | `document-detail-sheet.tsx:231` |
| DOC-18 | Detail accordion: Details (set, name on document, type-specific values such as DOB/address — **unmasked**), Dates and issuer (issued on, expires on, reminder), Additional details (custom fields); "Last updated" | Document | Detail | All | F (J3) | R-PRIV S4 | `document-detail-sheet.tsx:100-113` **(verified)** |
| DOC-19 | Detail footer: Edit · Share (SH-16) · ⋯ (Download files [FILE-12], Delete document) | Document | Detail | All | F | — | `document-detail-sheet.tsx:165` |
| DOC-20 | Delete document: confirm says active share links are revoked → toast with Undo | Document | Detail ⋯ | All | O | R-DEST T1 (store undo 10s because of files/shares) | `documents-view.tsx:298` |
| DOC-21 | **DUP** Add document | Document | Toolbar "Add document" (md+); FAB `?new=1`; Quick add; search Add; empty state; set "Add to set" | All | O (J8) | B-P10 | `document-toolbar.tsx:101` |
| DOC-22 | Form: file dropzone first (FILE-01…04), then Type (required select; drives fields), "Kind of document" for custom type | Document | Add/edit form | All | O | Type after photo (B-T2) | `c/documents/document-form.tsx` |
| DOC-23 | Document name auto-filled from the type or the first file name (`titleFromFileName`) | Document | Form | All | O | — | `document-form.tsx` |
| DOC-24 | Number (required for Aadhaar, PAN, passport, DL, voter ID; formatted and validated) + personal suggestions (PR-07) | Document | Form | All | O | — | `document-form.tsx`; `lib/document-types.ts` |
| DOC-25 | Expires on (types that expire) + live expiry status preview | Document | Form | All | O | — | `document-form.tsx` |
| DOC-26 | "Remind me" before expiry (7/15/30/60/90/180 days, default 60); shown as "Reminder" in detail | Document | Form; detail | All | O | **B2** never notifies; G1-8 UI must not promise | `lib/document-types.ts` `REMINDER_OPTIONS`; `document-detail-sheet.tsx:113` |
| DOC-27 | Set field (datalist of existing sets) | Document | Form | All | O | — | `document-form.tsx` |
| DOC-28 | Linked documents field (documents only; kept in sync both ways) | Document | Form | All | O | Separate from generic picker (REL-02) | `c/documents/document-links-field.tsx` |
| DOC-29 | More details: name on document, type-specific fields (DOB max today, year), issuer, issued on, tags input (Enter/comma adds; "Used before" suggestions), custom fields | Document | Form | All | O | — | `document-form.tsx:314`; `document-tags-input.tsx:73` |
| DOC-30 | Validation focuses first invalid field and auto-opens More details | Document | Form | All | S | — | `document-form.tsx` |
| DOC-31 | Save: haptic; edit → toast "X saved" and back to detail; add → "X added · N files attached" | Document | Form submit | All | O | — | `documents-view.tsx:272` |
| DOC-32 | "Save and add another" (add mode): carries the template forward and increments the trailing number in the title | Document | Form | All | O | Easy to miss | `document-form.tsx` (`nextTitle`) |
| DOC-33 | Closing the form deletes files uploaded but not saved (toast "Discarded N unsaved file"; failure "Couldn't delete N removed file yet") | Document, File | Form close | All | S | — | `document-form.tsx` **(verified toast)** |
| DOC-34 | Driving licence shown read-only from Vehicles (VEH-02) | Document | Vehicles header | All | O | — | `c/vehicles/licence-sheet.tsx` |
| DOC-35 | Document expiry status, missing parts (number/expiry/file) and urgency computed per document (`reminderDays` window) | Document | Automatic | All | S | B4 `getExpiringItems` unused | `lib/document-types.ts`; `lib/selectors.ts:102` |
| DOC-36 | Owner-matched identity documents feed personal details (PR-08) | Document | Automatic | All | S | — | `lib/personal/details.ts` |
| DOC-37 | Loading skeleton of toolbar, chips and groups | Document | `/documents` loading | All | S | — | `app/(app)/documents/loading.tsx` |

Related items in document detail: REL-01. Document file preview/replace/delete: FILE-07…FILE-14.

## FILE — Files: upload, preview, download (17)

| ID | Function | Object | Entry point(s) | Platforms | Tier | Defect / R note | Source |
|---|---|---|---|---|---|---|---|
| FILE-01 | **DUP** Take photo (rear camera, one file per launch) | File | Document form dropzone; vehicle paper slot camera button | Ph | O | One shot per launch (B-T2) | `c/documents/file-dropzone.tsx`; `c/vehicles/vehicle-documents.tsx:200` |
| FILE-02 | Choose from gallery (multiple files) | File | Document form dropzone | Ph | O | — | `file-dropzone.tsx` |
| FILE-03 | **DUP** Drag and drop files | File | Document form dropzone; vehicle "Attach another document" | md+ | O | — | `file-dropzone.tsx`; `vehicle-documents.tsx:288` |
| FILE-04 | Before save: move file earlier, remove, preview; help text "PDF or image · encrypted · up to 25 MB each" / "Add the front and back. The first file shows first." | File | Document form | All | O | — | `file-dropzone.tsx` |
| FILE-05 | Upload queue rows with progress, retry, dismiss; concurrency 2; fails with message when vault locked; joins sync queue (offline uploads deferred, inferred) | File | Document, reminder, vehicle forms | All | S | — | `c/files/use-upload-queue.ts`; `c/files/upload-row.tsx`; `lib/files/attachments.ts` |
| FILE-06 | Accepted types pdf/png/jpeg/webp/gif/heic/heif, 25 MB limit; error copy: size, unsupported, type mismatch, storage full, network, offline-unavailable, integrity, delete failure | File | All uploads | All | S | — | `lib/files/errors.ts`; `c/files/file-errors.ts` |
| FILE-07 | Inline preview frame states: unavailable (not stored), vault locked, error + retry, loading with progress, "Preview failed", "No preview for this format" | File | Document preview, vehicle paper preview, reminder attachment, share viewer | All | F* | — | `c/files/file-preview-frame.tsx` |
| FILE-08 | Thumbnail strip to switch the active file | File | Document preview; share viewer | All | F* | — | `c/documents/document-preview.tsx:188-195` |
| FILE-09 | PDF: password prompt for protected PDFs; pages render lazily | File | Any PDF preview | All | O | — | `c/files/pdf-pages.tsx` |
| FILE-10 | Fullscreen viewer: zoom levels 0–3, pinch, double-tap zoom, swipe between files, previous/next buttons, ←/→ and +/− keys; Android back exits fullscreen first | File | "Open full screen" on document preview, vehicle paper preview, reminder attachment, share viewer | All | F* | — | `c/files/file-viewer-dialog.tsx:90-93` **(verified)** |
| FILE-11 | Download one file ("Saved X"); disabled when locked/unavailable; uncached offline → "This file isn't available offline" | File | Document preview download; reminder attachment download | All | O | — | `c/files/download-action.ts`; `c/important-dates/reminder-file.tsx:65` |
| FILE-12 | **DUP** Download all files of an item: loading toast "Downloading N files", partial failures reported, "Unlock your vault to download", "No files to download" | File | Document detail ⋯ "Download files"; vehicle ⋯ "Download all"; licence sheet Download | All | O | — | `c/files/use-download-files.ts` **(verified toasts)**; `c/vehicles/vehicle-actions.tsx:42` |
| FILE-13 | **DUP** Replace file (cancellable until the saving phase; "Replace cancelled"; "X replaced") | File | Document preview; vehicle paper preview sheet | All | O | — | `c/files/use-replace-file.ts`; `document-preview.tsx:160`; `c/vehicles/document-preview-sheet.tsx:108` |
| FILE-14 | Delete one file from a document: "This file will be removed from X. You can't undo this." → toast "X deleted" | File | Document preview delete | All | O | B-P7; R-DEST T2 | `document-preview.tsx:171,214` |
| FILE-15 | HEIC/HEIF accepted but not previewable ("No preview for this format") | File | Any preview | All | S | **B15**; G1-8 conversion deferred | `lib/files/sniff.ts:130` |
| FILE-16 | Transfer progress bar (determinate while uploading/downloading) | File | Upload rows, replace, downloads | All | S | — | `c/files/transfer-bar.tsx` **(verified)** |
| FILE-17 | Files opened are cached for offline use automatically (per Settings copy "Files you open are saved automatically") | File | Automatic | Web/AN | S | Inferred from UI copy; not traced in engine | `c/offline/offline-files-row.tsx:160` **(verified copy only)** |

## NOTE — Notes and links (25)

| ID | Function | Object | Entry point(s) | Platforms | Tier | Defect / R note | Source |
|---|---|---|---|---|---|---|---|
| NOTE-01 | **DUP** Notes \| Bills & dates tabs, dates tab with due-count badge | Navigation | Top of `/notes` and `/notes/dates` | All | F | B-P11 split identity | `c/notes/notes-tabs.tsx` |
| NOTE-02 | Heading "Notes & links" with summary; "New note" button md+ only | Note | `/notes` | All | F | B-P10 | `c/notes/notes-view.tsx:220-222` |
| NOTE-03 | Quick capture: Enter saves, Shift+Enter newline; hint "Saves as link" / "Saves as note"; URL text becomes a link note; inherits active tag, category, pinned or favourites view; toast "Note added" with **Edit** | Note | Top of Notes list | All | F (J14) | B-P16 cannot make a checklist | `c/notes/quick-capture.tsx`; `notes-view.tsx:167` **(verified)** |
| NOTE-04 | Search notes + `/` shortcut (kbd hint at lg) + clear | Note | Notes toolbar | All | F | — | `c/notes/notes-toolbar.tsx:66-96` **(verified)** |
| NOTE-05 | View radios All / Pinned / Favorites | Note | Toolbar | All | F | — | `notes-toolbar.tsx:109-118` |
| NOTE-06 | Filter panel: type (All types / Note / Link), sort (Last updated / Created / Title), Archived toggle, categories, tags; active-filter count; removable chips for category, tag, archived | Note | Toolbar "Filter" | All | F | — | `notes-toolbar.tsx:137-229`; `lib/notes.ts:17,28` **(verified)** |
| NOTE-07 | List sections Pinned / Other | Note | List | All | F | — | `c/notes/notes-list.tsx` |
| NOTE-08 | Note card: title, preview, checklist preview (2 items), up to 2 tags (tap filters), relative time | Note | List | All | F | R-PRIV G1-5 (previews hidden when privacy on) | `c/notes/note-card.tsx:84-111` |
| NOTE-09 | **DUP** Pin / unpin note; toast "Pinned to top" / "Unpinned" (no undo) | Note | Card button (hover md+, always on phone); detail footer; editor "Pin" switch | All | F* | B-P18 | `note-card.tsx:70-71`; `notes-view.tsx:108` **(verified)** |
| NOTE-10 | **DUP** Favourite / unfavourite note; toast "Added to / Removed from favorites" | Note | Card star; detail star; editor "Favourite" switch | All | F* | B-P18 | `note-card.tsx:60-61`; `notes-view.tsx:115` |
| NOTE-11 | **DUP** Toggle checklist item | Note | Card checklist preview; detail checklist | All | F | — | `c/notes/checklist-view.tsx:26` |
| NOTE-12 | **DUP** Restore archived note; toast "“X” restored" + Undo | Note | Card "Restore"; detail footer Restore | All | O* | — | `note-card.tsx:48-49`; `notes-view.tsx:124-127` |
| NOTE-13 | Empty states: none yet, pinned-empty, favourites-empty, archived-empty, everything archived; no-results with "reset filters" / "Show all" | Note | List | All | S | — | `c/notes/notes-view-empty.tsx`; `notes-view.tsx:256-285` |
| NOTE-14 | Deep links `?id=` (unknown → toast "That note isn't in your vault anymore"; URL replaced), `?new=1`, `#share&…` landing | Note | Search, related, quick add, share target | All | S | — | `notes-view.tsx:67` |
| NOTE-15 | Link note: link preview, **Open link**, **Copy link** | Note | Detail | All | F | — | `c/notes/note-detail.tsx:140-149`; `link-preview.tsx` |
| NOTE-16 | **Copy text** of a note; body text linkified; content **never masked** | Note | Detail | All | F | R-PRIV G1-5 (contents hidden until revealed when privacy on) | `note-detail.tsx:164`; `c/notes/linked-text.tsx` |
| NOTE-17 | Category and tag chips in detail filter the list ("Show everything in X / tagged X") | Note | Detail | All | F | — | `note-detail.tsx:199-212` **(verified)** |
| NOTE-18 | Detail extras: Related items (REL-01), Dates (Last edited, Created), "Encrypted" footnote; footer Edit · Pin/Restore · Star · ⋯ (Archive, Delete) | Note | Detail | All | F | — | `note-detail.tsx:85-229` |
| NOTE-19 | Archive note → toast with Undo | Note | Detail ⋯ | All | O* | R-DEST T1 | `notes-view.tsx:124-127` |
| NOTE-20 | Delete note → confirm → toast with Undo | Note | Detail ⋯ | All | O* | R-DEST T1 (no confirm) | `notes-view.tsx:191` |
| NOTE-21 | **DUP** New note / edit note editor: Note/Link radio, URL with preview, title (falls back to first line or site name), content, checklist (Enter adds, Backspace on empty deletes, max 100), More details: category (suggestions), tags (Enter, comma, Backspace), site name, Pin, Favourite. New note saves with "Add note" → toast "Note added" with **Open** | Note | "New note" (md+); FAB `?new=1`; Quick add; search Add; empty state; detail Edit; quick-capture toast Edit | All | F | — | `c/notes/note-editor.tsx`; `note-form.tsx:244-247`; `checklist-editor.tsx:93-96`; `notes-view.tsx:174` **(verified)** |
| NOTE-22 | Autosave while editing an existing note (800ms) with status "Changes save automatically" / "Saving…" / "Saved" / "Not saved — fix the highlighted field" | Note | Editor | All | F | — | `note-editor.tsx:110`; `c/notes/note-save-status.tsx` **(verified)** |
| NOTE-23 | Edit conflict banner: Keep mine / Use theirs / Save as new (toast "Saved as a new note") | Note | Editor when edited elsewhere | All | S | — | `c/notes/note-conflict-banner.tsx:29-37`; `note-editor.tsx:191` |
| NOTE-24 | Editor discard guards for new, invalid, conflict and deleted states + `beforeunload` | Note | Editor close | All | S | — | `note-editor.tsx:210-239` |
| NOTE-25 | Share-in creates notes: from the Android share sheet (`text/plain` SEND intent) or the PWA share target; imported when the vault is ready and whenever the app becomes visible; a URL becomes a link note, otherwise a text note; dedupes links ("That link is already in your vault"); toast "“X” saved" / "N shared links saved" with **Undo** | Note | OS share sheet → RomOS | AN, PWA | F* | Locked-vault wait inferred | `c/notes/share-inbox-sync.tsx:83-87`; `lib/share-inbox/import.ts:13-47`; `android/app/src/main/AndroidManifest.xml:38-42` **(verified)** |

## REM — Bills & Dates (reminders) (21)

| ID | Function | Object | Entry point(s) | Platforms | Tier | Defect / R note | Source |
|---|---|---|---|---|---|---|---|
| REM-01 | Summary "N overdue · N today · N upcoming" | Reminder | `/notes/dates` (nav, Notes tab, Home "Show all") | All | W | — | `c/important-dates/important-dates-view.tsx` |
| REM-02 | **DUP** Add bill or date | Reminder | Header "Add bill or date" (md+); FAB; Quick add "Bill" (`?new=bill`) and "Date" (`?new=1`); search Add; empty state | All | W | B-P10; C-U6 | `important-dates-view.tsx:161`; `lib/nav.ts:69` |
| REM-03 | Notification notice (only when the platform supports reminders and permission isn't granted) with open-settings action (toast on failure) — **never shown on web/PWA** | Reminder | Bills & Dates header | AN | W | **B3** | `c/important-dates/notification-notice.tsx:11-16` |
| REM-04 | Search bills and dates + clear (only here; not in global search) | Reminder | Bills & Dates | All | W | B-P9 | `important-dates-view.tsx:176-186` |
| REM-05 | Filter chips All · Due soon (14 days) · Overdue · Bills · Birthdays | Reminder | Bills & Dates | All | W | — | `important-dates-view.tsx:195` |
| REM-06 | Sections Overdue / Today / Upcoming / Completed (collapsible); "All caught up"; empty and no-results states | Reminder | Bills & Dates | All | W | — | `c/important-dates/reminder-section.tsx` |
| REM-07 | Row: circular checkbox (cake for birthdays unless today), title, when, amount (masked by page amount state), Monthly/Yearly, "Turns N", attachment count, bell-off icon, relative distance | Reminder | List | All | W | R-PRIV S3 | `c/important-dates/reminder-row.tsx:39-101` |
| REM-08 | **DUP** Mark paid / done: haptic; recurring item advances with toast like "Next one is due …"; Undo | Reminder | Row checkbox; detail primary button | All | W | — | `important-dates-view.tsx:124-129` **(verified)** |
| REM-09 | Mark not done ("“X” is active again") with Undo | Reminder | Detail primary button on completed; row checkbox | All | W | — | `important-dates-view.tsx:127` |
| REM-10 | **DUP** Edit reminder | Reminder | Row ⋯ "Edit"; detail Edit | All | W | — | `reminder-row.tsx:101`; `c/important-dates/reminder-detail.tsx:53-63` |
| REM-11 | **DUP** Delete reminder → confirm → toast with Undo (warning toast if attachment files couldn't be deleted yet) | Reminder | Row ⋯ "Delete"; detail Delete | All | W | R-DEST T1 | `important-dates-view.tsx:109,148`; `reminder-detail.tsx:72` |
| REM-12 | Reminder detail: status, amount, repeats, note (linkified), attachments (inline preview, full screen, download), links | Reminder | Tap row; `?id=`; Home card row | All | W | — | `reminder-detail.tsx:104-123`; `c/important-dates/reminder-file.tsx:56-65` |
| REM-13 | "Notify me" switch in detail | Reminder | Detail | All (works AN only) | W | **B3** silent no-op on web | `reminder-detail.tsx` |
| REM-14 | Form: type Date / Bill / Birthday; Name (autofocus); Amount (bills, optional); Date (year optional for birthdays) with quick dates Today / Tomorrow / Next week / End of month; Repeats Once / Monthly / Yearly | Reminder | Add/edit form | All | W | — | `c/important-dates/reminder-form.tsx` |
| REM-15 | Form Notify switch + alert chips 1 week / 3 days / 1 day / on the day; missed-time warning | Reminder | Form | All (works AN only) | W | **B3** | `reminder-form.tsx` |
| REM-16 | More details: time (default 9:00), note, attachments (files with preview/remove; up to 10 links with remove) | Reminder, File | Form | All | O | — | `c/important-dates/reminder-attachments-field.tsx:108-160` **(verified)** |
| REM-17 | Bill defaults (monthly, alerts 3/1/0) when started as Bill (`?new=bill`) | Reminder | Quick add "Bill" | All | W | — | `reminder-form.tsx` (`startAsBill`) |
| REM-18 | Save toast "Bill/Date added/saved" + haptic; asks for notification permission on native; orphaned uploads discarded on close ("Discarded N unsaved file") | Reminder | Form | All / AN | W | — | `important-dates-view.tsx:114-115`; `reminder-form.tsx` **(verified toast)** |
| REM-19 | Deep links `?id=` (unknown → toast "That reminder isn't in your vault anymore"), `?new=1`, `?new=bill` | Reminder | Home, notifications, quick add | All | S | — | `important-dates-view.tsx:64` |
| REM-20 | Important-date notifications scheduled (up to 200) on Android only; **tap opens `/notes/dates?id=`** | Reminder | Automatic; notification tap | AN | S | Tap routing **missed by inventories** | `c/important-dates/important-date-notifications.tsx:25`; `lib/important-dates.ts:9,215`; `c/reminders/reminder-sync.tsx:47`; `lib/reminders/native.ts:151-162` **(verified)** |
| REM-21 | Live clock: statuses (overdue/today/upcoming) refresh every 30s and on returning to the app | Reminder | Automatic | All | S | **Missed by inventories** | `c/important-dates/use-now.ts` **(verified)** |

## VEH — Vehicles (24)

| ID | Function | Object | Entry point(s) | Platforms | Tier | Defect / R note | Source |
|---|---|---|---|---|---|---|---|
| VEH-01 | Garage header "Your garage" + summary (renewals needing attention / dates not added / all papers in order) | Vehicle | `/vehicle` (nav, Home tile, search) | All | O (J15) | — | `c/vehicles/vehicle-garage.tsx:152` |
| VEH-02 | Driving licence button (only if a DL document exists) → read-only document detail sheet; Download only | Document | Garage header | All | O | — | `vehicle-garage.tsx:28,159`; `c/vehicles/licence-sheet.tsx` **(verified)** |
| VEH-03 | **DUP** Add vehicle | Vehicle | Header "Add vehicle" (md+); FAB `?new=1`; Quick add; search Add; carousel "Add another vehicle" tile ("Car, motorcycle or scooter"); empty state | All | O | B-P10 | `vehicle-garage.tsx:160`; `c/vehicles/vehicle-slider.tsx:119` |
| VEH-04 | Vehicle carousel: scroll-snap, dots ("n of N"), previous/next, ←/→ keys; card with tone header, illustration, number plate, most urgent renewal / "Some dates not added" / "Papers up to date" | Vehicle | Garage | All | O | — | `vehicle-slider.tsx:66-159` **(verified)**; `c/vehicles/vehicle-card.tsx` |
| VEH-05 | Active vehicle rendered inline (not an overlay): name, Edit, ⋯ (Download all [FILE-12], Delete vehicle) | Vehicle | Garage | All | O | B-P12 | `vehicle-garage.tsx:171`; `c/vehicles/vehicle-actions.tsx:31-47` |
| VEH-06 | Needs attention list; tapping a renewal ("Update {renewal}") opens the whole vehicle form | Vehicle | Vehicle overview | All | O | B-P8 | `c/vehicles/needs-attention.tsx:48` |
| VEH-07 | Registration section: registration number copy; chassis and engine masked (reveal + copy); licence-cover check | Vehicle | Overview accordion | All | O | R-PRIV S2 | `c/vehicles/vehicle-overview.tsx:54`; `detail-rows.tsx` |
| VEH-08 | Insurance section: policy number copy (**not masked**), provider/plan/IDV/premium/NCB/valid till | Vehicle | Overview accordion | All | O | R-PRIV S2 policy number | `vehicle-overview.tsx:85` |
| VEH-09 | PUC (hidden for EVs), Service, Specs, Custom fields sections with renewal meta; "Not added" for empty rows | Vehicle | Overview accordion | All | O | — | `vehicle-overview.tsx:101-136`; `detail-rows.tsx:22` |
| VEH-10 | Vehicle paper slots RC / Insurance / PUC (not EVs) / Invoice / Service, each with camera button (phone) and Attach | Vehicle document | Overview "Documents" | All | O | — | `c/vehicles/vehicle-documents.tsx:200-214` |
| VEH-11 | Paper kind guessed from file name; toast "X added" with "Edit details" | Vehicle document | After attach | All | O | — | `vehicle-documents.tsx:91` |
| VEH-12 | "Attach another document" (drag and drop / pick) | Vehicle document | Overview | All | O | — | `vehicle-documents.tsx:288` |
| VEH-13 | "Link from Documents" (link picker limited to documents) | Vehicle, Document | Overview | All | O | Vehicle papers are not Documents (B-P6) | `vehicle-documents.tsx:320` |
| VEH-14 | Paper preview sheet: metadata, full screen, Download, Replace (FILE-13), Edit details, Delete | Vehicle document | Tap a paper | All | O | — | `c/vehicles/document-preview-sheet.tsx:86-148` |
| VEH-15 | Paper details form: type, name, valid till; a later date syncs to the vehicle's renewal; hint "Shown as expiring 60 days before" | Vehicle document | Preview "Edit details"; toast "Edit details" | All | O | Fixed 60-day window | `c/vehicles/vehicle-document-form.tsx` |
| VEH-16 | Delete vehicle paper: "…will be permanently deleted from X. This can't be undone." → loading toast "Deleting X…" → "X deleted" / error | Vehicle document | Preview sheet Delete | All | O | B-P7; R-DEST T2 | `vehicle-documents.tsx:130-136,328` **(verified)** |
| VEH-17 | Vehicle form main fields: type radio, make (req), model (req), registration number (req, formatted), fuel, chassis, engine, owner, RC valid till, policy number, insurance valid till, PUC valid till (EV note); error summary banner | Vehicle | Add/edit form | All | O | — | `c/vehicles/vehicle-form.tsx` |
| VEH-18 | Vehicle form "More details" fields (nickname, variant, year, colour, RTO, registered on, owner serial, purchased on, dealer, financer, insurer, plan, NCB, IDV, premium, PUC number/centre, odometer, last/next service, workshop) render **only if already saved** | Vehicle | Form | All | O | **B1** critical | `vehicle-form.tsx:333-340,461-566`; `lib/vehicles.ts:235-267` |
| VEH-19 | Custom fields in vehicle form (always present) | Vehicle | Form | All | O | — | `vehicle-form.tsx:588-604` |
| VEH-20 | Save vehicle: haptic, toast "X added/saved" | Vehicle | Form submit | All | O | — | `vehicle-garage.tsx:85-86` |
| VEH-21 | Delete vehicle: confirm explains linked items stay → toast with Undo | Vehicle | Vehicle ⋯ | All | O | R-DEST T1 | `vehicle-garage.tsx:96` |
| VEH-22 | Deep links `?id=` (selects vehicle; unknown → inline notice; **not cleared**) and `?new=1` (cleared) | Vehicle | Search, related | All | S | B-P12 | `app/(app)/vehicle/page.tsx:7-10` |
| VEH-23 | Empty state "Your garage is empty… keep its RC, insurance and PUC in one place, **with reminders before they expire**" | Vehicle | Garage empty | All | S | **B2**; G1-8 must not promise | `vehicle-garage.tsx:133-134` |
| VEH-24 | Renewals computed (insurance, PUC, registration, service; fixed 60-day window; EV PUC exemption) | Vehicle | Automatic | All | S | — | `lib/vehicles.ts` (`getRenewals`); `lib/format.ts` |

Linked items in vehicle overview: REL-01.

## REL — Relations and linking (7)

| ID | Function | Object | Entry point(s) | Platforms | Tier | Defect / R note | Source |
|---|---|---|---|---|---|---|---|
| REL-01 | **DUP** Related items section: heading with count, items grouped by collection, each links to the item; loading skeleton; empty "No related items — Link accounts, cards, documents or notes that belong together." + "Link item" | Relation | Detail of password, contact ("Used in"), document, note, vehicle ("Linked items"), bank account, debit card, credit card | All | O* | Reminders not linkable (B-P9) | `c/relations/related-items-section.tsx:26-176` |
| REL-02 | **DUP** Link items picker: search "Search your vault" (tokenised), collection filter chips, multi-select rows, already-related disabled with "Linked" or implicit reason, counter near 50-link max, states loading / "Nothing to link yet" / no matches + clear; "Link N items" → toast | Relation | "Link item" in any Related section; vehicle "Link from Documents" | All | O* | — | `c/relations/link-items-picker.tsx`; `lib/relations.ts:70` |
| REL-03 | Unlink with Undo (button hover-revealed md+, always visible phone) | Relation | Related item row | All | O* | R-DEST T1 | `related-items-section.tsx:135-138` |
| REL-04 | "Suggested from your documents": one-tap Link based on personal details; toast "Linked X" (no undo) | Relation | Related section | All | O* | B-P18 | `related-items-section.tsx:140-142`; `lib/personal/details.ts:350-358` |
| REL-05 | Implicit relations computed and shown: debit card → account, credit autopay → account, credential → contact (sign-in and recovery), account → registered mobile/email; implicit card links hidden on bank related list | Relation | Automatic | All | S | — | `lib/relations.ts:180-209,236-239` |
| REL-06 | Navigate to a related item (`hrefForItem` → `<module>?id=`) | Relation | Related row tap | All | F* | — | `related-items-section.tsx` |
| REL-07 | Deleting an item strips links on the other side; contact delete unlinks credentials and bank accounts (undo restores) | Relation | Automatic on delete | All | S | — | `lib/vault-store-core.ts:208-230` |

Document-to-document links field: DOC-28.

## MON — Money overview, quick update, move money, SMS (20)

| ID | Function | Object | Entry point(s) | Platforms | Tier | Defect / R note | Source |
|---|---|---|---|---|---|---|---|
| MON-01 | Hero: "Left after paying your cards" (net, when any card exists) or "You have" (total); breakdown "You have" / "You owe on cards"; "Last updated" | Money summary | `/money` (nav, Home Balance KPI, Home tile, search) | All | F (J6) | C-U16 meaning switches | `c/money/money-overview-view.tsx:61-117` |
| MON-02 | **DUP** Page-level show/hide amounts eye (local; resets on navigation and on privacy change) | Money summary | Money hero; Quick update header; bank "Show/Hide balances" text button (BANK-01); credit summary (CRD-01); Home bills (HOME-06) | All | F | R-PRIV §3.1 (no per-page toggles), C-U3 | `c/money/use-show-amounts.ts:6-17` |
| MON-03 | "Quick update" button → `/money/update` (only if ≥1 entry) | Money | Money hero | All | W (J7) | — | `money-overview-view.tsx:104-111` |
| MON-04 | **DUP** Add money item (bank account, wallet, cash [once], mutual fund, stock, credit card) | Holding, Bank account, Credit card | Money hero "Add"; section "+" (preset kinds; hidden on Cash once cash exists); FAB `?new=1` (wallet first); Quick add "Wallet or investment"; search Add; Quick update footer "Add"; legacy `/investments-wallets[?new=1]` redirect | All | O | C-U10 minimal bank/card created here | `c/money/money-item-form.tsx:218-306`; `c/money/use-money-editor.tsx:24-64`; `app/(app)/investments-wallets/page.tsx` |
| MON-05 | Sections "What you have" (Bank accounts, Wallets, Cash, Investments) and "What you owe" (utilization + cards), with totals and per-section empty text | Money summary | Money | All | F | — | `money-overview-view.tsx:18-24,121-136`; `c/money/money-section.tsx` |
| MON-06 | **DUP** Inline balance edit: tap → field + check button; Enter commits, Escape cancels silently; blur saves; toast "<name> updated" + Undo (refuses "Can't undo — A balance has changed since then.") | Bank account, Credit card, Holding | Money row tap; bank detail balance (BANK-04); credit "Owed" amount (CRD-04) | All | W (J7) | **B9** check button has no handler; C-U12; R-PRIV §3.7 focus reveals value | `c/money/money-row.tsx:234-291`; `c/money/editable-balance.tsx`; `c/money/balance-input.tsx:56-122`; `c/money/use-update-balance.ts:246-252` |
| MON-07 | Money row menu: holdings Edit / Delete; bank "Open account"; credit card "Open card" | Money | Row ⋯ | All | O | — | `money-row.tsx:240-291` |
| MON-08 | Credit utilization: 20-segment meter, "N% of your credit used. ₹A available of ₹L.", tone hint (<30 / ≥30 / ≥60%), "N cards without a limit not counted", "Add your card limits…" link when no limits | Credit card | Money "What you owe" | All | F | R-PRIV S3 derived (never masked) | `c/money/credit-utilization.tsx:336-348`; `lib/credit-cards.ts:140-178` |
| MON-09 | Edit holding with balance history (history **always unmasked**) | Holding | Row ⋯ Edit | All | O | R-PRIV S3 | `money-item-form.tsx:382-389`; `c/money/balance-history.tsx` |
| MON-10 | Delete holding: "It will be removed from your total. You can undo right after deleting." → toast + Undo | Holding | Row ⋯ Delete | All | O | R-DEST T1 | `use-money-editor.tsx:86-105` |
| MON-11 | Quick update page: back arrow (replace → `/money`), heading "Quick update — Type the latest amounts. Each one saves as you move on.", eye toggle; one card per non-empty category; virtual "Cash" row if no cash | Money | `/money/update` | All | W | C-U22 title "Money" | `c/money/quick-update-view.tsx:21-53` |
| MON-12 | Quick update row: status "Updated <relative>" → "✓ Saved" → strikethrough old amount + undo icon (tap restores); hidden amounts = empty field with "••••••" placeholder that reveals on focus; Enter saves and jumps to next; saves on blur and on app hide/unmount; no toast | Bank account, Credit card, Holding | Quick update | All | W | R-PRIV §3.7 | `c/money/quick-update-row.tsx`; `balance-input.tsx:56-122` |
| MON-13 | Sticky total bar "Total money" + "₹X after cards" + **Done** → `/money` (above tab bar on phone) | Money summary | Quick update | All | W | — | `quick-update-view.tsx:87-105` |
| MON-14 | Move money: From (accounts/wallets/cash/investments with balance > 0) / To / Amount; errors "Choose where the money comes from/goes", "Enter an amount above 0", "<source> doesn't have that much"; toast "Moved from A to B" + Undo (refuses if balances changed); credit cards excluded | Holding, Bank account | Quick update footer "Move money" (only if a positive source exists) | All | O | C-U5 paying a card can't be recorded | `c/money/move-money-form.tsx:219-237`; `use-money-editor.tsx:66-84`; `lib/money.ts:161-171` |
| MON-15 | Bank SMS balance sync: runs on vault ready and every return to the app (≤1/min, after pulling remote changes); first run reads 30 days, later overlap 1h; dedupes; matches issuer + last ≥3 digits to exactly one item; debit messages update the linked account; writes balance history like manual edits; may set available credit | Bank account, Credit card | Automatic | AN | S | C-U9 silent; items without numbers never match | `c/money/sms-sync-provider.tsx:35-111`; `lib/sms/{config,sync,match,reconcile}.ts` |
| MON-16 | SMS status row: permission prompt "Update balances automatically… OTPs are skipped." + Turn on; denied + Settings; "Checking new messages…"; done "<date time> · N messages, N balance updates" + refresh icon; error text | SMS state | Money (top) | AN | W* | No list of changes, no undo | `c/money/sms-sync-status.tsx:153-189` |
| MON-17 | Money totals: "You have" = bank + wallets + cash + mutual funds + stocks (current value); net = total − card outstanding; no-balance accounts count 0 | Money summary | Automatic | All | S | C-U16 | `lib/money.ts:124-155` |
| MON-18 | Balance history recorded on every balance change (≤20 per item) for bank accounts, credit cards, holdings | Balance change | Automatic | All | S | — | `lib/balances.ts:196-215`; `lib/types.ts:228` |
| MON-19 | Section anchors `#bank`, `#wallets`, `#cash`, `#investments`, `#cards` exist but nothing links to them | Money | URL only | All | S | Hidden | `c/money/money-section.tsx:164` |
| MON-20 | Money loading skeleton (also shown for `/money/update`, B12) | Money | Loading | All | S | B12 | `app/(app)/money/loading.tsx`; `c/money/money-sections-skeleton.tsx` |

## BANK — Bank accounts (19)

| ID | Function | Object | Entry point(s) | Platforms | Tier | Defect / R note | Source |
|---|---|---|---|---|---|---|---|
| BANK-01 | Header "Your accounts", "N accounts · Total ₹X" (masked), "Show balances / Hide balances" text button (MON-02), desktop "Add account" | Bank account | `/bank-accounts` (nav, Home tile, search, Money row "Open account", card links, contact usage) | All | F (J6) | C-U17 | `c/bank-accounts/bank-accounts-view.tsx:183-206` |
| BANK-02 | Account carousel: bank-coloured tiles (initials, bank, nickname · type, "Primary", `•••• 1234` or "Number not added", balance or "Not added", "N cards"); selected outlined; dots + "n of N"; prev/next md+; ←/→/Home/End; swipe, mouse drag with fling, horizontal wheel; settles after 150ms | Bank account | Bank accounts | All | F | C-U7 no list/search | `c/bank-accounts/bank-account-carousel.tsx`; `bank-account-card.tsx:281-293`; `c/common/selectable-strip.tsx:143-295` |
| BANK-03 | Initial selection `?id=` → primary → first; unknown `?id=` silently falls back; selection not written to URL | Bank account | URL | All | S | **B13**; C-U24 | `bank-accounts-view.tsx:66-71` |
| BANK-04 | Current balance tap-to-edit (MON-06); "Updated <date time>" / "Tap to update any time" | Bank account | Account detail | All | W (J7) | B9 | `c/money/editable-balance.tsx` |
| BANK-05 | Copy account details (holder, full account number, IFSC, bank, branch, type) | Bank account | Detail action "Copy" | All | F | — | `bank-account-details.tsx:157-170`; `bank-accounts-view.tsx:27-38` |
| BANK-06 | Share account details via native share sheet (falls back to copy); text includes full account number, no UPI | Bank account | Detail action "Share" | All | O* (J9) | R-PRIV S2 (full number in text) | `bank-accounts-view.tsx:27-38,85-92` |
| BANK-07 | Account number `MaskedValue` (follows privacy), reveal + copy | Bank account | Detail fields | All | F | R-PRIV S2 | `bank-account-details.tsx:176-190` |
| BANK-08 | IFSC copy, account holder copy, UPI ID copy (only if set) | Bank account | Detail fields | All | F | R-PRIV S2 UPI unmasked | `bank-account-details.tsx:187-189` |
| BANK-09 | Linked cards list (debit + autopay credit, each links to its card); "Add debit card" → `/debit-cards?new=1&account=<id>`; "No cards linked to this account yet." | Bank account, Card | Detail | All | O | — | `bank-account-details.tsx:193-232` |
| BANK-10 | Balance history accordion (masked per page toggle) | Bank account | Detail accordion | All | O | — | `bank-account-details.tsx:248-280` |
| BANK-11 | Branch accordion: branch, address, MICR, SWIFT (all copyable) | Bank account | Detail accordion | All | O | R-PRIV (unmasked) | `bank-account-details.tsx:254-278` |
| BANK-12 | Account info accordion: customer ID (bank-specific label, e.g. "CIF number"), nominee, opened on, registered mobile/email (links to Emails & Mobile); custom fields (copyable) | Bank account | Detail accordion | All | O | R-PRIV S2 customer ID | `bank-account-details.tsx:248-280` |
| BANK-13 | Make primary (toast "<bank> is now your primary account", no undo) | Bank account | Detail header kebab | All | O | — | `bank-accounts-view.tsx:94-100` |
| BANK-14 | Delete account: confirm names cascade (its debit cards deleted, autopay turned off on named credit cards, links removed) → toast "<bank> account deleted (+ N debit cards deleted with it)" + Undo | Bank account | Detail header kebab | All | O | R-DEST T1 (cascade named) | `bank-accounts-view.tsx:111-167`; `lib/vault-store-core.ts:213-218` |
| BANK-15 | **DUP** Add bank account (first account becomes primary automatically) | Bank account | Header "Add account" (desktop); FAB `?new=1`; Quick add; search Add; empty state "Add bank account"; debit form "Add a bank account" link; Money add form (minimal, MON-04) | All | O | C-U10 | `bank-accounts-view.tsx:104,171-181` |
| BANK-16 | Bank form main fields: bank select with monograms, bank name (Other), nickname, type (Savings/Salary/Current/NRE/NRO), current balance, holder (defaults to profile name; suggestions), account number, IFSC (uppercased; prefix-mismatch warning "This isn't a HDFC Bank IFSC…") | Bank account | Add/edit form | All | O | B10 maxLength > validation | `c/bank-accounts/bank-account-form.tsx:180-282` |
| BANK-17 | Bank form "More details — Branch, UPI, nominee": customer ID, branch, MICR, branch address, SWIFT/BIC, UPI ID (placeholder uses bank handle), nominee, opened on (not future), registered mobile/email selects (from contacts, with suggestions), custom fields; validation on blur/submit, first error focused, accordion auto-opens; toast + haptic | Bank account | Form | All | O | — | `bank-account-form.tsx:120-390` |
| BANK-18 | Joint holder: stored and searchable but **not shown or editable** | Bank account | — | All | O | **B16**; G1-10 show in details when stored (not mandatory) | `lib/types.ts:246`; `c/layout/vault-search.ts:116` |
| BANK-19 | Empty state "No bank accounts yet…" + "Add bank account"; footer "Encrypted in your vault"; loading skeleton | Bank account | Bank accounts | All | S | — | `bank-accounts-view.tsx:171-181`; `bank-account-details.tsx:235-238` |

Related items in bank detail: REL-01.

## DEB — Debit cards (14)

| ID | Function | Object | Entry point(s) | Platforms | Tier | Defect / R note | Source |
|---|---|---|---|---|---|---|---|
| DEB-01 | **DUP** Card kind switch "Credit \| Debit" (segmented links) | Card | Top of `/credit-cards` and `/debit-cards` (incl. empty states) | All | F | C-U2 debit is a second tap from "Cards" | `c/cards/card-kind-switch.tsx` |
| DEB-02 | Header "Your debit cards", "N cards · N expire soon · N expired / all valid", desktop "Add card" | Debit card | `/debit-cards` | All | F | — | `c/debit-cards/debit-cards-view.tsx:164-176` |
| DEB-03 | Debit card carousel: payment-card faces (bank colour, "tier · Debit", contactless, chip, masked number, cardholder = account holder or owner, valid thru, network); caption name + expiry status or linked account; same carousel input as BANK-02 | Debit card | Debit cards | All | F (J2) | Card face never follows privacy (R-PRIV) | `debit-cards-view.tsx:178-206`; `c/cards/payment-card.tsx` |
| DEB-04 | Card number `MaskedValue` (follows privacy; eye + copy) | Debit card | Detail | All | F (J2) | R-PRIV S2 (differs from credit, C-U3) | `c/debit-cards/debit-card-details.tsx:279-289` |
| DEB-05 | Copy expiry | Debit card | Detail | All | F | Credit has none (C-U11) | `debit-card-details.tsx:284` |
| DEB-06 | **DUP** CVV always masked, eye reveal + copy ("Not saved" if empty) | Debit/credit card | Debit detail; credit detail (CRD-06) | All | F | R-PRIV S1; G1-3 | `c/cards/cvv-value.tsx:10-41` **(verified)** |
| DEB-07 | Expiry badge (expired / expires soon) next to name | Debit card | Detail | All | F | — | `debit-card-details.tsx` |
| DEB-08 | Linked account row → `/bank-accounts?id=` or "Linked account was removed" | Debit card | Detail | All | O | — | `debit-card-details.tsx:291-307` |
| DEB-09 | **DUP** Copy card summary (bank, last four, expiry, name) | Debit/credit card | Card actions row (debit and credit) | All | F | — | `c/cards/card-actions.tsx:39` **(verified)** |
| DEB-10 | **DUP** Share card summary (native share) | Debit/credit card | Card actions ⋯ (debit and credit) | All | O* (J9) | — | `c/cards/card-actions.tsx:47-63` |
| DEB-11 | Detail accordion: card type (network, tier, contactless), daily limits (ATM, shopping/online; only if set), custom fields | Debit card | Detail | All | O | — | `debit-card-details.tsx:313-345` |
| DEB-12 | Delete debit card: "The <bank> card ending 1234 will be removed… Its bank account isn't affected." → toast "Card deleted" + Undo (re-selects the card) | Debit card | Card actions ⋯ | All | O | R-DEST T1 | `debit-cards-view.tsx:89-137` |
| DEB-13 | **DUP** Add / edit debit card: live card preview (revealed while adding); Scan card (adding only, SCAN-01); linked account (required; inline "Add a bank account first" link; preselected from `?account=` or when only one); number (required); expiry (required); nickname; More details: CVV (length by network), network (required, auto-detected, toggle Visa/Mastercard/RuPay/Amex), card type (datalist), contactless (default off), ATM / shopping limit per day (0 rejected); custom fields; toast + haptic | Debit card | Header "Add card" (desktop); FAB `?new=1`; Quick add; search Add; empty state; bank detail "Add debit card" (`&account=`); card actions Edit | All | O | **B14** "Add a bank account" may bypass discard guard; C-U10 | `c/debit-cards/debit-card-form.tsx:55-298`; `debit-cards-view.tsx:85` |
| DEB-14 | Deep links `?id=` (unknown → silent fallback), `?new=1`, `&account=`; empty state "No debit cards yet…" + "Add card" | Debit card | URL; empty | All | S | B13 | `app/(app)/debit-cards/page.tsx`; `debit-cards-view.tsx:64,141-158` |

## CRD — Credit cards and card bills (21)

| ID | Function | Object | Entry point(s) | Platforms | Tier | Defect / R note | Source |
|---|---|---|---|---|---|---|---|
| CRD-01 | Summary card: "Owed across N cards" (page eye, MON-02), "Available ₹A of ₹L" ("of …" hidden <640px; "No limits added"), Payments "N overdue" / "Next due <date>" / "All paid up" / "Nothing due" | Credit card | `/credit-cards` (Cards tab, nav, Home bill card, notifications, search) | All | W/M | C-U28 | `c/credit-cards/credit-cards-view.tsx:162-207` |
| CRD-02 | Credit card carousel: faces ("tier · Credit"); caption nickname + bill status (Overdue, Due 25 Dec, Bill generated, Paid 3 Dec, autopay icon); same carousel input as BANK-02 | Credit card | Credit cards | All | F (J2) | — | `c/credit-cards/credit-card-carousel.tsx:249-285` |
| CRD-03 | Usage block: "Owed on <card>", "% used" (tone), tap amount to edit inline (MON-06), "of ₹limit", progress bar, available, "Updated…" / "Tap the amount to update it" | Credit card | Detail | All | W/M | R-PRIV S3 (% used never masked) | `c/credit-cards/card-usage.tsx:301-351` |
| CRD-04 | Card number `SecretField`: **always masked** (ignores privacy), reveal (also reveals the carousel face), copy; expiry badge when not valid | Credit card | Detail | All | F (J2) | R-PRIV S2 (differs from debit) | `c/credit-cards/secret-field.tsx:45-55` **(verified)**; `credit-card-details.tsx:66-81`; `credit-cards-view.tsx:39,218-219` |
| CRD-05 | Expiry has **no copy field** (only on the face and in the copied summary) | Credit card | Detail | All | F | C-U11 (gap, recorded so it isn't assumed) | `credit-card-details.tsx:64-92` |
| CRD-06 | CVV always masked, reveal + copy (see DEB-06) | Credit card | Detail | All | F | R-PRIV S1 | `credit-card-details.tsx` |
| CRD-07 | Card actions: Copy summary (DEB-09) · Edit · ⋯ Share summary (DEB-10), Delete card | Credit card | Detail | All | F | C-U18 delete location differs from bank | `c/cards/card-actions.tsx` |
| CRD-08 | Bills section: one row per bill — "Bill to pay"/"Bill", amount or "Amount not added", status (Due in 5 days · 25 Dec / Overdue by N days / Autopay tomorrow / Paid 3 Dec / Nothing to pay / Bill dates not added / No bill yet), detail (Bill generated / expected / Next bill), carried "5 Nov bill not paid" | Card bill | Detail | All | W/M | — | `credit-card-details.tsx:94-145`; `lib/card-bills.ts:382-390` |
| CRD-09 | Card bill state machine: derived bills (overdue, urgent ≤3d, soon ≤14d, generated, upcoming, autopay, paid, idle) from statements, statement/due days and today; expected bills without amounts | Card bill | Automatic | All | S | C-U4 three verbs; C-U15 | `lib/card-bills.ts:249-429`; `lib/format.ts:112-113` |
| CRD-10 | **DUP** Mark bill paid (recorded statement): marks it and older open statements paid, reduces outstanding by the amount, settles at 0; haptic; toast "<card> marked as paid" + Undo restoring the whole card | Card bill | Home bill card; credit card Bills row | All | W/M (J5) | No bank balance change (C-U5); no confirm (R-DEST T1 ok) | `c/credit-cards/use-bill-actions.tsx:31-50` **(verified)**; `bill-card.tsx:146-168` |
| CRD-11 | Clear amount owed (idle state with outstanding > 0) → outstanding 0; toast "<card>: amount owed cleared" + Undo | Credit card | Credit card Bills row | All | W/M | C-U4 | `use-bill-actions.tsx:43-49` **(verified)** |
| CRD-12 | **DUP** Add / edit bill (statement): amount (required; "Enter 0 if there's nothing to pay"), bill date (not future; prefilled from statement day), payment due date (prefilled; must be after bill date), quick chips Tomorrow / Next week / End of month, "Already paid — Reminders stop for this bill", warnings "This updates the bill from 5 Nov." / "The 5 Nov bill isn't marked paid…"; save may raise outstanding; toast "<card> bill saved" + Undo | Card statement | Home bill card "Add bill"; credit Bills row "Add bill" / "Edit bill"; Bill history entry tap | All | W/M | **B18** "Already paid" leaves outstanding unchanged | `c/credit-cards/bill-form.tsx:132-187`; `use-bill-actions.tsx:52-61` **(verified)** |
| CRD-13 | Remove this bill (edit mode): **no confirm**; toast "<card> bill removed" with **Undo** (whole-card snapshot) | Card statement | Bill form | All | W/M | **B11** — code shows Undo exists; only the confirm is missing (see "Corrections") | `bill-form.tsx:147-150`; `use-bill-actions.tsx:31-35,62-65` **(verified)** |
| CRD-14 | More details accordion: Billing (statement day "5th · next 5 Jan", due day, minimum due, autopay off / "From <account>" link / "On · account not set"), Bill history (each statement opens edit; paid/unpaid/nothing to pay; amount), Balance history, Benefits (rewards, annual fee, "Lifetime free"), Card type and holder (holder copyable; network, tier, contactless), Custom fields, Notes | Credit card | Detail | All | O | R-PRIV S4 notes | `credit-card-details.tsx:147-256` |
| CRD-15 | Delete credit card: "…will be removed from your vault. Your actual card isn't affected." → toast + Undo | Credit card | Card actions ⋯ | All | O | R-DEST T1 | `credit-cards-view.tsx:100-127` |
| CRD-16 | **DUP** Add / edit credit card: Scan card (adding, SCAN-01); issuing bank (**only required field**); bank name (Other); nickname (default "<bank> credit card"); total credit limit; amount you owe; bill date (day 1–31); payment due day ("Add both days to get payment reminders"); warnings owed > limit, minimum > owed; sections Card details (number, expiry, cardholder with suggestions, CVV, network, card type, contactless default on), Billing (minimum due, autopay, pay from account), Benefits (rewards, annual fee), Custom fields & notes; section header "Needs attention" on errors and auto-open; toast + haptic | Credit card | Desktop "Add card"; FAB `?new=1`; Quick add "Credit card"; search Add; empty state; Money add form (minimal, MON-04); card actions Edit | All | O | B10; C-U10, C-U20 | `c/credit-cards/credit-card-form-sheet.tsx:120-555`; `lib/credit-cards.ts:229-239` |
| CRD-17 | Changing the due day re-dates an open statement that followed the old cycle | Card statement | Card form save | All | S | — | `lib/card-bills.ts:504-513`; `credit-cards-view.tsx:93` |
| CRD-18 | Card bill notifications (Android): scheduled from Settings › Reminders; body omits amount when privacy is on; tap opens `/credit-cards?id=<card>` | Card bill | Automatic; notification tap | AN | S | R-PRIV (already compliant) | `c/reminders/reminder-sync.tsx:15-48`; `lib/reminders/plan.ts:50-56,83`; `lib/reminders/native.ts:151-162` |
| CRD-19 | Deep links `?id=` (unknown → silent fallback; selection not written to URL), `?new=1` | Credit card | URL | All | S | B13 | `app/(app)/credit-cards/page.tsx`; `credit-cards-view.tsx:62` |
| CRD-20 | Empty state: kind switch + "No credit cards yet — Add a card with just its name and what you owe…" + "Add credit card" | Credit card | Credit cards | All | S | — | `credit-cards-view.tsx:130-147` |
| CRD-21 | Available credit from SMS (`availableCredit`) used when present, cleared by manual edits | Credit card | Automatic | AN | S | Hidden data | `lib/balances.ts:202-215`; `lib/sms/reconcile.ts:41-55` |

Related items in card details: REL-01.

## SCAN — Card scanner (9)

| ID | Function | Object | Entry point(s) | Platforms | Tier | Defect / R note | Source |
|---|---|---|---|---|---|---|---|
| SCAN-01 | **DUP** "Scan card" opens an inline scanner panel inside the form (adding only) | Card | Debit card add form; credit card add form | All (camera devices) | O | — | `c/credit-cards/credit-card-form-sheet.tsx:286`; `c/debit-cards/debit-card-form.tsx:174` |
| SCAN-02 | Rear-camera preview with frame and detected-text boxes | Card | Scanner panel | All | O | — | `c/cards/card-scanner-panel.tsx:79-115` |
| SCAN-03 | Flashlight toggle (when supported) | Card | Scanner panel | Ph/AN | O | — | `card-scanner-panel.tsx` |
| SCAN-04 | Step list Camera → Scanner (download %) → Card number (masked) → Expiry; hints too dark / glare / blurry | Card | Scanner panel | All | O | — | `card-scanner-panel.tsx:21-68`; `c/cards/card-scan-step.tsx` |
| SCAN-05 | "Use number only" while expiry is being read | Card | Scanner panel | All | O | — | `card-scanner-panel.tsx:154-168` |
| SCAN-06 | Failure handling: camera blocked / no camera / scanner failed; Try again; Enter manually / Cancel scan | Card | Scanner panel | All | O | — | `card-scanner-panel.tsx:28-30,154-168` |
| SCAN-07 | Result fills number, network, expiry (credit also holder, bank, tier if empty); toast "Card scanned — Check the details before saving." or "Card number scanned — Add the expiry…" | Card | After scan | All | O | — | `c/cards/card-scanner.tsx:220-226`; `credit-card-form-sheet.tsx:212-223` |
| SCAN-08 | On-device privacy note "Read on this device. The picture is never saved or uploaded." | Card | Scanner panel | All | O | — | `card-scanner-panel.tsx:147-150` |
| SCAN-09 | Drawer drag disabled while scanning (`data-vaul-no-drag`) | Overlay | Scanner inside phone drawer | Ph | S | — | `card-scanner-panel.tsx:76` |

---

## Duplicates index (one function, several entry points)

SHELL-08 add · SHELL-17 privacy · SHELL-18 theme · SHELL-48 install · LK-23 sign out · LK-27 lock · ST-01 open settings · ST-17 delete
account · ST-33 sync now · PW-09 copy password · PW-10 copy username · PW-12 open website · PW-13 pin · PW-14 edit · PW-15 delete ·
PW-28 add login · CT-05 copy contact · CT-09 add contact · SH-06 copy link · SH-14 revoke · SH-16 create share ·
DOC-21 add document · FILE-01 take photo · FILE-03 drag-drop · FILE-12 download all · FILE-13 replace · NOTE-01 notes/dates tabs ·
NOTE-09 pin · NOTE-10 favourite · NOTE-11 checklist toggle · NOTE-12 restore · NOTE-21 new/edit note · REM-02 add · REM-08 mark done ·
REM-10 edit · REM-11 delete · VEH-03 add vehicle · REL-01 related section · REL-02 link picker · MON-02 amount eye · MON-04 add money ·
MON-06 inline balance edit · BANK-15 add account · DEB-01 kind switch · DEB-06 CVV · DEB-09 copy summary · DEB-10 share summary ·
DEB-13 add/edit debit · CRD-10 mark paid · CRD-12 add/edit bill · CRD-16 add/edit credit · SCAN-01 scan.
(52 IDs, each marked **DUP** in its row.)

Same **job** reached through **different objects** (not duplicates, but the UX Architect should see them together): balance updates
(MON-06, MON-12, MON-15); "I paid this card" (CRD-10, CRD-11, CRD-12 with "Already paid"); bills (CRD-08 card bills vs REM reminders, merged
only in HOME-01); sensitive-value reveal (PW-23, DOC-07/16, BANK-07, DEB-04, CRD-04, DEB-06, VEH-07, SH-22); creation of a bank account or
credit card (MON-04 vs BANK-15 / CRD-16).

---

## Hidden or easy-to-miss functions

Data or behaviours a redesign is likely to drop because they have no obvious button, live in a corner, or exist only in one platform.

1. **Clipboard auto-clear after 30s** and its exceptions (SHELL-25). The copy toast text is part of the function.
2. **Every password copy and "Open website" writes `lastUsedAt`**, which powers "Sort: Last used" (PW-04, PW-09, PW-12). Removing it breaks sorting.
3. **Item access tracking** feeding "Recent" in search and Home (SHELL-51, SHELL-12, HOME-09).
4. **`/` search shortcut** exists in Passwords and Notes only; **⌘K** global; **⌘B** sidebar (PW-03, NOTE-04, SHELL-11, SHELL-06).
5. **Keyboard on carousels** (←/→/Home/End), **Shared tabs** (arrows/Home/End), **file viewer** (←/→, +/−), **balance fields** (Enter commits,
   Escape cancels; Quick update Enter = next), **checklist** (Enter adds, Backspace deletes empty), **tags** (Enter/comma/Backspace).
6. **Enter-to-next-field on phone forms** and **swipe-to-dismiss blocked while dirty** (SHELL-34, SHELL-32).
7. **Android back stack order** and **double-back-to-exit** (SHELL-29, SHELL-30); document selection mode and lock screen hook back (DOC-09, LK-16).
8. **Undo windows**: 4s toast vs 10s store window; some undos refuse when data changed ("Can't undo — A balance has changed since then") (SHELL-26, MON-06, MON-14).
9. **Share-in from Android/PWA** creates notes automatically on app open, including plain-text notes, with dedupe and Undo (NOTE-25, SHELL-49).
10. **Bank SMS balance sync** (Android) silently edits balances and writes history (MON-15, MON-16).
11. **Notification taps deep-link**: card bills → `/credit-cards?id=`, important dates → `/notes/dates?id=` (CRD-18, REM-20).
12. **Login/master password alignment** toasts after first unlock (LK-22) and **password handoff** (LK-21).
13. **Recovery key held across an auto-lock** mid-flow (LK-12).
14. **Cross-tab behaviour**: lock in every tab, sign-out signal, sidebar state and lock prefs synced across tabs (LK-27, LK-29, SHELL-05, SHELL-54).
15. **Session watchdog** and the two different session-ended messages (revoked wipes offline data; expired keeps changes) (LK-28, SHELL-38).
16. **Conflict / undecryptable / write-failure toasts** (SHELL-22–24) and the **note edit conflict banner** (NOTE-23).
17. **Offline files row** controls (Download / Verify / Stop, space check, integrity) and the **automatic offline copy** (ST-36, ST-41, FILE-17).
18. **Persistent storage request** "Keep data on this device" (ST-37) and **Clear local data** with second unsynced-changes confirm (ST-38).
19. **App update surfaces**: PWA reload toast, Android OTA restart toast, About › update status with 11 states (SHELL-45, SHELL-46, ST-39).
20. **Personal-detail suggestion chips** in six forms, sourced from documents, with masked previews (PR-07, PR-08) and the **owner-name fallback** (PR-09).
21. **Smart form behaviours**: name and category from website (PW-29), document name from type/file name (DOC-23), **Save and add another**
    with number increment (DOC-32), **Add to set** templating (DOC-05), IFSC/bank mismatch warning (BANK-16), network auto-detect (DEB-13),
    duplicate contact warning (CT-10), password reuse warning (PW-33), credit warnings owed > limit (CRD-16), due-day change re-dating open
    statements (CRD-17), quick-date chips (REM-14, CRD-12).
22. **Unsaved upload cleanup** when closing document and reminder forms (DOC-33, REM-18).
23. **Contact delete is blocked while the contact is on the profile**, and make-primary rewrites the profile (CT-11, CT-07).
24. **Bank delete cascades** to debit cards and autopay, named in the confirm and toast (BANK-14).
25. **Vehicle paper "valid till" pushes into the vehicle renewal date** (VEH-15).
26. **Driving licence shortcut** in Vehicles, only when a DL exists (VEH-02).
27. **Document "Remind me" / vehicle "reminders" copy** exists but never notifies (DOC-26, VEH-23; B2, G1-8): must be carried as "do not promise", not silently kept.
28. **"Notify me" on web/PWA** is a silent no-op (REM-13, REM-15; B3).
29. **Search privacy**: private matches show "Matches <field>" only while privacy is on (SHELL-13); **card reminder notification bodies drop amounts** in privacy mode (CRD-18, ST-20).
30. **Password generator options persist** in localStorage (PW-37).
31. **Joint holder** data (BANK-18), **available credit from SMS** (CRD-21), **balance history** on three object types (MON-18) — stored data with little or no UI.
32. **Shared `?id=` deep link** that nothing links to (SH-15) and **Money section anchors** nothing links to (MON-19).
33. **Home `#home-bills` / `#home-dates` anchors** used by the Bills KPI (HOME-01).
34. **Legacy `/investments-wallets` redirect** (MON-04).
35. **Live clocks**: reminders refresh every 30s (REM-21); share expiry clock and sync "last synced" refresh every 30s (SH-10, SHELL-19).
36. **Haptics** on specific success actions only (SHELL-28).
37. **Theme-color meta**, standalone overscroll lock, safe-area padding (SHELL-43, SHELL-44, SHELL-52).
38. **Public share viewer** features: per-download access re-check, masked number with reveal, wrong-password/rate-limit and nine problem states (SH-18–SH-23).
39. **Share detail activity timeline** and "Edited after sharing" flags (SH-12, SH-13).
40. **Selection mode in Documents** (only multi-select in the app) with bulk delete and bulk share (DOC-09, DOC-10, SH-16).

---

## Functions found in code that the inventories missed or under-described

| # | Function | Catalogue ID | Evidence (verified in code) |
|---|---|---|---|
| 1 | Sign-in/master password alignment after unlock, with "You now have one password" / "Your sign-in password is still separate" toasts and possible sign-out of other sessions | LK-22 | `components/lock/use-password-handoff.ts:23-104` |
| 2 | Reminders' live clock: statuses refresh every 30s and on visibility change | REM-21 | `components/important-dates/use-now.ts:3-15` |
| 3 | Important-date notification **tap routing** to `/notes/dates?id=` (inventories only describe card-bill taps) | REM-20 | `lib/important-dates.ts:9,215`; `components/reminders/reminder-sync.tsx:47`; `lib/reminders/native.ts:151-162` |
| 4 | Share-in also creates **plain-text notes** (not only links) and **batches** several shares ("N shared links saved"); Android intent accepts `text/plain` only | NOTE-25 | `lib/share-inbox/import.ts:13-45`; `components/notes/share-inbox-sync.tsx:83-87`; `android/app/src/main/AndroidManifest.xml:38-42` |
| 5 | Offline files row full behaviour (Download/Verify/Stop, space pre-check, integrity failures, repaired copies, retry) — inventory A marked it "not read in depth" | ST-36 | `components/offline/offline-files-row.tsx:40-230` |
| 6 | Automatic offline copy downloads all missing files after each sync when offline access is on (space-checked), re-checking every 5s whether the app is saved | ST-41 | `components/offline/offline-copy-sync.tsx:19-97` |
| 7 | Files opened are said to be cached automatically (UI copy) | FILE-17 | `components/offline/offline-files-row.tsx` description text (engine path not traced) |
| 8 | Two different "added" toasts for notes: quick capture offers **Edit**, the editor offers **Open** | NOTE-03, NOTE-21 | `components/notes/notes-view.tsx:167,174` |
| 9 | Notes sort options Last updated / Created / Title; type filter All types / Note / Link | NOTE-06 | `lib/notes.ts:17,28`; `components/notes/notes-toolbar.tsx:182-203` |
| 10 | Documents sort options Most urgent / Recently updated / Name / Expiry date | DOC-03 | `lib/document-types.ts:385` |
| 11 | Vehicle paper delete uses a loading toast "Deleting X…" before the result | VEH-16 | `components/vehicles/vehicle-documents.tsx:130-136` |
| 12 | Sync retry failure toast "Sync didn't finish" from the top-bar indicator | SHELL-20 | `components/layout/vault-sync-indicator.tsx:57-63` |
| 13 | Session-ended state differs: revoked → offline data removed; expired → local changes kept and synced after sign-in | SHELL-38 | `components/offline/session-ended.tsx:33-54` |
| 14 | Lock broadcast to other tabs uses `BroadcastChannel`; lock prefs and offline flag follow `storage` events across tabs | LK-27, SHELL-54 | `lib/vault/session-controller.ts:39-50,139-140`; `lib/vault/preferences.ts:94`; `lib/sync/offline-flag.ts:39` |
| 15 | Note detail category/tag chips act as filters ("Show everything in X") — inventory B mentions it briefly; the editor-level pin/favourite switches duplicate the card/detail toggles | NOTE-17, NOTE-09, NOTE-10 | `components/notes/note-detail.tsx:199-212`; `note-form.tsx` |
| 16 | Reveal states (CVV, secret fields) have **no auto re-mask timer** (no timeout anywhere); relevant to R-PRIV §3.4 | DEB-06, CRD-04 | `components/cards/cvv-value.tsx:10-41` (local `useState`, no timer); grep of `setTimeout` in `components/` |

### Corrections to existing discovery records (for the orchestrator; not fixed here)
- **B11 (`functional-bugs.md`) says "Remove this bill" has no confirm and no undo.** The code shows an **Undo toast** restoring the whole card
  snapshot: `components/credit-cards/use-bill-actions.tsx:31-35,62-65` (`handleRemove` → `commit` → toast with Undo). Only the confirm is
  missing. Inventory C §1.14/§10 is consistent with the code.
- Restore "Use backup" copy says "Items already in your vault are replaced with the backup copy. **The old version is saved.**"
  (`components/settings/backup-restore-dialog.tsx:214`). Where the old version is kept was not traced; no inventory mentions it.

---

## What was verified and what was not

**Verified by reading code for this catalogue** (marked **(verified)** in rows): command search, sidebar shortcut, all keyboard handlers (grep of
`key ===`), every toast string in `components/` (grep), haptic call sites (grep), `useTrackAccess` call sites, `use-password-handoff.ts`,
`vault-sync-indicator.tsx`, `session-ended.tsx`, `offline-files-row.tsx`, `offline-copy-sync.tsx`, `install-app-button.tsx`, `app-update.tsx`,
`pwa-controller.tsx`, `ota-controller.tsx` (toasts), `selection-bar.tsx`, document toolbar labels and sort labels, notes toolbar/sorts, note card/detail
actions, important-dates view/row/detail labels and toasts, `use-now.ts`, `reminder-attachments-field.tsx`, vehicle actions/slider/garage/licence
labels, `cvv-value.tsx`, `secret-field.tsx`, `card-actions.tsx`, `use-bill-actions.tsx`, `share-inbox` import + Android manifest intent filter,
PWA manifest, service-worker share redirect, reminder tap routing, BroadcastChannel lock.

**Taken from the inventories without re-reading** (cited with their line refs): most form field lists, detail layouts, store cascade logic,
security score formula, card-bill state logic, SMS matching rules, share viewer internals, settings Security/Data dialogs.

**Not verified (need the running app or deeper tracing):**
- All runtime behaviour: clipboard clearing on Android/WebView, haptics in Capacitor, Android back through nested overlays, swipe/scroll feel,
  toast stacking, first-paint drawer flash on desktop (`useIsDesktop` SSR fallback).
- FILE-17 automatic caching of opened files (UI copy only). FILE-05 offline upload deferral (inferred in inventory B).
- LK-21 password handoff skipping the lock screen in practice; LK-29 cross-tab sign-out effect (channel exists; behaviour not traced).
- Whether "The old version is saved" on restore is real and where.
- PWA share target on iOS (not supported by platform, inferred).
- Biometric unlock in the native shell (LK-30: none found in web components; native code not inspected).

**Tier caveat.** Tiers marked \* are my assignments, not the owner's. In particular: unlock (VF\*), privacy toggle (F\*), sharing (O\*),
recovery/backup (R\*), security fixing (O\*), and all Settings items (R\*) need owner confirmation before they drive hierarchy decisions.

**Counting rule.** LK-30 (no biometric unlock) and CRD-05 (no credit expiry copy) are recorded absences, kept so the architecture does not
assume they exist or silently "remove" them; they are included in the counts. Pure layout facts (e.g. HOME-12) are counted because the
preservation map must place their content.
