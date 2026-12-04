# Discovery inventory C: Money, cards and app shell

Agent: Product Discovery Researcher C · Brief: `docs/redesign/briefs/01-discovery.md` · Date: 2026-12-04 · Branch: `redesign/romos`
Method: code reading only. No app was run, no screenshots were taken. Every claim cites a file (path:line). Anything marked **(inferred)** is a reading of code behaviour that needs the running app to confirm.
This document describes and assesses. It does not propose designs.

Conventions
- "Tap" = one discrete tap or click. Typing, scrolling and swiping are listed separately.
- Breakpoints come from the code: `md` = 768 px (`useIsDesktop`, `lib/use-media-query.ts:17-19`), `lg` = 1024 px (sidebar `lg:flex`, `components/layout/app-sidebar.tsx:69`), `sm` = 640 px (used for some grids). Three shell modes exist:
  - **Phone (<768):** bottom tab bar + floating add button (FAB); top bar without menu button; overlays are bottom drawers.
  - **Tablet (768–1023):** no bottom bar, no sidebar; top-bar menu button opens a left sheet; top-bar "Add" button; overlays are dialogs, side sheets and popovers.
  - **Desktop (≥1024):** collapsible left sidebar; top-bar "Add"; overlays as tablet.
- Sample data (`lib/sample-data.ts:178-353`): 6 bank accounts (HDFC 85,000, SBI 42,000, ICICI 27,500, Axis 15,000, Kotak 60,000, PNB 12,000), 3 debit cards (HDFC, SBI, ICICI), 3 credit cards (HDFC owes 18,500 of 2,00,000; ICICI 9,200 of 3,00,000; Amex 0 of 2,50,000; all with statement day 5, due day 25, **no statements recorded**, autopay off), 6 holdings (cash 3,500, two wallets, one mutual fund, two stocks).

---

## 1. App shell and global UX

### 1.1 Layout tree and providers
Source: `app/layout.tsx:41-58`, `app/(app)/layout.tsx:12-48`.

```
<html> ThemeProvider (system default, class strategy, transitions disabled on change)
  ThemeColorSync            updates <meta name=theme-color> to #f7f9fc / #0b0d12 (components/layout/theme-color-sync.tsx:6-22)
  AndroidBackHandler        native Android back button (components/layout/android-back-handler.tsx)
  Toaster                   bottom-right; on phones sits above the tab bar via --toast-mobile-bottom (app/layout.tsx:53, app/globals.css:335-336)
  (app) group:
    PwaController           service worker registration + "Update available" toast (components/offline/pwa-controller.tsx)
    OtaController           Android OTA "Update ready" toast (components/ota/ota-controller.tsx)
    VaultGate               lock / unlock gate (components/lock/vault-gate.tsx; Agent A's domain)
      VaultProvider         data contract (lib/vault-store.tsx:194-202)
        OfflineCopySync, ReminderSync, ShareInboxSync, ImportantDateNotifications   (headless)
        "Skip to content" link (app/(app)/layout.tsx:28-33)
        AppSidebar | TopBar | <main id=main-content> SmsSyncProvider > VaultContent > page | BottomTabBar
```
- `template.tsx` wraps every page in a 200 ms fade-in, motion-safe only (`app/(app)/template.tsx:1-3`).
- `<main>` has bottom padding `7rem + safe-area` on phones to clear the tab bar and FAB (`app/(app)/layout.tsx:38`).

### 1.2 Top bar (`components/layout/top-bar.tsx:12-38`)
Sticky, translucent `bg-background/90` with backdrop blur, safe-area top padding. Left to right:

| Control | Phone | Tablet | Desktop | Source |
|---|---|---|---|---|
| Menu button → left nav sheet | hidden | shown | hidden | `top-bar.tsx:16-20` |
| Page title (`h1`) = nav label of the current route, fallback "Vault" | ✓ | ✓ | ✓ | `components/layout/page-title.tsx:7-14` |
| Search: icon button (phone) / wide "Search your vault ⌘K" field (md: 16rem, lg: 20rem) | icon | field | field | `command-search.tsx:82-100` |
| Add (section-aware; see 1.6) | hidden (FAB instead) | ✓ | ✓ | `components/layout/top-bar-add.tsx:10-33` |
| Sync status icon (label text on lg) | ✓ | ✓ | ✓ + label | `sync-status.tsx:301-334` |
| Theme toggle (light ↔ dark; resolves "system" first) | ✓ | ✓ | ✓ | `theme-toggle.tsx:7-21` |
| Privacy toggle (label "Privacy on/off" on lg) | ✓ | ✓ | ✓ + label | `privacy-toggle.tsx:8-31` |
| Divider | – | ✓ | ✓ | `top-bar.tsx:32` |
| Account avatar menu (name + "Personal vault" on lg) | ✓ | ✓ | ✓ + name | `account-button.tsx:36-82` |

Account menu items: Settings (link `/settings`), Lock vault (`lock()`), Sign out (destructive, shows "Signing out…" spinner) (`account-button.tsx:57-79`). It also mounts `SessionWatchdog` (`account-button.tsx:38`).
On a 375 px phone the bar holds a title plus five 40 px icon buttons (search, sync, theme, privacy, avatar) **(inferred: the title truncates on longer labels such as "Emails & Mobile")**.

### 1.3 Sidebar (desktop only, `components/layout/app-sidebar.tsx`, `sidebar-nav.tsx`)
- 256 px wide, collapses to 64 px icon rail; state kept in `localStorage["vault-sidebar-collapsed"]`, synced across tabs (`app-sidebar.tsx:12-37`). 200 ms width transition, disabled under reduced motion (`:69`).
- Toggle: button in the header, brand mark acts as "Expand" when collapsed, and **⌘B / Ctrl+B** (`app-sidebar.tsx:47-56`). Tooltips show "⌘B" on every platform (`:58-62`).
- Header: brand mark + "Vault" / "Personal" links to `/` (`:96-105`).
- Groups and items come from `lib/nav.ts:32-63`: Start (Home); Documents & notes (Documents, Bills & Dates, Vehicles, Shared Documents, Notes); Money & cards (Money, Bank Accounts, Debit Cards, Credit Cards); Sign-in & contacts (Passwords, Emails & Mobile); footer: Settings (`sidebar-nav.tsx:95-97`).
- Each item shows an item count from `getCounts` (`lib/selectors.ts:65-78`). **Home and Money have no count.** Shared Documents counts live shares only. Collapsed rail: tooltip shows label + count (`sidebar-nav.tsx:65-72`).
- Active item: `aria-current=page`, tinted background and a left bar (`sidebar-nav.tsx:28-35`). `/notes` is not active on `/notes/dates` (`lib/nav.ts:90-93`).

### 1.4 Bottom tab bar and floating add button (phone only, `components/layout/bottom-tab-bar.tsx`)
- Five tabs, 56 px tall: **Home, Documents, Cards, Passwords, More** (`:11-16, 72-84`). "Cards" links to `/credit-cards` and is active on both `/credit-cards` and `/debit-cards`. "More" opens the left nav sheet (1.5).
- **Money, Bank Accounts, Debit Cards (directly), Bills & Dates, Vehicles, Notes, Shared, Emails & Mobile and Settings are not tabs**; they are reached through More, Home categories or search.
- FAB: 56 px gradient circle above the tab bar, bottom-right (`:52-66`). Hidden on `/settings*` and `/money/update` (`:48`).
  - On a module page that has an `addLabel` it is a direct link to `<module>?new=1` (1 tap to the add form) (`:54-57`, `lib/nav.ts:98-102`).
  - On Home and Shared Documents it opens the Quick add drawer (`:58-63`).

### 1.5 Navigation sheet (`components/layout/mobile-nav.tsx`)
Left sheet with brand header, the full `SidebarNav` (same groups and counts as desktop) and an "Install app" button when the browser offers install (`:28-34`, `components/offline/install-app-button.tsx:16`). Navigating closes the sheet (`:28-31`). Opened from the phone "More" tab or the tablet menu button.

### 1.6 Quick add (`components/layout/quick-add-menu.tsx`, `lib/nav.ts:65-81`)
- Items. Main: Password, Document, Bill (→ `/notes/dates?new=bill`, a non-card bill), Note, Credit card, Date. More: Debit card, Bank account, Vehicle, Wallet or investment (→ `/money?new=1`), Email or mobile number.
- Phone: bottom drawer "Add to Vault — What would you like to save?" with a 3-column tile grid for the main six and a list for the other five; haptic tap on open (`quick-add-menu.tsx:60-106`).
- Tablet/desktop: dropdown menu "Add to Vault" (`:38-57`).
- Entry points: phone FAB on Home/Shared; top-bar "Add" on Home/Shared/Settings (md+); dashboard empty state "Add item" (`components/dashboard/dashboard-view.tsx:177-184`).
- Section-aware shortcut: on any module page, both FAB and top-bar Add skip the menu and open that module's add form (`top-bar-add.tsx:13-23`). On `/money/update` the top-bar Add still reads "Add wallet or investment" because `/money/update` matches `/money` (`lib/nav.ts:91-102`).
- **There is no quick-add entry for a credit-card bill/statement.** "Bill" creates a Bills & Dates reminder, a different object (`lib/nav.ts:69`).

### 1.7 Command search (`components/layout/command-search.tsx`, `vault-search.ts`)
- Open: search field/icon in the top bar, or **⌘K / Ctrl+K** toggle (`command-search.tsx:51-60`). The hint shows "⌘K" or "Ctrl K" by platform (`:31, 89`).
- Dialog at top of screen on phones, at 25% height on md+ (`:107`). Input font is 16 px on phones (no iOS zoom) (`:115`).
- Empty query: "Recent" (5 most recently opened/updated items, with relative time), "Add" (every module's add action), "Go to" (every nav item including Money and Settings) (`:75-77, 125-171`).
- With a query: groups by collection, sorted by best score, max 10 per group (`vault-search.ts:214-288`); "Add" and "Go to" are filtered by label. A screen-reader live region announces the count (`command-search.tsx:117-119`). No results: "No results for “…” — Try a name, tag, bank, last four digits or a word from a note." (`:121-124`).
- Matching: all tokens must match; accent-insensitive; numbers matched with spaces/dashes ignored for "compact" fields (`vault-search.ts:52-65, 202-205`). Result subtitle shows where it matched; private fields show only "Matches <field>" while privacy is on (`:207-212`, `command-search.tsx:74`).
- Money-domain coverage (`vault-search.ts:110-148`):
  - Bank account: bank name, type, holder, joint holder, branch, IFSC, **last four** of account number, UPI ID (private), customer ID (private), custom fields.
  - Debit card: linked bank name, network, tier, **last four**, custom fields.
  - Credit card: bank name, holder, network, tier, rewards, **last four**, notes (private), custom fields.
  - Related items' titles (weight 1).
  - **Not searchable:** holdings (wallets, cash, mutual funds, stocks), balances/amounts, full card/account numbers, card statements. Searchable collections are `LINKABLE_COLLECTIONS` only (`lib/relations.ts:59-68`).
- Selecting a result navigates to `<module>?id=<id>` (`lib/relations.ts:348-350`); the module selects that item (see 5–7). No highlight beyond selection.

### 1.8 Privacy and amount hiding (global vs local)
Global switch: `preferences.maskByDefault` (default `true`, `lib/vault-store-core.ts:146`). Toggled from the top-bar Privacy button (toast "Sensitive values shown/hidden", `privacy-toggle.tsx:12-15`) or Settings → Privacy (`components/settings/vault-preferences.tsx:15-19`). It is a synced vault preference.

| Surface | Follows global privacy? | Reveal | Source |
|---|---|---|---|
| Debit card number, bank account number (also documents, vehicles) via `MaskedValue` | Yes. Privacy off = shown in full, no reveal button | Eye per field (local) | `components/common/masked-value.tsx:29-63` |
| Credit card number via `SecretField` | **No.** Always masked `•••• •••• •••• 1234` until revealed | Eye; reveal also reveals the carousel card face | `components/credit-cards/secret-field.tsx`, `credit-card-details.tsx:66-81`, `credit-cards-view.tsx:39, 218-219` |
| CVV (credit and debit) via `CvvValue` | **No.** Always dots | Eye per field | `components/cards/cvv-value.tsx:76-111` |
| Card faces in carousels (`PaymentCard`) | No. Always last four only (credit can be revealed via SecretField) | – | `components/cards/payment-card.tsx:133-134` |
| Bank account card face | No. Always last four; balance follows the page eye | – | `bank-account-card.tsx:281-293` |
| Amounts on Home bills, Money, Quick update, Bank accounts, Credit cards | Initial state only. Each page has its own local eye toggle that resets on navigation and when the global switch changes | Page-level eye | `components/money/use-show-amounts.ts:6-17` |
| Home "Balance" KPI (percentage), credit utilization %, per-card "% used" | **No.** Always shown | – | `dashboard-view.tsx:163-169`, `credit-utilization.tsx:348`, `card-usage.tsx:301-305` |
| IFSC, holder, UPI ID, customer ID, MICR, SWIFT, branch, nominee, custom field values (cards and accounts) | No. Always plain (`CopyField`) | – | `bank-account-details.tsx:187-189, 254-278`, `credit-card-details.tsx:241-248`, `debit-card-details.tsx:329-336` |
| Holding edit form balance history | **No.** Always shown (`show` hard-coded) | – | `components/money/money-item-form.tsx:382-388` |
| Inline balance editors | Focusing the field shows the real value even when amounts are hidden | – | `components/money/balance-input.tsx:78-83, 121-122` |
| Search snippets of private fields | Yes | – | `vault-search.ts:207-212` |
| Card reminder notification body | Yes (amount omitted when private) | – | `components/reminders/reminder-sync.tsx:20`, `lib/reminders/plan.ts:50-56` |

### 1.9 Sync, loading and vault-level states
- `VaultContent` (`components/layout/vault-content.tsx:101-109`) decides what `<main>` shows:
  - Session ended or revoked → `SessionEndedState` ("Your session ended/expired" + "Sign in again", `components/offline/session-ended.tsx:153-173`).
  - Store `loading` → a route-specific skeleton, reusing each route's `loading.tsx` by URL prefix (`vault-content.tsx:25-67`). Unknown routes fall back to the Home skeleton.
  - Store `error` → `VaultLoadFailed`: "You're offline" (network) or "Couldn't load your vault" + "Try again" with spinner (`:69-99`).
- Top-bar sync indicator states (`components/layout/sync-status.tsx:203-268`): synced (cloud check; "Up to date" / "Up to date and available offline"), syncing (spinning), N pending, offline ("Offline · N pending"; tap shows a toast), failed (red; tap retries), session (red shield; tap signs out to re-login). Tooltip shows detail + "Last synced N min ago"; refreshes every 30 s (`:201, 272-277`). Live region announces failed/offline/session (`:331-333`). Hidden until the store is ready (`vault-sync-indicator.tsx:162`).
- Global toasts from the indicator: "N items couldn't be decrypted" (`vault-sync-indicator.tsx:142-149`) and "An item was edited on two devices…" conflict notices (`:151-160, 119-134`).
- Undo expiry: store message "Too late to undo…" after 10 s only when a delete had files/shares to clean up (`lib/vault-store-core.ts:150, 294, 707-713`). Money and card records have no attachments, so undo is bounded only by the 4 s toast (Sonner default `TOAST_LIFETIME = 4000`, `node_modules/sonner/dist/index.mjs`).
- Store write failure: "A change couldn't be saved on this device, so it was undone. Try again." toast (`lib/vault-store-core.ts:149`, `lib/vault-store.tsx:230`).

### 1.10 Route-level files

| File | Behaviour |
|---|---|
| `app/(app)/error.tsx` | "Something went wrong — This section couldn't load. Your encrypted data is unaffected…", optional reference digest, "Try again" + "Go to dashboard"; marks OTA boot failed (`:22-56`) |
| `app/(app)/not-found.tsx` | "Page not found" + "Go to dashboard" (`:5-19`) |
| `app/global-error.tsx` | Full-page "Vault hit an unexpected error", resolves dark theme from localStorage, "Try again" + "Reload" (`:38-79`) |
| `app/(app)/template.tsx` | 200 ms fade-in |
| `loading.tsx` present for | `(dashboard)`, bank-accounts, credit-cards, debit-cards, documents, emails-mobile, money, money/update, notes, notes/dates, passwords, settings/[section], shared, vehicle. **Missing:** `investments-wallets` (redirect only), `settings` root (VaultContent has an inline settings skeleton, `vault-content.tsx:40-61`) |
| Skeleton mismatch | While the vault hydrates, `/money/update` shows the Money skeleton, not `money/update/loading.tsx`, because of prefix matching (`vault-content.tsx:31, 63-66`) |

### 1.11 Android, PWA, OTA, offline
- **Android back** (`components/layout/android-back-handler.tsx`, `lib/native/back-navigation.ts`): closes fullscreen, then the top open overlay (`dialog`, `alertdialog`, `menu`, `listbox` with `data-state=open`) by dispatching Escape; then module-registered handlers (`useBackHandler`, used by documents and the lock gate only, per grep); then history back skipping same-path entries; at `/` or `/login` shows "Press back again to exit" toast, second press within 2 s exits (`back-navigation.ts:3-9, 47-90`). Money and card views register no back handler, so the selected card/account is not part of history **(inferred: back leaves the page rather than returning to the previously selected card)**.
- **Haptics** (`lib/haptics.ts`): `navigator.vibrate` patterns tap/success/warning. Domain uses: quick-add drawer open (tap), save bank/debit/credit card, bill saved / marked paid, money item saved, money moved (success) (`bank-accounts-view.tsx:107`, `debit-cards-view.tsx:85`, `credit-cards-view.tsx:96`, `use-bill-actions.tsx:205`, `use-money-editor.tsx:62, 72`). **No haptic** on inline balance updates, deletes or copy in this domain.
- **PWA**: service worker only in production; "Update available — Reload to use the latest version. You'll unlock your vault again." persistent toast with Reload action (not on native Android) (`pwa-controller.tsx:71-79`). Offline mode warms shell URLs including `/money/update` (`lib/ota/shell-urls.ts:5`).
- **OTA (Android)**: after boot confirmation, checks for updates on visibility/online; "Update ready — It installs the next time you open Vault." toast with Restart (`components/ota/ota-controller.tsx:196-204`).
- **Offline copy**: headless; downloads encrypted attachments for offline use when enabled (`components/offline/offline-copy-sync.tsx`). The offline files UI row lives in Settings (`components/offline/offline-files-row.tsx`, used by `components/settings/offline-settings.tsx`; Agent A).
- **Install app** button: only in the nav sheet (`mobile-nav.tsx:32-34`); toasts on result (`install-app-button.tsx:18-24`).
- **Share target**: manifest declares POST `/share-target` (`app/manifest.ts:19-24`), handled by the service worker (`public/sw.js:696-711`) and `ShareInboxSync` (notes; Agent B).
- **Card bill notifications** (Android): scheduled by `ReminderSync`; tapping opens `/credit-cards?id=<card>` (`lib/reminders/plan.ts:83`, `lib/reminders/native.ts:151-162`). Home shows a "Get reminded before bills are due — Turn on" prompt when permission is "prompt" and card reminders are enabled (`components/dashboard/reminder-prompt.tsx:9-31`).

### 1.12 Branding, metadata, manifest
UI and metadata still say **"Vault"** everywhere: metadata title template "%s · Vault" (`app/layout.tsx:19-29`), manifest name/short_name (`app/manifest.ts:8-9`), sidebar and nav sheet header (`app-sidebar.tsx:102`, `mobile-nav.tsx:24`), page-title fallback (`page-title.tsx:12`), "Add to Vault" (`quick-add-menu.tsx:51, 71`), "Search your vault" (`command-search.tsx:88`), error pages, install toasts, `appInfo.name` (`lib/settings-sections.ts:7`). G0 requires "RomOS" (`docs/redesign/README.md`, Product name). Manifest: portrait-primary, standalone, dark background/theme `#0b0d12` regardless of theme (`app/manifest.ts:13-16`).

### 1.13 Keyboard shortcuts and gestures (domain + shell)

| Input | Effect | Source |
|---|---|---|
| ⌘K / Ctrl+K | Toggle search | `command-search.tsx:51-60` |
| ⌘B / Ctrl+B | Toggle sidebar (also fires below 1024 px where the sidebar is hidden) | `app-sidebar.tsx:47-56` |
| Tab to "Skip to content" | Jump to main | `app/(app)/layout.tsx:28-33` |
| ← → Home End on a carousel | Previous/next/first/last card or account | `selectable-strip.tsx:195-206` |
| Enter in a form text field (phone drawer only) | Move to next field instead of submitting | `form-overlay.tsx:84-96, 148` |
| Enter in a balance field | Commit (Quick update: commit and focus next) | `balance-input.tsx:99-104`, `quick-update-view.tsx:25-30` |
| Escape in a balance field | Cancel edit, restore | `balance-input.tsx:104-108` |
| Swipe / scroll-snap on carousels (touch), mouse drag with fling, horizontal wheel | Select nearest card; settles after 150 ms | `selectable-strip.tsx:143-193` |
| Swipe down on bottom drawers | Dismiss (blocked while a form has unsaved changes) | `form-overlay.tsx:142` (`dismissible={!guarded}`) |
| Android back | See 1.11 | |
| Long-press | **None found** in this domain (grep for long-press/contextmenu returned nothing relevant) | – |

### 1.14 Shared kit inventory and consistency
`components/ui/**` (shadcn, radix-nova). Usage count = number of files outside `components/ui` importing it (grep):
button 126 · input 34 · skeleton 27 · switch 16 · select 15 · dropdown-menu 13 · accordion 10 · badge 10 · label 7 · drawer 6 · textarea 5 · toggle-group 5 · dialog 3 · tooltip 3 · alert-dialog 2 · avatar 2 · sheet 2 · calendar 1 · command 1 · popover 1 · progress 1 · slider 1 · sonner 1 · **unused: card, input-group, separator, tabs, toggle**.

`components/common/**` (project patterns), usage count:
form-field 37 · confirm-delete-dialog 20 · form-overlay 20 · detail-accordion 14 · empty-state 14 · money-input 9 · date-picker 8 · detail-overlay 8 · copy-field 6 · custom-fields-editor 6 · selectable-strip 6 · formatted-input 4 · masked-value 4 · secret-input 3 · picker-overlay 2 · card-number-input 1 · time-picker 1.

Patterns and where they are (in)consistent:
- **FormOverlay** (`form-overlay.tsx`): dialog (md+) / bottom drawer (phone); header, scrollable body, sticky footer Cancel + Submit; unsaved-changes guard ("Discard unsaved changes?" alert, `beforeunload`, swipe/escape/outside-click intercepted) (`:48-161`). Used by every create/edit form in this domain.
- **DetailOverlay** (side sheet md+ / drawer phone) is used by passwords, contacts, documents, notes, reminders, shares, vehicles (grep). **Money, bank accounts, debit and credit cards do not use it**; they show the detail inline under a carousel (`SelectableStrip`). Two different "open an item" models exist in the app.
- **Sensitive values** have four implementations: `MaskedValue`, `SecretField` (credit only), `CvvValue`, `SecretInput` (forms). They differ in privacy behaviour and mask format (1.8).
- **Show/hide amounts** is re-implemented per page with different controls: icon button (Money, Quick update, Credit cards, Home bills), text button "Show balances / Hide balances" (Bank accounts, `bank-accounts-view.tsx:193-200`).
- **Copy**: `useCopy`/`copyText` everywhere; success toast "Copied <label> — Clipboard clears in 30s", clipboard cleared after 30 s if unchanged (`lib/use-copy.ts:12, 63-127`).
- **Delete**: `ConfirmDeleteDialog` + undo toast, consistently, except bill removal (no confirm) (`use-bill-actions.tsx:234-238`).
- **EmptyState** (`empty-state.tsx`): dashed panel, decorative stacked tiles, gradient icon, title, text, actions.
- `UtilizationMeter` (20-segment meter) is used only on Money (`credit-utilization.tsx:346`); credit card pages use `Progress` (`card-usage.tsx:343-351`) for the same idea.

### 1.15 Theme tokens (`app/globals.css`, 429 lines)
- shadcn semantic colours plus `subtle`, `success`, `warning`, `info`, `urgent`, `hero-from/to/foreground` (gradient used by FAB and empty-state icon) (`:7-53`).
- Category tints `cat-identity/vehicle/bank/card/password/contact/document/note/bill/medical/insurance` (`:71-81`); document and ID-card colours (`:82-100`); bank brand colours `bank-*` and card faces `face-hdfc/sbi/icici/axis/kotak/other/moss/teal/plum/olive`, `face-foreground`, `face-chip` (`:101-118`).
- `text-metric` type token, `ease-out-quart`, `shadow-card/popover`, radius scale (`:50-67, 119-124`).
- Utilities: `list-in` (staggered 220 ms list entrance), `press` (scale 0.98 on active), `card-scroll` (scroll-driven) (`:378-409`). Global reduced-motion override disables animations (`:419-428`). Standalone PWA disables overscroll and nav text selection (`:348-356`).

---

## 2. Navigation model

### 2.1 Entry points per module (this domain)

| Module | Sidebar (lg) | Nav sheet (phone More / tablet menu) | Phone tab | Home | Search | Quick add | Other links in |
|---|---|---|---|---|---|---|---|
| Home `/` | Home | Home | Home | – | Go to | – | Brand link, error/not-found buttons, Android back fallback |
| Money `/money` | Money | Money | – | Category tile; "Balance" KPI | Go to; "Add wallet or investment" | Wallet or investment (More section) | `/investments-wallets` redirect (`app/(app)/investments-wallets/page.tsx:3-6`); Quick update back/Done |
| Quick update `/money/update` | – | – | – | – | – | – | Only the "Quick update" button on Money (`money-overview-view.tsx:104-111`) |
| Bank accounts `/bank-accounts` | Bank Accounts | Bank Accounts | – | Category tile | Items, Go to, Add | Bank account (More) | Debit card "Linked account", credit card "Autopay from", Money row menu "Open account", contact usage links, related items, debit form "Add a bank account" |
| Debit cards `/debit-cards` | Debit Cards | Debit Cards | Cards (via Credit → switch) | Category tile | Items, Go to, Add | Debit card (More) | Card kind switch, bank "Linked cards", bank "Add debit card" (`?new=1&account=`), related items |
| Credit cards `/credit-cards` | Credit Cards | Credit Cards | Cards | Category tile; bill cards | Items, Go to, Add | Credit card (main) | Card kind switch, bank "Linked cards", Money row "Open card", "Add your card limits" link (`credit-utilization.tsx:336`), reminder notification tap |
| Settings | footer | footer | – | Security KPI goes to a security tip/`/settings/security` | Go to | – | Account menu |

### 2.2 Tap counts from a cold start (phone, from Home)
- Money: More → Money = **2**; or Balance KPI = **1**; or Categories tile = **1** (tile grid is on Home below KPIs on phones) (`category-list.tsx:17-36`, `dashboard-view.tsx:195`).
- Bank accounts: More → Bank Accounts = 2; Categories tile = 1.
- Credit cards: Cards tab = 1. Debit cards: Cards tab → "Debit" = 2; Categories tile = 1.
- Desktop: every module is 1 click in the sidebar.

### 2.3 Home structure that acts as navigation
`components/dashboard/category-list.tsx`: phones/tablets show a 4-column (md: 6) icon tile grid of all 11 module items (everything except Home and Settings); desktop shows the same items as grouped lists with counts in a right column (`:17-63`). This duplicates the sidebar on desktop.

---

## 3. Home (`/`, `components/dashboard/dashboard-view.tsx`)

Purpose: overview and launcher. Objects: credit card bills, bill/date reminders, KPIs, recent items, module categories.

| Element | Content and behaviour | Source |
|---|---|---|
| KPI strip (3 cells, all links) | **Bills due**: count = open card bills (any date) + non-card bill reminders due within 7 days; note "N overdue" / "N due soon" (card bills under 3 days) / "None urgent" / "All clear"; links to `#home-bills` or `#home-dates`. **Security score**: score + label; links to first tip or `/settings/security`. **Balance**: `max(0, floor(net/total×100))%` with note "After dues" / "Dues are more" / "Add balances"; links to `/money`. No rupee amount anywhere on Home | `dashboard-view.tsx:134-170`, `home-kpis.tsx`, `lib/money.ts:157-159` |
| Credit card bills (only if ≥1 credit card) | Grid of `BillCard` (1 col phone, 2 col md+), first 4 then "Show all N"/"Show fewer"; "No card bills to pay" when none; eye toggle only if a bill has a recorded statement; Reminder prompt under it | `dashboard-view.tsx:198-204`, `components/credit-cards/bill-list.tsx:19-69` |
| BillCard | Bank monogram, card nickname (whole card is a link to `/credit-cards?id=`), `•• 1234`, pill "N days left / Due today / N days overdue / Check autopay / No due date" (warning border under 3 days, red when overdue and not autopay). Amount (masked per eye) or "No amount yet"; "Due 25 Dec" / "Autopay 25 Dec" / "Previous bill not paid" / "Due date not added". Action: **Mark paid** (statement recorded) or **Add bill** (no statement) | `bill-card.tsx:106-172`, `lib/card-bills.ts:419-429` |
| Bills & dates | Up to 3 reminders overdue or due in 7 days, "Show all N" to Bills & Dates; rows link to the reminder | `due-reminders-card.tsx:228-268` |
| Recent activity | 6 most recent items (added/updated/opened) across linkable collections (holdings excluded), relative time with full timestamp tooltip | `recent-list.tsx`, `lib/selectors.ts:169-197` |
| Categories | See 2.3 | |
| Empty vault | "Nothing stored yet — Add your first document, card or password to see it here." + "Add item" (Quick add) + Categories | `dashboard-view.tsx:174-188` |
| Loading | KPI + categories + two bill skeletons | `app/(app)/(dashboard)/loading.tsx` |
| Overlays | Bill form (Add/Edit bill) from bill cards; undo toasts | `dashboard-view.tsx:211`, `use-bill-actions.tsx` |

Layout: phone stacks KPIs → categories grid → bills → dates → recent. Desktop: two columns, categories list on the right spanning rows (`dashboard-view.tsx:194-209`).
With sample data, every credit card bill shows "No amount yet" + "Add bill" because no statements exist and the expected-cycle logic creates an amount-less bill (`lib/card-bills.ts:313-322, 353-367`; sample `lib/sample-data.ts:244-264`) **(inferred)**.

---

## 4. Money

### 4.1 Money overview (`/money`, `components/money/money-overview-view.tsx`)
Purpose: net worth snapshot and balance maintenance for bank accounts, wallets, cash, investments and credit-card dues.

- **Hero card** (`:61-117`): headline "Left after paying your cards" = net (if any credit card exists) or "You have" = total; 30–36 px amount; eye toggle (local). With cards, a breakdown: "You have" total and "You owe on cards − outstanding". "Last updated <relative>" = newest update of any entry. Actions: **Quick update** (primary, only if ≥1 entry) → `/money/update`; **Add** (opens add form with all kinds, bank first).
- **Bank SMS status row** (Android only; see 4.6) (`:119`).
- **What you have**: four sections (Bank accounts, Wallets, Cash, Investments), 2-column grid on lg (`:121-126`). **What you owe**: credit utilization summary + "You owe on cards" section (`:128-136`).
- **Section** (`money-section.tsx`): icon, title, section total (masked per eye), "+" add button (opens the add form preset to that section's kinds; hidden on Cash once cash exists). Empty text per section: "No bank accounts yet." etc. (`money-overview-view.tsx:18-24`).
- **Row** (`money-row.tsx:240-291`): tap row = **inline edit** of the amount (BalanceInput + a check button); shows title, meta (subtitle or "₹X invested"/"₹X available"), amount, relative "updated" time. Row menu "⋯": holdings → Edit, Delete; bank → "Open account"; credit card → "Open card" (links with `?id=`).
- **Credit utilization** (`credit-utilization.tsx`): hidden with no cards; "Add your card limits to see how much credit you're using." when no limits; else 20-segment meter, "N% of your credit used. ₹A available of ₹L.", tone hint (<30% good, ≥30% warning, ≥60% high), "N cards without a limit not counted" (`lib/credit-cards.ts:140-178`).
- **Totals** (`lib/money.ts:124-155`): "You have" = bank balances + wallets + cash + mutual funds + stocks (current value). Net = total − card outstanding. Accounts with no balance count as 0.
- States: no overall empty state (each section shows its empty text; the hero shows ₹0 and only "Add") **(inferred)**; loading skeleton `app/(app)/money/loading.tsx`; amounts masked by default when privacy on.
- URL: `?new=1` opens the add form with kinds ordered wallet-first (`use-money-editor.tsx:24-26, 41-48`); param removed on close.
- Phone vs desktop: single column on phone, 2-col section grid on lg; FAB opens `/money?new=1`; hero "Add" duplicates it.

### 4.2 Add / edit money item (`components/money/money-item-form.tsx`)
FormOverlay titled "Add money" / "Add <kind>" / "Edit <kind>"; submit "Save".
- Type toggle (2-col grid) shown when adding with more than one kind: Bank account, Wallet, Cash (only if no cash yet), Mutual fund, Stock, Credit card (`lib/money.ts:63-72`, `money-item-form.tsx:278-306`).
- Fields by type:
  - Bank account: Bank (required select), Bank name (if Other, required), Nickname (optional, max 40), Current balance (required). Creates a bank account with type forced to "Savings", empty holder, number, IFSC, branch (`:218-235`).
  - Credit card: Bank (required), Card name (required), Amount you owe (required), Total credit limit (optional). Creates a card with empty number/expiry/CVV, contactless false, holder "" (`:236-257`).
  - Wallet / Mutual fund / Stock: Name (required, max 60), amount, Invested amount (investments only).
  - Cash: amount only; single record with fixed id `cash` (`lib/money.ts:60`).
- Editing a holding shows its balance history (always unmasked) (`:382-389`). Bank accounts and cards cannot be edited from Money (row menu opens their module instead).
- Toasts: "Bank account added", "<card> added", "<name> added/saved" + success haptic (`use-money-editor.tsx:50-64`).

### 4.3 Delete holding
Row menu → Delete → confirm "Delete <name>? — It will be removed from your total. You can undo right after deleting." → toast "<name> deleted" + Undo (`use-money-editor.tsx:86-105`). Bank accounts/cards can't be deleted from Money.

### 4.4 Quick update (`/money/update`, `components/money/quick-update-view.tsx`)
Purpose: update many balances in one pass.
- Header: back arrow (replace-navigates to `/money`), "Quick update — Type the latest amounts. Each one saves as you move on.", eye toggle (`:34-53`). The top-bar title still says "Money".
- One card per non-empty category (bank, wallets, cash, investments, cards); a virtual "Cash" row appears if no cash exists (`:21-23`).
- Row (`quick-update-row.tsx`): label, status line ("Updated <relative>" → "✓ Saved" → strikethrough old amount + undo icon, tap to restore), right-aligned amount field. When amounts are hidden, fields are empty with "••••••" placeholder and reveal the value on focus (`balance-input.tsx:121-122, 78-83`). Enter = save and jump to next field (`enterKeyHint="next"`). Saves on blur and on tab-hide/unmount (`balance-input.tsx:56-70`).
- Footer actions: **Add**, **Move money** (only if a positive-balance source exists) (`:74-85`).
- Sticky total bar: "Total money" amount + "₹X after cards", **Done** → `/money` (`:87-105`). Sticks above the phone tab bar.
- FAB hidden on this route (`bottom-tab-bar.tsx:48`). No per-row toast (unlike other editors).

### 4.5 Move money (`components/money/move-money-form.tsx`)
FormOverlay "Move money — Both balances change. Your total stays the same." Fields: From (accounts/wallets/cash/investments with balance > 0), To (same list minus From, plus virtual Cash), Amount. Errors: "Choose where the money comes from/goes", "Enter an amount above 0", "<source> doesn't have that much" (`:219-237`). Result toast "Moved from A to B" + Undo; undo refuses with "Can't undo — A balance has changed since then." if either balance changed meanwhile (`use-money-editor.tsx:66-84`, `use-update-balance.ts:246-252`). **Credit cards are excluded** as source or target (`lib/money.ts:161-171`), so "paid my card from my bank account" can't be recorded as a move.

### 4.6 Bank SMS balance sync (Android native only)
- Provider runs only when `isNativeAndroid()` (`components/money/sms-sync-provider.tsx:35-38`). Runs when the vault is ready and on every return to the app (throttled to 1/min), after pulling remote changes (max 8 s wait) (`:57-111`, `lib/sms/config.ts`).
- First sync reads 30 days of SMS; later syncs overlap by 1 h; dedupes by fingerprint (`lib/sms/config.ts`, `lib/sms/sync.ts:31-52`).
- A message updates an item only if issuer matches and the **last digits (≥3) of the account or card number** match exactly one item; debit-card messages update the linked bank account (`lib/sms/match.ts:12-29`). Items saved without numbers (e.g. created via the Money form) never match.
- Reconciliation derives balances from the latest stated balance and later debits/credits, and writes through `withBankBalance` / `withOutstanding`, so changes enter balance history like manual edits (`lib/sms/reconcile.ts:31-70`). Available credit from SMS is also written (`:41-55`).
- UI: only a status row on Money (`sms-sync-status.tsx`): "Bank SMS" + permission prompt ("Update balances automatically. Messages stay on this phone and OTPs are skipped." + Turn on), denied ("SMS access is off. Turn it on in Android settings." + Settings), running ("Checking new messages…"), done ("<date time> · N messages, N balance updates" + refresh icon), error text (`:153-189`). No list of what changed, no per-item source marker, no undo, no toast.

### 4.7 `/investments-wallets`
Legacy route: server redirect to `/money` (or `/money?new=1`) (`app/(app)/investments-wallets/page.tsx`). No UI.

---

## 5. Bank accounts (`/bank-accounts`, `components/bank-accounts/bank-accounts-view.tsx`)

Purpose: store account identifiers, balances and linked cards.
- **Header** (`:183-206`): "Your accounts", "N accounts · Total ₹X" (masked per toggle), "Show balances / Hide balances" text button, desktop-only "Add account" button (sr-only label below sm).
- **Carousel** (`bank-account-carousel.tsx`, `bank-account-card.tsx`): 192 px bank-coloured tiles: bank initials, bank name, "nickname · type", "Primary" chip, `•••• •••• 1234` or "Number not added", "Current balance" (masked per toggle; "Not added"), "N cards" (debit + autopay credit). Selected tile outlined; others scaled 95%, 80% opacity. Dots + "n of N"; prev/next buttons on md+ (`selectable-strip.tsx:257-295`). Initial selection: `?id=` → primary → first (`bank-accounts-view.tsx:70-71`).
- **Detail panel** (`bank-account-details.tsx`), below the carousel:
  - Header: bank initials tile, bank name, "Primary" badge, "nickname · type", kebab menu: Make primary (if not primary), Delete account (`:108-153`).
  - **Current balance**: tap-to-edit `EditableBalance` (input + check button; toast "<name> updated" + Undo); "Updated <date time>" or "Tap to update any time" (`components/money/editable-balance.tsx`).
  - Actions: **Copy** (copies holder, full account number, IFSC, bank, branch, type), **Share** (native share sheet, else copy), **Edit** (`:157-170`, `bank-accounts-view.tsx:27-38, 85-92`).
  - Fields: Account number (`MaskedValue`, follows privacy, reveal + copy), IFSC (copy), Account holder (copy), UPI ID (copy, only if set) (`:176-190`).
  - **Linked cards**: debit cards and autopay credit cards, each a link to its card page; "Add debit card" → `/debit-cards?new=1&account=<id>`; "No cards linked to this account yet." (`:193-232`).
  - Footer note "Encrypted in your vault" (`:235-238`).
  - **Related items** (link/unlink to documents, notes etc.; implicit card links hidden) (`:241-246`).
  - Accordion: Balance history (if any; masked per toggle), Branch (branch, address, MICR, SWIFT — all copyable), Account info (customer ID label per bank e.g. "CIF number", nominee, opened on, registered mobile/email as links to Emails & Mobile), Custom fields (copyable) (`:248-280`).
- **Not shown anywhere:** `jointHolder` (in the type and search, `lib/types.ts:246`, `vault-search.ts:116`).
- **Empty**: "No bank accounts yet — Add a bank and its balance to start. Number, IFSC and branch can come later, masked until you need them." + "Add bank account" (`:171-181`).
- **Make primary**: saves all accounts, toast "<bank> is now your primary account" (no undo) (`:94-100`).
- **Delete**: confirm "Delete <bank> account?" explaining that its debit cards are deleted too (named), autopay is turned off on named credit cards, links are removed, and undo is available; toast "<bank> account deleted" (+ "N debit cards deleted with it") + Undo (`:111-167`). Cascade is in the store (`lib/vault-store-core.ts:213-218`).
- **Add/Edit form** (`bank-account-form.tsx`), FormOverlay "Add bank account — The bank and its balance are enough to start…" / "Edit bank account":
  - Always visible: Bank (required select with monograms), Bank name (if Other, required), Nickname, Account type (Savings/Salary/Current/NRE/NRO; default Savings), Current balance, Account holder (defaults to profile name; personal-detail suggestions), Account number (digits, plain text), IFSC (uppercased; warning if prefix doesn't match the bank, e.g. "This isn't a HDFC Bank IFSC (those start with HDFC)…") (`:180-282`).
  - "More details — Branch, UPI, nominee" accordion: Customer ID (bank-specific label), Branch, MICR, Branch address, SWIFT/BIC, UPI ID (placeholder uses the bank's UPI handle), Nominee, Opened on (date picker, not future), Registered mobile / email (selects from Emails & Mobile contacts with suggestions), Custom fields (`:284-390`).
  - Validation on blur and submit; first error focused; accordion auto-opens for hidden errors (`:120-149`). Balance changes go into history (`lib/balances.ts:196-200`). First account becomes primary automatically (`bank-accounts-view.tsx:104`).
  - Toast "Bank account added/saved" + success haptic.
- URL: `?id=<id>` selects; `?new=1` opens the add form (param removed on close) (`app/(app)/bank-accounts/page.tsx`, `bank-accounts-view.tsx:66-68`).
- Loading: `app/(app)/bank-accounts/loading.tsx`.
- Phone vs desktop: carousel cards are centred and 78vw wide on phones, left-aligned 20rem on md+; detail fields 1 column, 2 columns (fields | linked cards) on lg (`bank-account-details.tsx:174`); action buttons 3-col grid on phones.

---

## 6. Debit cards (`/debit-cards`, `components/debit-cards/debit-cards-view.tsx`)

- **Card kind switch** "Credit | Debit" (segmented links) at top (`components/cards/card-kind-switch.tsx`).
- **Header**: "Your debit cards", "N cards · N expire soon · N expired / all valid", desktop-only "Add card" (`:164-176`).
- **Carousel** of `PaymentCard` faces (bank colour, bank name, "tier · Debit", contactless icon, chip, `•••• •••• •••• 1234`, cardholder = linked account holder or owner name, "Valid thru", network mark) with caption: name + either expiry status or linked account (`:178-206`, `components/cards/payment-card.tsx`).
- **Detail panel** (`debit-card-details.tsx`):
  - Name + expiry badge (expired/expires soon).
  - Card number (`MaskedValue`: follows privacy, eye + copy), **Expiry (copy)**, CVV (`CvvValue`, always masked, eye + copy) (`:279-289`).
  - Linked account row → `/bank-accounts?id=` or "Linked account was removed" (`:291-307`).
  - Actions (`CardActions`): Copy summary (bank, last four, expiry, name), Edit, "⋯" → Share summary, Delete card (`components/cards/card-actions.tsx`).
  - Accordion: Card type (network, tier, contactless), Daily limits (ATM, shopping/online; only if set), Custom fields. Related items (`:313-345`).
- **Empty**: switch + "No debit cards yet — Add a debit card and link it to its bank account. Numbers stay masked until you reveal them." + "Add card" (`:141-158`).
- **Delete**: confirm "Delete <name>? — The <bank> card ending 1234 will be removed from your vault. Its bank account isn't affected." → toast "Card deleted — <name>" + Undo (re-selects the card) (`:89-137`).
- **Add/Edit form** (`debit-card-form.tsx`), FormOverlay "Add debit card — Link it to an account and add the details printed on the card." / "Edit <name>":
  - Live card preview (revealed while adding) (`:172`); **Scan card** (adding only); Linked account (required; or an inline "Add a bank account first" link when none exist; pre-selected from `?account=` or if only one account); Card number (**required**); Expiry (**required**); Nickname.
  - "More details — CVV, network, limits": CVV (masked input, length by network), Network (**required**, auto-detected from number; toggle Visa/Mastercard/RuPay/Amex), Card type (datalist), Contactless (default off), ATM limit/day, Shopping limit/day (0 rejected: "Leave it empty if there's no limit"), Custom fields (`:219-298`).
  - Toast "Card added/saved" + success haptic.
- URL: `?id=`, `?new=1`, `?account=<bank id>` (preselect account) (`app/(app)/debit-cards/page.tsx`).

---

## 7. Credit cards and bills (`/credit-cards`, `components/credit-cards/credit-cards-view.tsx`)

- **Top row**: card kind switch + desktop-only "Add card" (`:152-160`).
- **Summary card** (`:162-207`): "Owed across N cards" total (local eye toggle), "Available ₹A of ₹L" ("of …" hidden below 640 px; "No limits added"), "Payments": "N overdue" (red) / "Next due <date>" / "All paid up" (green) / "Nothing due".
- **Carousel** (`credit-card-carousel.tsx`): `PaymentCard` faces ("tier · Credit"); caption nickname + bill status ("Overdue", "Due 25 Dec", "Bill generated", "Paid 3 Dec", autopay icon) (`:249-285`).
- **Detail panel** (`credit-card-details.tsx`):
  - **Usage** (`card-usage.tsx`): "Owed on <card>", "% used" (tone), tap the amount to edit inline (BalanceInput + check button; toast + Undo), "of ₹limit", progress bar, "₹A available of ₹L", "Updated <date time>" / "Tap the amount to update it".
  - **Card details**: Card number (`SecretField`: always masked, reveal also reveals carousel face, copy; expiry badge if not valid), actions Copy summary / Edit / ⋯ (Share summary, Delete card), CVV (always masked, reveal, copy) (`:64-92`). **Expiry has no copy field** (only on the card face and in the summary text).
  - **Bills** section: one row per bill from `getCardBills` (`lib/card-bills.ts:382-390`): label "Bill to pay"/"Bill", amount or "Amount not added", status ("Due in 5 days · 25 Dec", "Overdue by N days", "Autopay tomorrow", "Paid 3 Dec", "Nothing to pay", "Bill dates not added", "No bill yet"), detail ("Bill generated 5 Dec" / "Bill expected 5 Dec" / "Next bill 5 Jan"), "5 Nov bill not paid" carry-over. Actions: **Mark paid** (open recorded statement), **Clear amount owed** (idle state with outstanding > 0), **Edit bill** / **Add bill** (`:94-145`).
  - "More details" accordion: Billing (statement day "5th · next 5 Jan", payment due "25th of the month", minimum due, autopay off / "From <account>" link / "On · account not set"), Bill history (each statement clickable to edit; paid/unpaid/nothing to pay; amount), Balance history, Benefits (rewards, annual fee "Lifetime free"), Card type and holder (holder copyable; network, tier, contactless), Custom fields, Notes (`:147-256`). Related items (`:258-263`).
- **Empty**: switch + "No credit cards yet — Add a card with just its name and what you owe. Available credit is worked out for you." + "Add credit card" (`:130-147`).
- **Delete**: confirm "Delete <card>? — The <bank> credit card ending 1234 and its details will be removed from your vault. Your actual card isn't affected." → toast + Undo (`:100-127`).
- **Add/Edit form** (`credit-card-form-sheet.tsx`), FormOverlay "Add credit card — The bank is enough to start. Add the rest any time." / "Edit <card>":
  - Scan card (adding only); Issuing bank (**only required field**); Bank name (Other); Nickname (default "<bank> credit card"); Total credit limit; Amount you owe; Bill date (day 1–31 select); Payment due day ("Add both days to get payment reminders"); warning if outstanding > limit or minimum > owed (`:286-371`, `lib/credit-cards.ts:229-239`).
  - Accordion sections: Card details (number, expiry, cardholder name with suggestions, CVV, network, card type, contactless default on), Billing (minimum due, autopay switch, "Pay from" account select), Benefits (rewards, annual fee), Custom fields & notes. Section header shows "Needs attention" on errors; sections auto-open on submit errors (`:373-555, 238-252`).
  - Changing the due day re-dates an open statement that followed the old cycle (`lib/card-bills.ts:504-513`, `credit-cards-view.tsx:93`).
  - Toast "<card> added/saved" + success haptic.
- **Bill form** (`bill-form.tsx`), FormOverlay "Add bill / Edit bill — <card>", submit "Save bill": Bill amount (required; "Enter 0 if there's nothing to pay"), Bill date (not future; prefilled from statement day), Payment due date (prefilled from due day; must be after bill date), quick chips Tomorrow / Next week / End of month, "Already paid — Reminders stop for this bill" switch, warnings "This updates the bill from 5 Nov." and "The 5 Nov bill isn't marked paid. Include any unpaid balance in this bill's amount.", "Remove this bill" (edit only; **no confirm**) (`:132-187`).
- **Bill actions** (`use-bill-actions.tsx`): Mark paid → marks this and older open statements paid, reduces outstanding by the statement amount (if outstanding ≥ amount), settles to 0 when outstanding reaches 0; Clear amount owed → outstanding 0; Save bill → may raise outstanding to the bill amount if the balance is stale (`lib/card-bills.ts:462-502`, `lib/balances.ts:202-211`). Every action: success haptic + toast with **Undo** that restores the whole card snapshot (`:203-207`). No confirmation for Mark paid or Remove bill.
- Bill tones and thresholds: urgent ≤3 days, soon ≤14 days (`lib/format.ts:112-113`, `lib/card-bills.ts:324-327`); Home pill warning <3 days (`lib/card-bills.ts:415-422`).
- URL: `?id=`, `?new=1`. Reminder notifications deep-link here.

## 8. Card scanner (`components/cards/card-scanner*.tsx`, `use-card-scan.ts`)
Available only when adding a debit or credit card (`credit-card-form-sheet.tsx:286`, `debit-card-form.tsx:174`).
- "Scan card" button → inline panel inside the form: rear camera preview with a frame, detected-text boxes, optional flashlight toggle (if supported) (`card-scanner-panel.tsx:79-115`).
- Steps list: Camera → Scanner (download %) → Card number (masked) → Expiry; messages for each phase and hints (too dark, glare, blurry) (`:21-37, 55-68`). "Read on this device. The picture is never saved or uploaded." (`:147-150`).
- Buttons: Cancel scan / Enter manually (on failure), Try again (on failure), "Use number only" while reading expiry (`:154-168`). Failures: camera blocked, no camera, scanner failed (`:28-30`).
- Result fills number, network, expiry, and (credit only) holder, bank, tier if empty; toast "Card scanned — Check the details before saving." or "Card number scanned — Add the expiry…" (`card-scanner.tsx:220-226`, `credit-card-form-sheet.tsx:212-223`).
- Panel is marked `data-vaul-no-drag` so the drawer doesn't move while scanning (`card-scanner-panel.tsx:76`).

---

## 9. URL parameters and anchors (domain)

| URL | Effect | Source |
|---|---|---|
| `/money?new=1` | Opens add form (wallet first); cleared on close | `app/(app)/money/page.tsx:6-8`, `use-money-editor.tsx:41-48` |
| `/investments-wallets[?new=1]` | Redirects to `/money[?new=1]` | `app/(app)/investments-wallets/page.tsx` |
| `/bank-accounts?id=X` / `?new=1` | Select account / open add form | `app/(app)/bank-accounts/page.tsx` |
| `/debit-cards?id=X` / `?new=1` / `&account=Y` | Select / add / preselect linked account | `app/(app)/debit-cards/page.tsx` |
| `/credit-cards?id=X` / `?new=1` | Select / add | `app/(app)/credit-cards/page.tsx` |
| `/#home-bills`, `/#home-dates` | KPI anchors on Home | `dashboard-view.tsx:153, 199`; `due-reminders-card.tsx:236` |
| `#bank`, `#wallets`, `#cash`, `#investments`, `#cards` | Section ids on Money; **nothing links to them** (grep) | `money-section.tsx:164` |
| Unknown `?id=` | Silently falls back to primary/first item | `credit-cards-view.tsx:62`, `bank-accounts-view.tsx:71`, `debit-cards-view.tsx:64` |
| `?id=` after swiping | URL is not updated when the selection changes **(inferred: reload returns to the original item)** | same |

## 10. Toasts, undo and haptics (domain)

| Event | Toast | Undo | Haptic |
|---|---|---|---|
| Copy any value | "Copied <label> — Clipboard clears in 30s" / "Couldn't copy …" | – | – |
| Inline balance update (Money row, bank balance, card owed) | "<name> updated" | ✓ (refuses if changed since) | – |
| Quick update row | none (inline "Saved", strikethrough undo) | inline | – |
| Move money | "Moved from A to B" | ✓ (refuses if changed since) | success |
| Add/save holding, bank, debit, credit card | "… added/saved" | – | success |
| Delete holding/bank/debit/credit | "… deleted" (+ cascaded cards) | ✓ | – |
| Make primary | "<bank> is now your primary account" | – | – |
| Mark paid / clear owed / save bill / remove bill | "<card> marked as paid" / "amount owed cleared" / "bill saved" / "bill removed" | ✓ (whole card) | success |
| Privacy toggle | "Sensitive values shown/hidden" | – | – |
| Scan | "Card scanned…" | – | – |
| Reminder prompt | "Payment reminders are on" / "Reminders are off…" | – | – |

---

## 11. Top tasks

**T1 · Check how much money I have (phone).**
Steps: Home shows only a percentage ("Balance 87% · After dues"), so: tap Balance KPI or Categories → Money (1) → read hero. If privacy is on (default), amounts are masked → tap eye (2). With any credit card, the big number is net "Left after paying your cards"; the gross total is the smaller "You have" row.
Desktop: sidebar Money (1) + eye (2).
Friction: no rupee figure on Home (`dashboard-view.tsx:163-169`); the eye state is per page and resets on navigation (`use-show-amounts.ts`), so each money screen needs its own reveal; investments (market value) are summed into "You have" with cash (`lib/money.ts:132-141`); Money isn't a phone tab.

**T2 · Update a bank balance.**
Paths: (a) Money row: More → Money (2) → tap row (3) → type → Enter. (b) Quick update: Money (2) → Quick update (3) → tap field (4) → type → Enter → Done (5). (c) Bank accounts: More → Bank Accounts (2) → swipe to the account → tap balance (3) → type → blur/Enter. (d) Automatic via SMS on Android (no taps, no feedback beyond the status row).
Friction: three editors with different feedback (toast vs inline "Saved"); the check button beside the inline editors has no handler and works only because tapping it blurs the field (`money-row.tsx:234`, `editable-balance.tsx:171`, `card-usage.tsx:320`); Escape discards silently; undo lasts 4 s; when amounts are hidden the field is blank until focus; an SMS sync may later override a manual value **(inferred, based on `lib/sms/reconcile.ts:24-38`)**.

**T3 · See which card bill is due and mark it paid.**
Steps when a statement is recorded: Home → "Credit card bills" → Mark paid (1). Undo toast.
Steps when no statement is recorded (all sample cards; any card with only statement/due days): bill shows "No amount yet" → Add bill (1) → amount (type), dates prefilled → toggle "Already paid" (2) → Save bill (3). On the card page the same bill offers only "Add bill"; "Clear amount owed" appears only in the idle state.
Failure modes: marking paid never reduces any bank balance and Move money can't target a card (`lib/money.ts:161-171`), so net worth is wrong until the bank balance is updated separately; adding a new bill with "Already paid" leaves outstanding unchanged (`use-bill-actions.tsx:223-232`) **(inferred; may or may not be intended)**; urgency wording differs between Home (warning under 3 days) and the card page ("soon" up to 14 days); non-card bills are in a different module (Bills & Dates) with a different "Bill" quick-add.

**T4 · Copy a card number at checkout (phone).**
Credit: Cards tab (1) → swipe to the card (k swipes) → scroll past usage → Copy card number (2) → switch to the shop → back → expiry: no copy button; read it from the face or reveal → CVV copy (3).
Debit: Cards tab (1) → Debit (2) → swipe → copy number (3) → copy expiry (4) → copy CVV (5).
Search path: search (1) → type bank or last four → result (2) → copy (3).
Friction: credit and debit card numbers behave differently (credit always masked; debit plain when privacy is off); expiry copy only on debit; each copy replaces the previous clipboard and clears after 30 s; swiping through many cards with no list or filter; the selected card isn't remembered across visits.

**T5 · Find any item via search.**
Steps: search (1) → type → result (2) → lands on the module with the item selected.
Friction: wallets, cash and investments are not searchable; amounts can't be searched; only the last four digits of card and account numbers match; on phones the module page then needs scrolling to reach the field.

**T6 · Add a credit card quickly.**
Steps: on Credit cards page FAB (1) or Quick add → Credit card (2) → Issuing bank (select, 2 taps) → Add card. With scanning: Scan card → hold card → fields fill → Add card.
Friction: two creation paths (Money form vs card form) with different fields and defaults (contactless, holder); the Money path can't capture number, dates or limit.

**T7 · Record a cash withdrawal / transfer between accounts.**
Steps: More → Money (2) → Quick update (3) → Move money (4) → From (2 taps) → To (2 taps) → amount → Move (≈9 taps). Not available from the Money overview or bank pages.

**T8 · Share bank details (account number + IFSC) with someone.**
Steps: More → Bank Accounts (2) → swipe to account → Share (3) → share sheet. Copy is 3 taps. The text includes the full account number, holder, IFSC, bank, branch and type (`bank-accounts-view.tsx:27-38`); UPI ID is not included.

---

## 12. Usability problems

Severity: critical = blocks a core task or risks data/trust; major = significant friction or error risk in a top task; minor = polish or occasional friction. Heuristics: Nielsen (N1 visibility of status, N2 match with real world, N3 user control, N4 consistency and standards, N5 error prevention, N6 recognition over recall, N7 flexibility and efficiency, N8 minimalist design, N9 error recovery, N10 help), plus web-design-guidelines privacy/a11y.

| # | Problem | Evidence | Task | Sev. | Heuristic |
|---|---|---|---|---|---|
| U1 | Home has no money amount; the "Balance" KPI is an unexplained percentage (net ÷ total), clamped at 0%, shown even in privacy mode | `dashboard-view.tsx:145-169`; `lib/money.ts:157-159` | T1 | major | N2, N1 |
| U2 | Money, bank accounts and debit cards are not on the phone tab bar; "Cards" opens credit only and debit needs a second switch | `bottom-tab-bar.tsx:11-16`; `card-kind-switch.tsx` | T1, T2, T4 | major | N7 |
| U3 | Sensitive values follow four different rules: debit and account numbers obey global privacy; credit numbers and CVVs are always masked; card faces always masked; amounts use per-page toggles that reset; percentages and custom fields never masked; holding history always unmasked | §1.8 table | T1, T4 | major | N4, privacy |
| U4 | A card bill can only be "marked paid" once a statement amount is entered; expected bills offer only "Add bill"; idle cards offer "Clear amount owed" — three verbs for "I paid this card" | `bill-card.tsx:146-168`; `credit-card-details.tsx:116-139`; `lib/card-bills.ts:313-380` | T3 | major | N2, N4 |
| U5 | Paying a card is not connected to money: mark paid doesn't touch a bank balance and Move money excludes cards, so net worth stays wrong until a second manual update | `lib/money.ts:161-171`; `use-bill-actions.tsx:215-221` | T2, T3 | major | N2 |
| U6 | Two bill systems: card bills (credit cards) and bill reminders (Bills & Dates). Quick add "Bill" creates the latter; card statements have no quick add; Home merges both counts with different windows (all open card bills vs 7 days) | `lib/nav.ts:69`; `dashboard-view.tsx:134-136` | T3 | major | N4, N6 |
| U7 | Money, bank and card modules use a carousel + inline detail; every other module uses lists with detail sheets/drawers. No in-module search, sort or list view for cards/accounts; finding one of many means swiping ("n of N") | `selectable-strip.tsx`; DetailOverlay users (§1.14) | T4, T8 | major | N4, N7 |
| U8 | Search ignores wallets, cash and investments, and matches card/account numbers only by last four | `vault-search.ts:110-148`; `lib/relations.ts:59-68` | T5 | major | N7 |
| U9 | SMS sync changes balances silently: no list of updates, no source marker on a balance, no undo; items without stored numbers never match and nothing tells the user why | `sms-sync-status.tsx:153-162`; `lib/sms/match.ts:12-29`; `money-item-form.tsx:221-233` | T2 | major | N1, N3 |
| U10 | Same object, different creation paths and defaults: bank account via Money forces "Savings", empty holder; via form holder = profile name. Credit card via Money: contactless off, no holder; via form: contactless on, holder = profile. Debit requires number, expiry and network (network hidden in a collapsed section); credit requires only the bank | `money-item-form.tsx:218-257`; `credit-card-form-sheet.tsx:120-145, 150-160`; `debit-card-form.tsx:55-66, 109-127` | T6 | major | N4 |
| U11 | Credit card expiry has no copy action (debit has one) | `credit-card-details.tsx:64-92` vs `debit-card-details.tsx:284` | T4 | major | N4, N7 |
| U12 | Inline balance editors show a "Save" check button with no click handler; saving depends on blur; Escape discards without notice | `money-row.tsx:234-236`; `editable-balance.tsx:171-173`; `card-usage.tsx:320-322`; `balance-input.tsx:85-108` | T2 | minor | N1, N5 |
| U13 | Undo for balance edits, deletes and bill actions lasts only the 4 s toast; bill undo restores the whole card snapshot and could revert a concurrent SMS update **(inferred)** | `use-bill-actions.tsx:203-207`; Sonner `TOAST_LIFETIME = 4000` | T2, T3 | minor | N3, N9 |
| U14 | "Remove this bill" deletes without confirmation (all other deletes confirm) | `bill-form.tsx:180-185`; `use-bill-actions.tsx:234-238` | T3 | minor | N5, N4 |
| U15 | "Due soon" means <3 days on Home but ≤14 days on card status tones | `lib/card-bills.ts:415-422` vs `324-327`, `lib/format.ts:112-113` | T3 | minor | N4 |
| U16 | Money hero headline switches meaning: net when any card exists, total otherwise; investments mixed into "You have" | `money-overview-view.tsx:64-67`; `lib/money.ts:132-147` | T1 | minor | N2 |
| U17 | Header patterns differ per page (bank "Your accounts" + text eye button; debit "Your debit cards" + count; credit summary card; Money hero). Desktop in-page "Add" duplicates top-bar Add; Money hero "Add" duplicates the FAB | `bank-accounts-view.tsx:183-206`; `debit-cards-view.tsx:164-176`; `credit-cards-view.tsx:152-207` | – | minor | N4, N8 |
| U18 | Detail section order and delete location differ (bank: related items before accordion, delete in header menu; cards: accordion first, delete in action-row menu; holdings: row menu) | `bank-account-details.tsx:131-153, 241-280`; `card-actions.tsx:47-63` | – | minor | N4 |
| U19 | `jointHolder` exists in the data and in search but can't be seen or edited | `lib/types.ts:246`; `bank-account-form.tsx:74`; `vault-search.ts:116` | – | minor | N6 (hidden data) |
| U20 | Input `maxLength` is longer than validation allows (credit nickname 60 vs 40, tier 60 vs 40, holder 140 vs 120, rewards 160 vs 120; bank fields +20), so users can type past the limit and then get an error | `credit-card-form-sheet.tsx:152-164, 330, 402, 427, 513`; `bank-account-form.tsx:208-349` | T6 | minor | N5 |
| U21 | Branding is still "Vault" across UI, metadata and manifest (G0 says RomOS) | §1.12 | – | minor | N4 |
| U22 | `/money/update`: top-bar title "Money" plus page heading "Quick update"; top-bar Add (md+) says "Add wallet or investment" while the phone FAB is hidden; the hydration skeleton is the Money one | `page-title.tsx:12`; `bottom-tab-bar.tsx:48`; `vault-content.tsx:31` | T2 | minor | N4 |
| U23 | ⌘B hint is Mac-only text and the shortcut toggles hidden state below 1024 px | `app-sidebar.tsx:47-62` | – | minor | N4 |
| U24 | Unknown `?id=` silently shows another item; selection isn't reflected in the URL | §9 | T5 | minor | N1 |
| U25 | The debit form's "Add a bank account" link leaves an open form without the discard prompt **(inferred: client navigation bypasses the guard)** | `debit-card-form.tsx:193-199`; `form-overlay.tsx:55-76` | – | minor | N5 |
| U26 | Haptics only on some success actions (none on inline balance updates or deletes) | §1.11 | – | minor | N4 |
| U27 | Bank identity differs for "Other" banks: card faces and tiles use initials/hashed colours, `BankMark` (bill cards, selects) shows a generic monogram | `bank-mark.tsx:238-243` vs `lib/banks.ts:96-114` | – | minor | N4 |
| U28 | Credit summary hides "of ₹limit" below 640 px; per-card limit shows elsewhere | `credit-cards-view.tsx:190` | T1 | minor | N1 |
| U29 | Home duplicates navigation: an 11-tile category grid (phone) or full grouped list (desktop) next to the sidebar/tab bar | `category-list.tsx` | – | minor | N8 |
| U30 | Phone top bar holds five icon buttons; theme toggle occupies prime space **(inferred: title truncation at 375 px)** | `top-bar.tsx:12-38` | – | minor | N8 |
| U31 | Account menu offers Lock and Sign out but the Privacy, Theme and Sync controls are separate top-bar icons; Settings is reachable from three places (sidebar footer, nav sheet, account menu) | `account-button.tsx`, `sidebar-nav.tsx:95-97` | – | minor | N8 |

No critical problem was found from code alone. Unrelated finding (not fixed, outside scope): test harness pages `app/s/zz-cc-harness/page.tsx` and `app/s/zz-docs-harness/page.tsx` were committed in `206ad1b` under the public share route segment `/s/`; they render `CreditCardsView` and documents with a fake engine and sample data. Whether `/s/*` bypasses auth was not verified.

---

## 13. Objects (OOUX, from `lib/types.ts` and the store contract)

Store actions available to every object (`lib/vault-store.tsx:39-52`): `save` (create/update), `remove` (returns undo; cascades), `link` / `unlink` (manual relations, max 50, `lib/relations.ts:70`), `markAccessed` (recent list; throttled 60 s), `setPreference`. Every record also has `ItemMeta { createdAt, updatedAt, accessedAt? }` (`lib/vault-store-core.ts:52`).

| Object | Key attributes | Relationships | Actions (data level) |
|---|---|---|---|
| **BankAccount** (`types.ts:239-263`) | bank (hdfc/sbi/icici/axis/kotak/other), bankName, nickname, type (Savings/Salary/Current/NRE/NRO), holder, jointHolder, accountNumber, ifsc, micr, swift, branch, branchAddress, customerId, upiId, nominee, openedOn, balance, primary, customFields; BalanceTracking (balanceUpdatedOn, balanceHistory ≤20) | has many DebitCards (`accountId`); funds CreditCard autopay (`autopayAccountId`); registered mobile/email → Contact (`mobileId`, `emailId`); manual links to any linkable item; target of SMS records | create, edit, set balance (+history), make primary, delete (cascades: deletes its debit cards, turns off autopay on cards, strips links; `vault-store-core.ts:213-218`), copy/share details, link/unlink |
| **DebitCard** (`types.ts:267-281`) | nickname, number, expiry (MM/YY), cvv, network, tier, contactless, atmLimit, posLimit, customFields | belongs to one BankAccount (required); links | create, edit, delete, copy number/expiry/CVV/summary, share summary, scan |
| **CreditCard** (`types.ts:312-338`) | nickname, bank, bankName, holder, number, expiry, cvv, network?, tier, contactless, creditLimit, outstanding, availableCredit?, minimumDue, statementDay?, dueDay?, statements[] (≤24), autopay, autopayAccountId, rewards, annualFee, notes, customFields; BalanceTracking | autopay → BankAccount; has many CardStatements; derived CardBills; links; SMS target; reminder notifications | create, edit, set outstanding (+history; settles statements at 0), delete, add/edit/remove statement, mark statement paid, clear owed, copy, scan |
| **CardStatement** (`types.ts:304-310`) | statementDate, dueDate, amount, paidOn? | belongs to CreditCard | add, edit, remove, mark paid (also marks older open ones) |
| **CardBill** (derived, `lib/card-bills.ts:249-261`) | tone (overdue/urgent/soon/generated/upcoming/autopay/paid/idle), label, detail, statement?, statementDate, dueDate, daysLeft, amount, carried | computed from CreditCard + today; drives Home KPI, bill lists, carousel captions, notifications | mark paid, add bill (via statement) |
| **Holding** (`types.ts:340-348`) | kind (wallet/cash/mutual-fund/stock), name, amount, invested?; BalanceTracking | none (not linkable, not searchable) | create, edit, set amount, delete, move money between holdings/accounts |
| **BalanceChange** (`types.ts:228`) | from, to, at | history on BankAccount, CreditCard, Holding | appended automatically; restored by undo |
| **MoneySummary / MoneyEntry** (derived, `lib/money.ts:12-50`) | categories (bank, wallets, cash, investments, cards), total, outstanding, net, updatedOn, count | aggregates BankAccounts, Holdings, CreditCards | – |
| **Contact** (cross-domain) | kind email/phone, value, label | registered on BankAccount | – (owned by Agent A) |
| **Preferences** (`types.ts:405-414`) | maskByDefault, cardReminders {enabled, days[], hour} | global | toggle privacy, set reminders |
| **SmsState** (local, encrypted, not in the store contract; `lib/sms/types.ts`, `state-store.ts`) | cursor, records, derived anchors, lastSyncAt, processed, updates | targets BankAccount/CreditCard | run sync (writes balances via `save`) |
| **Sync status** (`useVaultSync`, `lib/vault-store.tsx:56-68`) | phase, state, pending, failed, offlineReady, lastSyncAt, conflicts, undecryptable, sessionEnded | global | sync now, retry |

Data the UI does not expose: `BankAccount.jointHolder` (no view/edit); `CreditCard.availableCredit` (set only by SMS, cleared by manual edits, `lib/balances.ts:202-215`); `ItemMeta.accessedAt` only via "Recent".

---

## 14. Unknowns (need the running app)

1. Real rendering at 375 / 768 / 1280 in light and dark: crowding of the phone top bar, carousel peeking, FAB overlapping content or the sticky Quick-update bar, card-face contrast for each bank colour.
2. Whether tapping the decorative check button commits reliably on touch (blur ordering) and whether Escape inside a drawer closes the drawer instead of only cancelling the edit.
3. Whether Android back closes Vaul drawers and Radix selects/dropdowns (depends on their `role` and `data-state`; vaul internals not verified).
4. Whether `navigator.vibrate` produces haptics inside the Capacitor WebView.
5. The intended outcome of "Add bill" with "Already paid" on outstanding (code leaves it unchanged).
6. How carousel swipe, mouse drag and scroll-snap feel; whether vertical page scroll is hijacked on phones.
7. SMS parser coverage per bank and how often matches fail for real messages (`lib/sms/parsers` not reviewed in depth).
8. Dropdown menus (card/bank/holding actions) open as small popovers on phones rather than drawers — how usable they are at 375 px.
9. Toast placement above the tab bar and whether 4 s undo is noticeable.
10. Sync indicator states in practice (offline, pending), and the reminder prompt appearance.
11. Whether `/s/zz-*` harness pages are reachable without signing in.
12. Exact display of sample-data bills (expected "No amount yet" on all three cards).

---

## 15. Coverage and limits

Read in full: `docs/redesign/README.md`, `TEAM.md`, `briefs/01-discovery.md`, `AGENTS.md`, `lib/types.ts`, `lib/nav.ts`, `app/(app)/layout.tsx`, the money/card/bank parts of `lib/sample-data.ts`, `lib/vault-store.tsx`, relevant parts of `lib/vault-store-core.ts`, `lib/money.ts`, `lib/balances.ts`, `lib/cards.ts`, `lib/credit-cards.ts`, `lib/card-bills.ts`, `lib/banks.ts`, `lib/selectors.ts`, parts of `lib/relations.ts`, `lib/use-copy.ts`, `lib/haptics.ts`, `lib/native/back-navigation.ts`, `lib/sms/{config,match,sync,reconcile}.ts`; all files in `components/layout`, `components/dashboard`, `components/money`, `components/bank-accounts`, `components/debit-cards`, `components/credit-cards`, `components/cards`, `components/offline` (except the body of `offline-files-row.tsx`), `components/ota`, and the overlay/value/input parts of `components/common`; all domain pages and `loading.tsx` files; `app/layout.tsx`, `error.tsx`, `not-found.tsx`, `global-error.tsx`, `template.tsx`, `manifest.ts`; token sections of `app/globals.css`.
Not read in depth: `components/ui/**` internals (inventoried by usage only), `components/common/{date-picker,time-picker,custom-fields-editor}.tsx`, `lib/sms/parsers`, `lib/card-scan/*`, `components/relations/related-items-section.tsx` (skimmed), Settings, lock and reminders components (Agents A/B).
Not verified: anything visual or behavioural at runtime (see §14). No code was changed; only this file was written.
